import {
  listConversations,
  updateConversation,
  deleteConversation as apiDelete,
  batchDeleteConversations as apiBatchDelete,
} from '@/api/conversation'

import { listMessages, sendMessageStream } from '@/api/message'
import { listModels } from '@/api/models'
import { listStrategies, listTools } from '@/api/agent'
import type { Conversation, Effort, LLMModel, Message, StrategyInfo, ToolInfo } from '@/api/types'
import { defineStore } from 'pinia'
import { ref } from 'vue'

// 把后端重载的原始消息（含独立的 tool 行、带 tool_calls 的 assistant 行）
// 归一化成"每轮一条 assistant 展示消息 + toolSteps"，与流式期间的形态一致。
function normalizeMessages(raw: Message[]): Message[] {
  const results = new Map<string, { content: string; isError: boolean }>()
  for (const m of raw) {
    if (m.role === 'tool' && m.tool_call_id) {
      results.set(m.tool_call_id, { content: m.content, isError: false })
    }
  }
  const out: Message[] = []
  let current: Message | null = null
  for (const m of raw) {
    if (m.role === 'user') {
      out.push(m)
      current = null
      continue
    }
    if (m.role === 'tool') continue // 结果已在上面收集，并回填到工具段
    if (!current) {
      current = { ...m, content: '', segments: [] }
      out.push(current)
    }
    // 正文（preamble 或最终答复）→ 文本段
    if (m.content) {
      current.segments!.push({ kind: 'text', text: m.content })
      current.content += m.content
    }
    // 工具调用 → 工具段（结果从 tool 行回填）。注意推理不持久化，重载时没有推理段。
    if (m.tool_calls) {
      for (const c of m.tool_calls) {
        const r = results.get(c.id)
        current.segments!.push({
          kind: 'tool',
          id: c.id,
          name: c.name,
          arguments: c.arguments,
          result: r?.content,
          isError: r?.isError,
        })
      }
    }
    current.model_id = m.model_id
    current.created_at = m.created_at
    current.prompt_tokens = m.prompt_tokens
    current.completion_tokens = m.completion_tokens
    current.total_tokens = m.total_tokens
  }
  return out
}

export const useChatStore = defineStore('chat', () => {
  // 模型
  const models = ref<LLMModel[]>([])
  const selectedModelId = ref<string | null>(null)

  // 思考 / 联网
  const thinkingEnabled = ref(false)
  const effort = ref<Effort | null>(null)
  const webSearchEnabled = ref(false)

  // Agent 能力目录 + 当前会话的选择
  const availableTools = ref<ToolInfo[]>([])
  const availableStrategies = ref<StrategyInfo[]>([])
  const enabledTools = ref<string[]>([])
  const selectedStrategy = ref<string | null>(null)

  // 会话与消息
  const conversations = ref<Conversation[]>([])
  const currentId = ref<string | null>(null)
  const messages = ref<Message[]>([])
  const loadingMessage = ref<boolean>(false)
  const streaming = ref(false)
  let abortController: AbortController | null = null

  async function loadModels() {
    models.value = await listModels()
    if (!selectedModelId.value && models.value.length > 0) {
      selectedModelId.value = models.value[0]?.id ?? null
    }
  }

  async function loadAgentMeta() {
    availableTools.value = await listTools()
    availableStrategies.value = await listStrategies()
  }

  async function loadConversations() {
    const page = await listConversations(1, 50)
    conversations.value = page.items
  }

  async function selectConversation(id: string) {
    currentId.value = id
    loadingMessage.value = true
    try {
      messages.value = normalizeMessages(await listMessages(id))
      const conv = conversations.value.find((c) => c.id === id)
      enabledTools.value = conv?.enabled_tools ?? []
      selectedStrategy.value = conv?.strategy ?? null
    } finally {
      loadingMessage.value = false
    }
  }

  // 新建对话：本地重置消息，保留当前 composer 的工具/策略选择
  function newConversation() {
    currentId.value = null
    messages.value = []
  }

  // 勾选/取消一个工具
  function toggleTool(name: string) {
    enabledTools.value = enabledTools.value.includes(name)
      ? enabledTools.value.filter((n) => n !== name)
      : [...enabledTools.value, name]
  }

  async function send(content: string) {
    const text = content.trim()
    const modelId = selectedModelId.value
    if (!text || !modelId || streaming.value) {
      return
    }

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
      segments: [],
      prompt_tokens: null,
      completion_tokens: null,
      total_tokens: null,
    })
    const assistant = messages.value[messages.value.length - 1]!

    streaming.value = true
    abortController = new AbortController()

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
          strategy: selectedStrategy.value ?? undefined,
          enabled_tools: enabledTools.value,
        },
        {
          onMeta: (conversationId) => {
            currentId.value = conversationId
          },
          onDelta: (delta) => {
            const segs = assistant.segments!
            const last = segs[segs.length - 1]
            if (last && last.kind === 'reasoning' && last.streaming) last.streaming = false
            if (last && last.kind === 'text') last.text += delta
            else segs.push({ kind: 'text', text: delta })
            assistant.content += delta
          },
          onReasoning: (delta) => {
            const segs = assistant.segments!
            const last = segs[segs.length - 1]
            if (last && last.kind === 'reasoning' && last.streaming) last.text += delta
            else segs.push({ kind: 'reasoning', text: delta, streaming: true })
          },
          onReasoningEnd: () => {
            const segs = assistant.segments!
            const last = segs[segs.length - 1]
            if (last && last.kind === 'reasoning') last.streaming = false
          },
          onToolCall: (call) => {
            assistant.segments!.push({
              kind: 'tool',
              id: call.id,
              name: call.name,
              arguments: call.arguments,
            })
          },
          onToolResult: (res) => {
            const seg = assistant.segments!.find(
              (s) => s.kind === 'tool' && s.id === res.tool_call_id,
            )
            if (seg && seg.kind === 'tool') {
              seg.result = res.content
              seg.isError = res.is_error
            }
          },
          onStep: (index) => {
            assistant.segments!.push({ kind: 'step', index })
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
            const segs = assistant.segments!
            if (!segs.some((s) => s.kind === 'text' && s.text)) {
              segs.push({ kind: 'text', text: `⚠️ ${message}` })
            }
          },
        },
        abortController.signal,
      )
      await loadConversations()
    } catch (e) {
      if ((e as Error).name === 'AbortError') {
        // 用户主动停止：保留已生成内容
      } else {
        const segs = assistant.segments!
        if (!segs.some((s) => s.kind === 'text' && s.text)) {
          segs.push({ kind: 'text', text: '⚠️ 发送失败，请稍后重试' })
        }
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
    const updated = await updateConversation(id, { title })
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
    availableTools,
    availableStrategies,
    enabledTools,
    selectedStrategy,
    conversations,
    currentId,
    messages,
    loadingMessage,
    loadModels,
    loadAgentMeta,
    loadConversations,
    selectConversation,
    newConversation,
    toggleTool,
    rename,
    remove,
    removeMany,
    streaming,
    send,
    stop,
  }
})
