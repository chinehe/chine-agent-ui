<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'

import { useChatStore } from '@/stores/chat'

const chat = useChatStore()
// state 用 storeToRefs 保持响应式；action 可直接从 chat 上调
const { models, selectedModelId, conversations, currentId, messages, streaming, loadingMessage } =
  storeToRefs(chat)

const draft = ref('')
const bodyRef = ref<HTMLElement | null>(null)

onMounted(() => {
  chat.loadModels()
  chat.loadConversations()
})

async function scrollToBottom() {
  await nextTick()
  if (bodyRef.value) {
    bodyRef.value.scrollTop = bodyRef.value.scrollHeight
  }
}

// 消息内容变化（含流式逐字拼接）时滚到底部
watch(messages, scrollToBottom, { deep: true })

async function onSend() {
  if (!draft.value.trim() || streaming.value) {
    return
  }
  const text = draft.value
  draft.value = ''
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
  chat.newConversation()
  draft.value = ''
}

function onSelect(id: string) {
  if (streaming.value || id === currentId.value) {
    return
  }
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
</script>

<template>
  <div class="chat-layout container">
    <!-- 左：会话列表 -->
    <aside class="sidebar surface">
      <button type="button" class="btn btn--primary btn--sm new-btn" :disabled="streaming" @click="onNew">
        ＋ 新对话
      </button>
      <ul class="conv-list">
        <li
          v-for="c in conversations"
          :key="c.id"
          class="conv-item"
          :class="{ active: c.id === currentId }"
          @click="onSelect(c.id)"
        >
          <span class="conv-title">{{ c.title }}</span>
          <span class="conv-actions">
            <button type="button" title="重命名" @click.stop="onRename(c.id, c.title)">✎</button>
            <button type="button" title="删除" @click.stop="onDelete(c.id)">🗑</button>
          </span>
        </li>
        <li v-if="conversations.length === 0" class="conv-empty">还没有对话</li>
      </ul>
    </aside>

    <!-- 右：消息区 -->
    <section class="main surface">
      <div ref="bodyRef" class="chat-body">
        <p v-if="loadingMessage" class="hint">加载中…</p>
        <p v-else-if="messages.length === 0" class="hint">开始一段新对话吧 ✨</p>
        <div v-for="m in messages" :key="m.id" class="msg" :class="m.role">
          <div class="bubble">{{ m.content }}<span v-if="streaming && m.role === 'assistant' && m.content === ''" class="typing">…</span></div>
        </div>
      </div>

      <div class="composer">
        <!-- 输入框上方的控制条：模型选择器（后续可加别的控件） -->
        <div class="toolbar">
          <select
            v-model="selectedModelId"
            class="model-select"
            :disabled="streaming || models.length === 0"
          >
            <option v-for="m in models" :key="m.id" :value="m.id">{{ m.display_name }}</option>
          </select>
        </div>

        <div class="input-row">
          <textarea
            v-model="draft"
            class="chat-textarea"
            rows="1"
            placeholder="输入消息，Enter 发送，Shift+Enter 换行"
            @keydown="onKeydown"
          />
          <button v-if="!streaming" type="button" class="btn btn--primary" :disabled="!draft.trim() || !selectedModelId" @click="onSend">
            发送
          </button>
          <button v-else type="button" class="btn btn--ghost" @click="chat.stop()">停止</button>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.chat-layout {
  display: flex;
  gap: 1.2rem;
  padding-top: clamp(1.5rem, 3vh, 2.5rem);
  padding-bottom: clamp(1.5rem, 3vh, 2.5rem);
  height: calc(100vh - 150px);
  min-height: 480px;
}

/* ---- 左栏 ---- */
.sidebar {
  flex: 0 0 260px;
  display: flex;
  flex-direction: column;
  padding: 1rem;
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
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.15s ease;
}

.conv-item:hover {
  background: var(--hover);
}

.conv-item.active {
  background: var(--hover);
  border: 1px solid var(--accent);
}

.conv-title {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 0.9rem;
}

.conv-actions {
  display: none;
  gap: 0.2rem;
}

.conv-item:hover .conv-actions {
  display: flex;
}

.conv-actions button {
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 0.8rem;
  opacity: 0.7;
}

.conv-actions button:hover {
  opacity: 1;
}

.conv-empty {
  color: var(--text-dim);
  font-size: 0.85rem;
  padding: 0.6rem 0.7rem;
}

/* ---- 右栏 ---- */
.main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.chat-body {
  flex: 1;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  overflow-y: auto;
}

.hint {
  margin: auto;
  color: var(--text-dim);
}

.msg {
  display: flex;
}

.msg.user {
  justify-content: flex-end;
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

.msg.assistant .bubble {
  background: var(--hover);
  border: 1px solid var(--card-border);
  border-top-left-radius: 4px;
}

.msg.user .bubble {
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  color: #fff;
  border-top-right-radius: 4px;
}

.typing {
  opacity: 0.6;
}

/* ---- 输入区 ---- */
.composer {
  border-top: 1px solid var(--card-border);
  padding: 0.9rem 1.2rem 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.toolbar {
  display: flex;
  gap: 0.6rem;
}

.model-select {
  padding: 0.4rem 0.7rem;
  font-size: 0.85rem;
  color: var(--text);
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 10px;
  outline: none;
}

.input-row {
  display: flex;
  gap: 0.7rem;
  align-items: flex-end;
}

.chat-textarea {
  flex: 1;
  resize: none;
  max-height: 160px;
  padding: 0.75rem 1rem;
  font-size: 0.95rem;
  font-family: inherit;
  color: var(--text);
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 12px;
  outline: none;
}

.chat-textarea:focus {
  border-color: var(--accent);
}

@media (max-width: 720px) {
  .sidebar {
    display: none;
  }
}
</style>
