<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'

import { useChatStore } from '@/stores/chat'
import type { Effort, MessageSegment } from '@/api/types'
import { formatRelativeTime, formatAbsoluteTime } from '@/utils/time'
import ModelSelect from '@/components/ModelSelect.vue'
import { renderMarkdown } from '@/utils/markdown'

// 模型名称
function modelName(id: string | null): string {
  if (!id) return ''
  return models.value.find((m) => m.id === id)?.display_name ?? ''
}

const chat = useChatStore()
// state 用 storeToRefs 保持响应式；action 可直接从 chat 上调
const {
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
  streaming,
  loadingMessage,
} = storeToRefs(chat)

// 当前选中的模型（读能力位，决定思考开关 / 等级选择器显隐）
const selectedModel = computed(
  () => models.value.find((m) => m.id === selectedModelId.value) ?? null,
)

// 推理等级档位
const effortOptions: { value: Effort; label: string }[] = [
  { value: 'low', label: '低' },
  { value: 'medium', label: '中' },
  { value: 'high', label: '高' },
]

// 思考过程折叠：思考中默认展开，结束后自动收起；用户手动展开的记在集合里
const openSegs = ref<Set<string>>(new Set())
function segKey(mid: string, i: number): string {
  return `${mid}#${i}`
}
function toggleSeg(mid: string, i: number) {
  const k = segKey(mid, i)
  const next = new Set(openSegs.value)
  if (next.has(k)) next.delete(k)
  else next.add(k)
  openSegs.value = next
}
// 思考段：思考中默认展开，结束后自动收起；用户手动展开的记在集合里
function isSegOpen(mid: string, i: number, streaming?: boolean): boolean {
  return Boolean(streaming) || openSegs.value.has(segKey(mid, i))
}

// ---- assistant 段落 → 展示块：把相邻的工具段聚合成一个“工具组” ----
type ToolSeg = Extract<MessageSegment, { kind: 'tool' }> & { idx: number }
type DisplayBlock =
  | { kind: 'reasoning'; idx: number; key: string; text: string; streaming?: boolean }
  | { kind: 'text'; idx: number; key: string; text: string }
  | { kind: 'toolGroup'; idx: number; key: string; tools: ToolSeg[] }
  | { kind: 'step'; idx: number; key: string; index: number }

function displayBlocks(segments?: MessageSegment[]): DisplayBlock[] {
  const out: DisplayBlock[] = []
  if (!segments) return out
  let group: Extract<DisplayBlock, { kind: 'toolGroup' }> | null = null
  segments.forEach((seg, i) => {
    if (seg.kind === 'tool') {
      if (!group) {
        group = { kind: 'toolGroup', idx: i, key: `tg${i}`, tools: [] }
        out.push(group)
      }
      group.tools.push({ ...seg, idx: i })
    } else if (seg.kind === 'step') {
      group = null // 步边界：断开工具聚合，不跨步
      if (seg.index >= 2) {
        // 从第 2 步起才显示分隔，单步问答保持清爽
        out.push({ kind: 'step', idx: i, key: `s${i}`, index: seg.index })
      }
    } else {
      group = null
      if (seg.kind === 'reasoning')
        out.push({
          kind: 'reasoning',
          idx: i,
          key: `r${i}`,
          text: seg.text,
          streaming: seg.streaming,
        })
      else out.push({ kind: 'text', idx: i, key: `t${i}`, text: seg.text })
    }
  })
  return out
}

// 工具组是否还有未返回结果的调用（执行中则自动展开）
function toolGroupPending(tools: ToolSeg[]): boolean {
  return tools.some((t) => t.result === undefined)
}

// 工具组折叠：执行中默认展开，全部完成后自动收起；用户手动展开的记在集合里
const toolGroupsOpen = ref<Set<string>>(new Set())
function tgKey(mid: string, idx: number): string {
  return `${mid}#tg#${idx}`
}
function toggleToolGroup(mid: string, idx: number) {
  const k = tgKey(mid, idx)
  const next = new Set(toolGroupsOpen.value)
  if (next.has(k)) next.delete(k)
  else next.add(k)
  toolGroupsOpen.value = next
}
function isToolGroupOpen(mid: string, idx: number, pending: boolean): boolean {
  return pending || toolGroupsOpen.value.has(tgKey(mid, idx))
}

// 单次调用的 Details 折叠：默认收起，纯手动
const toolDetailsOpen = ref<Set<string>>(new Set())
function tdKey(mid: string, idx: number): string {
  return `${mid}#td#${idx}`
}
function toggleToolDetails(mid: string, idx: number) {
  const k = tdKey(mid, idx)
  const next = new Set(toolDetailsOpen.value)
  if (next.has(k)) next.delete(k)
  else next.add(k)
  toolDetailsOpen.value = next
}
function isToolDetailsOpen(mid: string, idx: number): boolean {
  return toolDetailsOpen.value.has(tdKey(mid, idx))
}

// 工具名 → 友好标签（未命中回退原名）
const TOOL_LABELS: Record<string, string> = {
  weather: '天气查询',
  calculator: '计算',
}
function toolLabel(name: string): string {
  return TOOL_LABELS[name] ?? name
}

// 工具卡主参数徽标：从 arguments(JSON) 里挑一个有代表性的值
const BADGE_KEYS = [
  'path',
  'file',
  'filename',
  'query',
  'q',
  'expression',
  'expr',
  'city',
  'location',
  'url',
  'name',
  'symbol',
]
function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n)}…` : s
}
function toolBadge(args: string): string {
  try {
    const o = JSON.parse(args) as Record<string, unknown>
    if (o && typeof o === 'object') {
      for (const k of BADGE_KEYS) {
        const v = o[k]
        if (typeof v === 'string' && v) return truncate(v, 48)
        if (typeof v === 'number') return String(v)
      }
      for (const v of Object.values(o)) {
        if (typeof v === 'string' && v) return truncate(v, 48)
        if (typeof v === 'number') return String(v)
      }
    }
  } catch {
    // 非 JSON 直接截断原文
  }
  return truncate(args ?? '', 48)
}
// Details 里参数美化（能解析就缩进成多行）
function prettyArgs(args: string): string {
  try {
    return JSON.stringify(JSON.parse(args), null, 2)
  } catch {
    return args ?? ''
  }
}

const toolMenuOpen = ref(false)

const draft = ref('')
const bodyRef = ref<HTMLElement | null>(null)

// 自动跟随：仅当用户停在底部附近时，新内容才自动滚到底；上滑离开底部即暂停并显示”回到底部“
const autoFollow = ref(true)
const showToBottom = ref(false)
const BOTTOM_THERSHOLD = 80

// 批量管理
const selectionMode = ref(false)
const selectedIds = ref<Set<string>>(new Set())
// 计算是否所有都选择
const allSelected = computed(
  () =>
    conversations.value.length > 0 && conversations.value.every((c) => selectedIds.value.has(c.id)),
)
// 切换选择模式
function toggleSelectionMode() {
  selectionMode.value = !selectionMode.value
  selectedIds.value = new Set() // 进出管理模式都清空选择
}
// 选择会话
function toggleSelect(id: string) {
  // 整体换新Set复制，稳稳触发响应式
  const next = new Set(selectedIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)

  selectedIds.value = next
}
// 选择所有会话
function toggleSelectAll() {
  selectedIds.value = allSelected.value ? new Set() : new Set(conversations.value.map((c) => c.id))
}
// 批量删除
async function onBatchDelete() {
  const ids = [...selectedIds.value]
  if (ids.length === 0) return

  if (window.confirm(`确定删除选中的 ${ids.length} 个会话吗？此操作不可撤销。`)) {
    await chat.removeMany(ids)
    selectionMode.value = false
    selectedIds.value = new Set()
  }
}

onMounted(() => {
  chat.loadModels()
  chat.loadAgentMeta()
  chat.loadConversations()
})

async function scrollToBottom() {
  await nextTick()
  if (bodyRef.value) {
    bodyRef.value.scrollTop = bodyRef.value.scrollHeight
  }
}

// 回到底部
function jumpToBottom() {
  autoFollow.value = true
  showToBottom.value = false
  scrollToBottom()
}

// 消息内容变化（含流式逐字拼接）时滚到底部
watch(
  messages,
  async () => {
    if (autoFollow.value) await scrollToBottom()
    updateActiveMessage()
  },
  { deep: true },
)

// 右侧用户消息导航：收集所有用户消息作锚点
const userMessages = computed(() => messages.value.filter((m) => m.role === 'user'))

// 当前视口对应的用户消息ID
const activeId = ref<string | null>(null)

// 点击锚点，平滑滚动到对应消息并居中
function scrollToMessage(id: string) {
  const el = bodyRef.value?.querySelector<HTMLElement>(`[data-mid="${id}"]`)
  el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

// 锚点悬停预览：合并空白并截断
function previewText(text: string): string {
  const t = text.replace(/\s+/g, ' ').trim()
  return t.length > 40 ? `${t.slice(0, 40)}…` : t
}

// 滚动计算
// 用rAF 给滚动事件节流，避免高频计算
let rafId = 0
function onBodyScroll() {
  if (rafId) return
  rafId = requestAnimationFrame(() => {
    rafId = 0
    updateActiveMessage()
    const body = bodyRef.value
    if (!body) return
    // 距底部小于阈值视为在底部
    const nearBottom = body.scrollHeight - body.scrollTop - body.clientHeight < BOTTOM_THERSHOLD
    autoFollow.value = nearBottom
    showToBottom.value = !nearBottom
  })
}

// 找出当前视口对应的用户消息
function updateActiveMessage() {
  const body = bodyRef.value
  if (!body) return
  const list = userMessages.value
  if (list.length === 0) {
    activeId.value = null
    return
  }

  // 判定线：消息区顶部往下30%
  const line = body.getBoundingClientRect().top + body.clientHeight * 0.3
  let current = list[0]!.id
  for (const um of list) {
    const el = body.querySelector<HTMLElement>(`[data-mid="${um.id}"]`)
    if (el && el.getBoundingClientRect().top <= line) {
      current = um.id
    }
  }
  activeId.value = current
}

async function onSend() {
  if (!draft.value.trim() || streaming.value) {
    return
  }
  const text = draft.value
  draft.value = ''
  autoFollow.value = true
  await chat.send(text)
}

// Enter 发送，Shift+Enter 换行；输入法合成期间（isComposing）不发送
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    onSend()
  }
}

function onNew() {
  if (streaming.value) {
    return
  }
  autoFollow.value = true
  chat.newConversation()
  draft.value = ''
}

function onSelect(id: string) {
  if (streaming.value || id === currentId.value) {
    return
  }
  autoFollow.value = true
  chat.selectConversation(id)
}

async function onRename(id: string, current: string) {
  const title = window.prompt('重命名会话', current)
  if (title && title.trim()) {
    await chat.rename(id, title.trim())
  }
}

async function onDelete(id: string) {
  if (window.confirm('确定删除这个会话吗？此操作不可撤销。')) {
    await chat.remove(id)
  }
}

// 复制代码：事件委托到消息区，命中 .code-copy 时复制同块代码
async function onBodyClick(e: MouseEvent) {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('.code-copy')
  if (!btn) return
  const code = btn.closest('.code-block')?.querySelector('code')
  if (!code) return
  try {
    await navigator.clipboard.writeText(code.textContent ?? '')
    const prev = btn.textContent
    btn.textContent = '已复制'
    setTimeout(() => {
      btn.textContent = prev
    }, 1500)
  } catch {
    btn.textContent = '复制失败'
    setTimeout(() => {
      btn.textContent = '复制'
    }, 1500)
  }
}

const textareaRef = ref<HTMLTextAreaElement | null>(null)

function resizeTextarea() {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto' // 先塌缩，让 scrollHeight 反映真实内容高度
  el.style.height = `${el.scrollHeight}px`
}

// 输入变化和发送清空都会触发，统一重算高度
watch(draft, () => {
  nextTick(resizeTextarea)
})
</script>

<template>
  <div class="chat-layout container">
    <!-- 左：会话列表 -->
    <aside class="sidebar surface">
      <button
        type="button"
        class="btn btn--primary btn--sm new-btn"
        :disabled="streaming || selectionMode"
        @click="onNew"
      >
        ＋ 新对话
      </button>
      <div class="list-head">
        <span class="list-title">最近会话</span>
        <button
          v-if="conversations.length > 0"
          type="button"
          class="link-btn"
          @click="toggleSelectionMode"
        >
          {{ selectionMode ? '完成' : '管理' }}
        </button>
      </div>
      <ul class="conv-list">
        <li
          v-for="c in conversations"
          :key="c.id"
          class="conv-item"
          :class="{
            active: !selectionMode && c.id === currentId,
            selected: selectionMode && selectedIds.has(c.id),
          }"
          @click="selectionMode ? toggleSelect(c.id) : onSelect(c.id)"
        >
          <input
            v-if="selectionMode"
            type="checkbox"
            class="conv-check"
            :checked="selectedIds.has(c.id)"
            @click.stop.prevent="toggleSelect(c.id)"
          />
          <span class="conv-main">
            <span class="conv-title">{{ c.title }}</span>
            <span class="conv-time" :title="formatAbsoluteTime(c.updated_at)">
              {{ formatRelativeTime(c.updated_at) }}
            </span>
          </span>
          <span v-if="!selectionMode" class="conv-actions">
            <button
              type="button"
              class="icon-btn"
              title="重命名"
              @click.stop="onRename(c.id, c.title)"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
              </svg>
            </button>
            <button
              type="button"
              class="icon-btn icon-btn--danger"
              title="删除"
              @click.stop="onDelete(c.id)"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M3 6h18" />
                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
              </svg>
            </button>
          </span>
        </li>
        <li v-if="conversations.length === 0" class="conv-empty">还没有对话</li>
      </ul>
      <div v-if="selectionMode" class="batch-bar">
        <label class="select-all">
          <input type="checkbox" :checked="allSelected" @change="toggleSelectAll" />
          全选
        </label>
        <button
          type="button"
          class="btn btn--sm batch-del"
          :disabled="selectedIds.size === 0"
          @click="onBatchDelete"
        >
          删除选中 ({{ selectedIds.size }})
        </button>
      </div>
    </aside>

    <!-- 右：消息区 -->
    <section class="main surface">
      <div ref="bodyRef" class="chat-body" @scroll="onBodyScroll" @click="onBodyClick">
        <p v-if="loadingMessage" class="hint">加载中…</p>
        <p v-else-if="messages.length === 0" class="hint">开始一段新对话吧 ✨</p>
        <div v-for="m in messages" :key="m.id" :data-mid="m.id" class="msg" :class="m.role">
          <!-- assistant：按段落到达顺序渲染（推理 / 工具 / 文本 交错） -->
          <template v-if="m.role === 'assistant'">
            <template v-for="blk in displayBlocks(m.segments)" :key="blk.key">
              <!-- ReAct 步骤分隔（多步轨迹，从第 2 步起显示） -->
              <div v-if="blk.kind === 'step'" class="step-divider">
                <span class="step-badge">步骤 {{ blk.index }}</span>
              </div>
              <!-- 推理段 -->
              <div
                v-else-if="blk.kind === 'reasoning'"
                class="reasoning"
                :class="{ open: isSegOpen(m.id, blk.idx, blk.streaming) }"
              >
                <button type="button" class="reasoning-head" @click="toggleSeg(m.id, blk.idx)">
                  <svg
                    class="caret"
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                  <span>{{ blk.streaming ? '思考中…' : '已深度思考' }}</span>
                </button>
                <div
                  v-if="isSegOpen(m.id, blk.idx, blk.streaming)"
                  class="reasoning-body markdown-body"
                  v-html="renderMarkdown(blk.text)"
                ></div>
              </div>
              <!-- 工具组（相邻多次调用聚合） -->
              <div
                v-else-if="blk.kind === 'toolGroup'"
                class="tool-group"
                :class="{ open: isToolGroupOpen(m.id, blk.idx, toolGroupPending(blk.tools)) }"
              >
                <button
                  type="button"
                  class="tool-group-head"
                  @click="toggleToolGroup(m.id, blk.idx)"
                >
                  <svg
                    class="caret"
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                  <span>{{ blk.tools.length }} 次工具调用</span>
                </button>
                <div
                  v-if="isToolGroupOpen(m.id, blk.idx, toolGroupPending(blk.tools))"
                  class="tool-group-body"
                >
                  <div
                    v-for="t in blk.tools"
                    :key="t.id"
                    class="tool-card"
                    :class="{ error: t.isError }"
                  >
                    <div class="tool-card-head">
                      <svg
                        class="tool-card-icon"
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                      >
                        <path
                          d="M14.7 6.3a4 4 0 0 0-5.4 5.3L3 18v3h3l6.4-6.3a4 4 0 0 0 5.3-5.4l-2.6 2.6-2-2 2.6-2.6z"
                        />
                      </svg>
                      <span class="tool-card-name">{{ toolLabel(t.name) }}</span>
                      <code v-if="toolBadge(t.arguments)" class="tool-card-badge">{{
                        toolBadge(t.arguments)
                      }}</code>
                      <span v-if="t.result === undefined" class="tool-card-status">执行中…</span>
                      <button
                        v-else
                        type="button"
                        class="tool-card-toggle"
                        @click="toggleToolDetails(m.id, t.idx)"
                      >
                        {{ isToolDetailsOpen(m.id, t.idx) ? '收起' : 'Details' }}
                      </button>
                    </div>
                    <div v-if="isToolDetailsOpen(m.id, t.idx)" class="tool-card-details">
                      <div class="tool-detail-label">参数</div>
                      <pre class="tool-console">{{ prettyArgs(t.arguments) }}</pre>
                      <template v-if="t.result !== undefined">
                        <div class="tool-detail-label">结果</div>
                        <pre class="tool-console" :class="{ error: t.isError }">{{ t.result }}</pre>
                      </template>
                    </div>
                  </div>
                </div>
              </div>
              <!-- 文本段（回答，无气泡） -->
              <div
                v-else-if="blk.kind === 'text' && blk.text"
                class="answer markdown-body"
                v-html="renderMarkdown(blk.text)"
              ></div>
            </template>
            <!-- 还没有任何段落 → 打字占位 -->
            <div v-if="!m.segments || m.segments.length === 0" class="answer">
              <span class="typing">...</span>
            </div>
          </template>
          <!-- user -->
          <div v-else class="bubble">{{ m.content }}</div>
          <div class="msg-meta">
            {{ formatAbsoluteTime(m.created_at) }}
            <template v-if="m.role === 'assistant' && modelName(m.model_id)">
              · {{ modelName(m.model_id) }}
            </template>
            <template v-if="m.role === 'assistant' && m.prompt_tokens != null">
              · 输入 {{ m.prompt_tokens }} · 输出 {{ m.completion_tokens }} token
            </template>
          </div>
        </div>
      </div>

      <!-- 右侧用户消息导航锚点 -->
      <nav v-if="userMessages.length > 0" class="msg-nav" aria-label="用户消息导航">
        <!-- 折叠态 -->
        <ul class="nav-dashes">
          <li
            v-for="um in userMessages"
            :key="um.id"
            class="nav-dash"
            :class="{ active: um.id === activeId }"
          />
        </ul>

        <!-- 展开态 -->
        <ul class="nav-panel surface">
          <li
            v-for="um in userMessages"
            :key="um.id"
            class="nav-panel-item"
            :class="{ active: um.id === activeId }"
            :title="previewText(um.content)"
            @click="scrollToMessage(um.id)"
          >
            {{ previewText(um.content) }}
          </li>
        </ul>
      </nav>

      <button
        v-if="showToBottom"
        type="button"
        class="to-bottom"
        title="回到底部"
        aria-label="回到底部"
        @click="jumpToBottom"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M12 5v14" />
          <path d="M19 12l-7 7-7-7" />
        </svg>
      </button>

      <div class="composer">
        <div class="composer-card">
          <div class="composer-top">
            <ModelSelect
              v-model="selectedModelId"
              :options="models"
              :disabled="streaming || models.length === 0"
            />
            <button
              v-if="selectedModel?.thinking_toggleable"
              type="button"
              class="think-toggle"
              :class="{ on: thinkingEnabled }"
              :disabled="streaming"
              @click="chat.thinkingEnabled = !thinkingEnabled"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path
                  d="M12 3a6 6 0 0 0-4 10.5V17a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-3.5A6 6 0 0 0 12 3z"
                />
                <path d="M9 21h6" />
              </svg>
              深度思考
            </button>
            <div v-if="selectedModel?.supports_effort && thinkingEnabled" class="effort-pills">
              <button
                v-for="opt in effortOptions"
                :key="opt.value"
                type="button"
                class="effort-pill"
                :class="{ on: effort === opt.value }"
                :disabled="streaming"
                @click="chat.effort = effort === opt.value ? null : opt.value"
              >
                {{ opt.label }}
              </button>
            </div>
            <button
              v-if="selectedModel?.supports_builtin_search"
              type="button"
              class="think-toggle"
              :class="{ on: webSearchEnabled }"
              :disabled="streaming"
              @click="chat.webSearchEnabled = !webSearchEnabled"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18" />
                <path d="M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18z" />
              </svg>
              联网搜索
            </button>
            <!-- 工具勾选 -->
            <div v-if="selectedModel?.supports_tools && availableTools.length" class="tool-picker">
              <button
                type="button"
                class="think-toggle"
                :class="{ on: enabledTools.length > 0 }"
                :disabled="streaming"
                @click="toolMenuOpen = !toolMenuOpen"
              >
                🧰 工具<span v-if="enabledTools.length"> ({{ enabledTools.length }})</span>
              </button>
              <div v-if="toolMenuOpen" class="tool-menu surface">
                <label
                  v-for="t in availableTools"
                  :key="t.name"
                  class="tool-opt"
                  :title="t.description"
                >
                  <input
                    type="checkbox"
                    :checked="enabledTools.includes(t.name)"
                    @change="chat.toggleTool(t.name)"
                  />
                  <span class="tool-opt-name">{{ t.name }}</span>
                  <span class="tool-opt-desc">{{ t.description }}</span>
                </label>
              </div>
            </div>

            <!-- 策略选择（多于一种才显示）-->
            <select
              v-if="availableStrategies.length > 0"
              v-model="selectedStrategy"
              class="strategy-select"
              :disabled="streaming"
            >
              <!-- <option :value="null">默认策略</option> -->
              <option v-for="s in availableStrategies" :key="s.name" :value="s.name">
                {{ s.name }}
              </option>
            </select>
          </div>

          <textarea
            ref="textareaRef"
            v-model="draft"
            class="chat-textarea"
            rows="1"
            placeholder="输入消息…"
            @keydown="onKeydown"
          />

          <div class="composer-bottom">
            <span class="composer-hint">Enter 发送 · Shift+Enter 换行</span>
            <button
              v-if="!streaming"
              type="button"
              class="btn btn--primary btn--sm"
              :disabled="!draft.trim() || !selectedModelId"
              @click="onSend"
            >
              发送
            </button>
            <button v-else type="button" class="btn btn--ghost btn--sm" @click="chat.stop()">
              停止
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.chat-layout {
  flex: 1;
  min-height: 0;
  display: flex;
  gap: 0.8rem;
  /** 左右留白，比全局 .container 更紧凑 */
  padding: clamp(0.6rem, 1.2vh, 0.9rem) clamp(0.6rem, 1.2vw, 1rem);
}

/* ---- 左栏 ---- */
.sidebar {
  flex: 0 0 260px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 0.75rem;
  overflow: hidden;
}

.new-btn {
  width: 100%;
  margin-bottom: 1rem;
}

.conv-list {
  list-style: none;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.conv-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 0.7rem;
  border: 1px solid transparent;
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.15s ease;
}

.conv-item:hover {
  background: var(--hover);
}

.conv-item.active {
  background: var(--hover);
  border-color: var(--accent);
}

.conv-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.conv-title {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 0.9rem;
}

.conv-time {
  font-size: 0.72rem;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.conv-actions {
  display: none;
  gap: 0.2rem;
  flex-shrink: 0;
}

.conv-item:hover .conv-actions {
  display: flex;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--text-dim);
  cursor: pointer;
  transition:
    color 0.15s ease,
    background 0.15s ease;
}

.icon-btn:hover {
  color: var(--accent);
  background: var(--hover);
}

.icon-btn--danger:hover {
  color: var(--danger);
}

.conv-empty {
  color: var(--text-dim);
  font-size: 0.85rem;
  padding: 0.6rem 0.7rem;
}

/* ---- 右栏 ---- */
.main {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.chat-body {
  flex: 1;
  min-height: 0;
  padding: 1rem 5rem 0.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  overflow-y: auto;
}

.hint {
  color: var(--text-dim);
}

.msg {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 1200px;
}

.msg.user {
  align-items: flex-end;
}

.msg.assistant {
  align-items: flex-start;
}

.msg-meta {
  position: absolute;
  top: 100%;
  padding: 0.1rem 0.3rem 0;
  font-size: 0.7rem;
  color: var(--text-dim);
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.15s ease;
}

.msg.user .msg-meta {
  right: 0;
}

.msg.assistant .msg-meta {
  left: 0;
}

.msg:hover .msg-meta {
  opacity: 1;
}

.bubble {
  max-width: 76%;
  padding: 0.7rem 1rem;
  border-radius: 14px;
  font-size: 0.95rem;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}

/* 助手回答：无气泡，左对齐铺开 */
.answer {
  align-self: stretch;
  width: 100%;
  font-size: 0.95rem;
  line-height: 1.7;
  word-break: break-word;
}

.msg.user .bubble {
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  color: #fff;
  border-top-right-radius: 4px;
}

.typing {
  opacity: 0.6;
}

/* ReAct 步骤分隔 */
.step-divider {
  align-self: stretch;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0.2rem 0;
  color: var(--text-dim);
  font-size: 0.75rem;
}
.step-divider::before,
.step-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--border, rgba(0, 0, 0, 0.08));
}
.step-badge {
  padding: 0.05rem 0.5rem;
  border-radius: 999px;
  background: var(--hover);
  white-space: nowrap;
}
/* ---- 右侧用户消息导航 ---- */
.msg-nav {
  position: absolute;
  top: 50%;
  right: 6px;
  transform: translateY(-50%);
  z-index: 5;
  max-height: 60%;
  display: flex;
  align-items: center;
}

/* 折叠态：横杠 */
.nav-dashes {
  list-style: none;
  margin: 0;
  padding: 0.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-height: 100%;
  overflow-y: auto;
  scrollbar-width: none;
  transition: opacity 0.15s ease;
}

.nav-dashes::-webkit-scrollbar {
  width: 0;
  height: 0;
}

.nav-dash {
  align-self: flex-end;
  width: 18px;
  height: 3px;
  border-radius: 2px;
  background: var(--card-border);
  transition:
    width 0.15s ease,
    background 0.15s ease;
}

.nav-dash.active {
  width: 24px;
  background: var(--accent);
}

/* 展开态：默认隐藏，悬停导航区时淡入 */
.nav-panel {
  --item-h: 2rem; /* 单条高度 */
  --item-gap: 0.1rem; /* 条间距 */
  position: absolute;
  top: 50%;
  right: 0;
  transform: translateY(-50%) translateX(8px);
  width: 240px;
  /* 最多 20 条（19 个间距）+ 面板上下 padding 0.8rem，超出滚动；内容不足则按内容收缩 */
  max-height: calc(10 * var(--item-h) + 9 * var(--item-gap) + 0.8rem);
  overflow-y: auto;
  padding: 0.4rem;
  border-radius: 12px;
  opacity: 0;
  pointer-events: none;
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.msg-nav:hover .nav-dashes {
  opacity: 0;
}

.msg-nav:hover .nav-panel {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(-50%) translateX(0);
}

.nav-panel-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--item-gap);
}

.nav-panel-item {
  flex: 0 0 auto; /* 关键：不被压缩，超 20 条才真正滚动而不是挤扁 */
  height: var(--item-h);
  line-height: var(--item-h); /* 单行垂直居中，且不破坏 ellipsis */
  padding: 0 0.6rem;
  border-radius: 8px;
  font-size: 0.8rem;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  transition:
    background 0.12s ease,
    color 0.12s ease;
}

.nav-panel-item:hover {
  background: var(--hover);
  color: var(--text);
}

.nav-panel-item.active {
  color: var(--accent);
  background: var(--hover);
}

/* 回到底部浮标 */
.to-bottom {
  position: absolute;
  bottom: 96px; /* 悬在输入卡片上方，必要时按你卡片高度微调 */
  left: 50%;
  transform: translateX(-50%);
  z-index: 6;
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--card-border);
  background: var(--input-bg);
  color: var(--text);
  border-radius: 50%;
  box-shadow: var(--shadow);
  cursor: pointer;
  transition:
    background 0.15s ease,
    transform 0.15s ease;
}

.to-bottom:hover {
  background: var(--hover);
  transform: translateX(-50%) translateY(-2px);
}

/* ---- 输入区 ---- */
.composer {
  padding: 0.6rem 1rem 0.9rem;
  display: flex;
  justify-content: center;
}

/* 一体化输入卡片：模型选择器 + 输入框 + 底部操作同在一张卡里 */
.composer-card {
  width: 100%;
  max-width: 1200px;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.55rem 0.7rem 0.6rem;
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 18px;
  box-shadow: var(--shadow);
  transition:
    border-color 0.15s ease,
    box-shadow 0.2s ease;
}

.composer-card:focus-within {
  border-color: var(--accent);
  box-shadow: 0 12px 40px -18px rgba(109, 94, 252, 0.55);
}

.composer-top {
  display: flex;
  align-items: center;
}

/* 让模型选择器融入卡片顶部：去掉它自身的边框和背景，变成轻量标签 */
.composer-top :deep(.ms-trigger) {
  min-width: 0;
  padding: 0.25rem 0.5rem;
  border: none;
  background: transparent;
  border-radius: 8px;
  font-size: 0.82rem;
  color: var(--text-dim);
}

.composer-top :deep(.ms-trigger:hover:not(:disabled)) {
  background: var(--hover);
}

/* 输入框更大，透明融入卡片 */
.chat-textarea {
  width: 100%;
  resize: none;
  min-height: 40px;
  max-height: calc(1.5em * 5 + 0.5rem); /* 五行（line-height 1.5）+ 上下 padding */
  overflow-y: auto;
  padding: 0.25rem 0.5rem;
  font-size: 1rem;
  line-height: 1.5;
  font-family: inherit;
  color: var(--text);
  background: transparent;
  border: none;
  outline: none;
}

.chat-textarea::placeholder {
  color: var(--text-dim);
}

.composer-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.composer-hint {
  font-size: 0.72rem;
  color: var(--text-dim);
}

@media (max-width: 720px) {
  .sidebar {
    display: none;
  }
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.4rem;
  padding: 0 0.2rem;
}

.list-title {
  font-size: 0.75rem;
  color: var(--text-dim);
  letter-spacing: 0.04em;
}

.link-btn {
  border: none;
  background: transparent;
  color: var(--accent);
  font-size: 0.8rem;
  cursor: pointer;
  padding: 0.2rem 0.3rem;
  border-radius: 6px;
}

.link-btn:hover {
  background: var(--hover);
}

.conv-check {
  flex-shrink: 0;
  width: 15px;
  height: 15px;
  accent-color: var(--accent);
  cursor: pointer;
}

.conv-item.selected {
  background: var(--hover);
  border-color: var(--accent);
}

.batch-bar {
  flex-shrink: 0;
  margin-top: 0.6rem;
  padding-top: 0.6rem;
  border-top: 1px solid var(--card-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.select-all {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.82rem;
  color: var(--text-dim);
  cursor: pointer;
}

.select-all input {
  accent-color: var(--accent);
  cursor: pointer;
}

.batch-del {
  background: var(--danger);
  color: #fff;
}

.batch-del:hover:not(:disabled) {
  filter: brightness(1.05);
}

/* ---- Markdown 渲染 ---- */
.markdown-body {
  white-space: normal; /* 覆盖 .bubble 的 pre-wrap，交给 HTML 自己排版 */
  line-height: 1.7;
}

.markdown-body :deep(> :first-child) {
  margin-top: 0;
}
.markdown-body :deep(> :last-child) {
  margin-bottom: 0;
}

.markdown-body :deep(h1),
.markdown-body :deep(h2),
.markdown-body :deep(h3),
.markdown-body :deep(h4) {
  margin: 1.2em 0 0.6em;
  font-weight: 700;
  line-height: 1.3;
}
.markdown-body :deep(h1) {
  font-size: 1.5em;
}
.markdown-body :deep(h2) {
  font-size: 1.3em;
}
.markdown-body :deep(h3) {
  font-size: 1.12em;
}
.markdown-body :deep(h4) {
  font-size: 1em;
}

.markdown-body :deep(p) {
  margin: 0.6em 0;
}

.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  margin: 0.6em 0;
  padding-left: 1.4em;
}
.markdown-body :deep(li) {
  margin: 0.25em 0;
}

.markdown-body :deep(a) {
  color: var(--accent);
  text-decoration: none;
}
.markdown-body :deep(a:hover) {
  text-decoration: underline;
}

.markdown-body :deep(blockquote) {
  margin: 0.6em 0;
  padding: 0.2em 0.9em;
  border-left: 3px solid var(--accent);
  color: var(--text-dim);
}

.markdown-body :deep(hr) {
  margin: 1em 0;
  border: none;
  border-top: 1px solid var(--card-border);
}

/* 行内代码（排除代码块里的 code） */
.markdown-body :deep(:not(pre) > code) {
  padding: 0.12em 0.4em;
  font-size: 0.88em;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  background: var(--hover);
  border: 1px solid var(--card-border);
  border-radius: 6px;
}

/* 表格 */
.markdown-body :deep(table) {
  margin: 0.8em 0;
  border-collapse: collapse;
  font-size: 0.9em;
}
.markdown-body :deep(th),
.markdown-body :deep(td) {
  padding: 0.4em 0.7em;
  border: 1px solid var(--card-border);
}
.markdown-body :deep(th) {
  background: var(--hover);
}

.markdown-body :deep(img) {
  max-width: 100%;
}

/* 数学公式：块级公式窄屏横向滚动，避免溢出撑破气泡 */
.markdown-body :deep(.katex-display) {
  margin: 0.6em 0;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 0.2em 0;
}
.markdown-body :deep(.katex) {
  font-size: 1.05em;
}

/* ---- 代码块：自定义容器 + highlight.js ---- */
.markdown-body :deep(.code-block) {
  margin: 0.8em 0;
  border-radius: 10px;
  overflow: hidden;
  background: #0d1117; /* 与 github-dark 底色一致，固定深色 */
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.markdown-body :deep(.code-head) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.35rem 0.75rem;
  background: rgba(255, 255, 255, 0.05);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.markdown-body :deep(.code-lang) {
  font-size: 0.72rem;
  letter-spacing: 0.03em;
  color: #9aa0b4;
  text-transform: uppercase;
}

.markdown-body :deep(.code-copy) {
  border: none;
  background: transparent;
  color: #9aa0b4;
  font-size: 0.75rem;
  cursor: pointer;
  padding: 0.15rem 0.45rem;
  border-radius: 6px;
  transition:
    background 0.15s ease,
    color 0.15s ease;
}
.markdown-body :deep(.code-copy:hover) {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.markdown-body :deep(.code-block pre) {
  margin: 0;
  padding: 0.85rem 1rem;
  overflow-x: auto;
  font-size: 0.86rem;
  line-height: 1.5;
}

.markdown-body :deep(.code-block code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  background: transparent;
  border: none;
  padding: 0;
}

/* ---- 思考过程 ---- */
.reasoning {
  align-self: flex-start;
  max-width: 76%;
  margin-bottom: 0.4rem;
}

.reasoning-head {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.6rem;
  border: 1px solid var(--card-border);
  border-radius: 999px;
  background: var(--hover);
  color: var(--text-dim);
  font-size: 0.78rem;
  cursor: pointer;
  transition: color 0.15s ease;
}

.reasoning-head:hover {
  color: var(--text);
}

.caret {
  flex-shrink: 0;
  transition: transform 0.15s ease;
}

.reasoning.open .caret,
.tool-group.open .caret {
  transform: rotate(90deg);
}

.reasoning-body {
  margin-top: 0.4rem;
  padding: 0.5rem 0.8rem;
  border-left: 2px solid var(--card-border);
  color: var(--text-dim);
  font-size: 0.85rem;
  line-height: 1.6;
  word-break: break-word;
}

/* ---- 输入区思考控件 ---- */
.composer-top {
  gap: 0.5rem;
  flex-wrap: wrap;
}

.think-toggle,
.effort-pill {
  padding: 0.25rem 0.6rem;
  border: 1px solid var(--input-border);
  border-radius: 999px;
  background: transparent;
  color: var(--text-dim);
  font-size: 0.8rem;
  cursor: pointer;
  transition:
    color 0.15s ease,
    border-color 0.15s ease,
    background 0.15s ease;
}

.think-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}

.think-toggle:hover:not(:disabled),
.effort-pill:hover:not(:disabled) {
  background: var(--hover);
  color: var(--text);
}

.think-toggle.on,
.effort-pill.on {
  border-color: var(--accent);
  color: var(--accent);
}

.effort-pills {
  display: inline-flex;
  gap: 0.25rem;
}

.think-toggle:disabled,
.effort-pill:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* ---- 工具勾选 ---- */
.tool-picker {
  position: relative;
}

.tool-menu {
  position: absolute;
  bottom: calc(100% + 6px);
  left: 0;
  z-index: 10;
  width: 280px;
  max-height: 260px;
  overflow-y: auto;
  padding: 0.4rem;
  border-radius: 12px;
  box-shadow: var(--shadow);
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.tool-opt {
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-rows: auto auto;
  column-gap: 0.5rem;
  align-items: center;
  padding: 0.4rem 0.5rem;
  border-radius: 8px;
  cursor: pointer;
}

.tool-opt:hover {
  background: var(--hover);
}

.tool-opt input {
  grid-row: 1 / 3;
  accent-color: var(--accent);
}

.tool-opt-name {
  font-size: 0.85rem;
  font-weight: 600;
}

.tool-opt-desc {
  grid-column: 2;
  font-size: 0.74rem;
  color: var(--text-dim);
}

.strategy-select {
  appearance: none;
  -webkit-appearance: none;
  padding: 0.25rem 1.7rem 0.25rem 0.7rem;
  border: 1px solid var(--input-border);
  border-radius: 999px;
  background-color: transparent;
  /* 自定义下拉箭头，避免原生样式突兀 */
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%239aa0b4' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.6rem center;
  background-size: 11px;
  color: var(--text-dim);
  font-size: 0.8rem;
  line-height: 1.3;
  cursor: pointer;
  transition:
    color 0.15s ease,
    border-color 0.15s ease,
    background-color 0.15s ease;
}

.strategy-select:hover:not(:disabled) {
  color: var(--text);
  background-color: var(--hover);
}

.strategy-select:focus-visible {
  outline: none;
  border-color: var(--accent);
}

.strategy-select:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 下拉项配色随主题（深色下不刺眼） */
.strategy-select option {
  background: var(--input-bg);
  color: var(--text);
}

/* ---- 工具组 ---- */
.tool-group {
  align-self: flex-start;
  width: 100%;
  max-width: 76%;
  margin-bottom: 0.4rem;
}

.tool-group-head {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.6rem;
  border: 1px solid var(--card-border);
  border-radius: 999px;
  background: var(--hover);
  color: var(--text-dim);
  font-size: 0.78rem;
  cursor: pointer;
  transition: color 0.15s ease;
}

.tool-group-head:hover {
  color: var(--text);
}

.tool-group-body {
  margin-top: 0.4rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

/* 单次工具调用卡片 */
.tool-card {
  border: 1px solid var(--card-border);
  border-radius: 10px;
  background: var(--hover);
  overflow: hidden;
}

.tool-card.error {
  border-color: var(--danger);
}

.tool-card-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.7rem;
}

.tool-card-icon {
  flex-shrink: 0;
  color: var(--accent);
}

.tool-card.error .tool-card-icon {
  color: var(--danger);
}

.tool-card-name {
  font-size: 0.85rem;
  font-weight: 600;
}

.tool-card-badge {
  min-width: 0;
  padding: 0.1rem 0.45rem;
  border-radius: 6px;
  background: var(--input-bg);
  border: 1px solid var(--card-border);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.74rem;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tool-card-status {
  font-size: 0.76rem;
  font-style: italic;
  color: var(--text-dim);
  opacity: 0.8;
}

.tool-card-toggle {
  margin-left: auto;
  flex-shrink: 0;
  border: none;
  background: transparent;
  color: var(--text-dim);
  font-size: 0.75rem;
  cursor: pointer;
  padding: 0.15rem 0.45rem;
  border-radius: 6px;
  transition:
    background 0.15s ease,
    color 0.15s ease;
}

.tool-card-toggle:hover {
  background: var(--input-bg);
  color: var(--text);
}

.tool-card-details {
  padding: 0 0.7rem 0.6rem;
}

.tool-detail-label {
  margin: 0.4rem 0 0.25rem;
  font-size: 0.72rem;
  letter-spacing: 0.03em;
  color: var(--text-dim);
  text-transform: uppercase;
}

.tool-console {
  margin: 0;
  padding: 0.55rem 0.7rem;
  border-radius: 8px;
  background: #0d1117;
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: #c9d1d9;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.78rem;
  line-height: 1.5;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
}

.tool-console.error {
  color: #ff9a9a;
}
</style>
