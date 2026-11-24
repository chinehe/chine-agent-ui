import {
  listConversations,
  renameConversation,
  deleteConversation as apiDelete,
  batchDeleteConversations as apiBatchDelete,
} from '@/api/conversation'

import { listMessages } from '@/api/message'
import { listModels } from '@/api/models'
import type { Conversation, Effort, LLMModel, Message } from '@/api/types'
import { defineStore } from 'pinia'
import { ref } from 'vue'

import { sendMessageStream } from '@/api/message'

// 使用聊天存储
export const useChatStore = defineStore('chat', () => {
  // 模型
  const models = ref<LLMModel[]>([])
  const selectedModelId = ref<string | null>(null)

  // 思考设置（会话级全局，随选中模型能力显隐）
  const thinkingEnabled = ref(true)
  const effort = ref<Effort | null>(null)
  // 联网搜索开关（随模型能力显隐）
  const webSearchEnabled = ref(false)

  // 会话与当前会话的消息
  const conversations = ref<Conversation[]>([])
  const currentId = ref<string | null>(null)
  const messages = ref<Message[]>([])
  const loadingMessage = ref<boolean>(false)
  const streaming = ref(false)
  // 当前流的中断器；非响应式，不用 ref
  let abortController: AbortController | null = null

  async function loadModels() {
    models.value = await listModels()
    if (!selectedModelId.value && models.value.length > 0) {
      selectedModelId.value = models.value[0]?.id ?? null
    }
  }

  async function loadConversations() {
    const page = await listConversations(1, 50)
    conversations.value = page.items
  }

  async function selectConversation(id: string) {
    currentId.value = id
    loadingMessage.value = true
    try {
      messages.value = await listMessages(id)
    } finally {
      loadingMessage.value = false
    }
  }

  // 新建对话：仅本地重置，首次发消息时后端自动建会话
  function newConversation() {
    currentId.value = null
    messages.value = []
  }

  // 发送
  async function send(content: string) {
    const text = content.trim()
    const modelId = selectedModelId.value
    if (!text || !modelId || streaming.value) {
      return
    }

    // 乐观插入：用户消息 + 一条待填充的空助手消息
    const now = new Date().toISOString()
    messages.value.push({
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      model_id: null,
      created_at: now,
    })
    messages.value.push({
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
      model_id: modelId,
      created_at: now,
      reasoning: '',
      reasoningStreaming: false,
      prompt_tokens: null,
      completion_tokens: null,
      total_tokens: null,
    })
    // 关键：取回数组里的"响应式代理"再改它。
    // push 前的原始对象引用不是代理，直接改 Vue 侦测不到，界面不会逐字刷新。
    const assistant = messages.value[messages.value.length - 1]!

    const wasNew = currentId.value === null
    streaming.value = true
    abortController = new AbortController()

    // 按选中模型能力，把思考设置映射成请求参数
    const model = models.value.find((m) => m.id === modelId)
    let thinkingMode: 'off' | 'auto' | 'on' = 'off'
    let effortParam: Effort | undefined
    if (model?.supports_thinking) {
      thinkingMode = model.thinking_toggleable ? (thinkingEnabled.value ? 'on' : 'off') : 'auto'
      if (model.supports_effort && thinkingEnabled.value && effort.value) {
        effortParam = effort.value
      }
    }
    const webSearch = Boolean(model?.supports_builtin_search && webSearchEnabled.value)

    try {
      await sendMessageStream(
        {
          conversation_id: currentId.value ?? undefined,
          model_id: modelId,
          content: text,
          thinking_mode: thinkingMode,
          effort: effortParam,
          web_search: webSearch,
        },
        {
          onMeta: (conversationId) => {
            // 自动建会话时拿到新 id
            currentId.value = conversationId
          },
          onDelta: (delta) => {
            assistant.reasoningStreaming = false
            assistant.content += delta
          },
          onReasoning: (delta) => {
            assistant.reasoning = (assistant.reasoning ?? '') + delta
            assistant.reasoningStreaming = true
          },
          onReasoningEnd: () => {
            assistant.reasoningStreaming = false
          },
          onUsage: (usage) => {
            assistant.prompt_tokens = usage.prompt_tokens
            assistant.completion_tokens = usage.completion_tokens
            assistant.total_tokens = usage.total_tokens
          },
          onTitle: (title) => {
            const target = conversations.value.find((c) => c.id === currentId.value)
            if (target) {
              target.title = title
            }
          },
          onError: (message) => {
            // 中途失败：没有任何内容时才用错误占位，避免覆盖已生成的文字
            assistant.content = assistant.content || `⚠️ ${message}`
          },
        },
        abortController.signal,
      )
      // 收尾：重拉会话列表（新会话会出现、已有会话因 updated_at 变化置顶、标题更新）
      await loadConversations()
      void wasNew
    } catch (e) {
      if ((e as Error).name === 'AbortError') {
        // 用户主动停止：保留已生成内容，不算错误
      } else {
        assistant.content = assistant.content || '⚠️ 发送失败，请稍后重试'
      }
    } finally {
      streaming.value = false
      abortController = null
    }
  }

  function stop() {
    abortController?.abort()
  }

  async function rename(id: string, title: string) {
    const updated = await renameConversation(id, title)
    const target = conversations.value.find((c) => c.id === id)
    if (target) {
      target.title = updated.title
    }
  }

  async function remove(id: string) {
    await apiDelete(id)
    conversations.value = conversations.value.filter((c) => c.id !== id)
    if (currentId.value === id) {
      newConversation()
    }
  }

  async function removeMany(ids: string[]) {
    await apiBatchDelete(ids)
    const idSet = new Set(ids)
    conversations.value = conversations.value.filter((c) => !idSet.has(c.id))
    if (currentId.value && idSet.has(currentId.value)) {
      newConversation()
    }
  }

  return {
    models,
    selectedModelId,
    thinkingEnabled,
    effort,
    webSearchEnabled,
    conversations,
    currentId,
    messages,
    loadingMessage,
    loadModels,
    loadConversations,
    selectConversation,
    newConversation,
    rename,
    remove,
    removeMany,
    streaming,
    send,
    stop,
  }
})
