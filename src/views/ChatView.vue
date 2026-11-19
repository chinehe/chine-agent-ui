<script setup lang="ts">
// 占位：通用对话页面，功能开发中
const demo = [
  { role: 'assistant', text: '你好！我是 ChineHe 智能助手，有什么可以帮你？' },
  { role: 'user', text: '这个对话功能什么时候上线？' },
  { role: 'assistant', text: '对话功能正在开发中，敬请期待 ✨' },
]
</script>

<template>
  <div class="chat container">
    <header class="chat-head">
      <h1>通用对话</h1>
      <span class="badge">即将上线</span>
    </header>

    <div class="chat-window surface">
      <div class="chat-body">
        <div v-for="(m, i) in demo" :key="i" class="msg" :class="m.role">
          <div class="bubble">{{ m.text }}</div>
        </div>
      </div>

      <div class="chat-input">
        <input disabled placeholder="对话功能即将上线…" />
        <button type="button" class="btn btn--primary" disabled>发送</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chat {
  padding-top: clamp(2rem, 5vh, 3.5rem);
  padding-bottom: clamp(2rem, 5vh, 3.5rem);
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
  flex: 1;
}

.chat-head {
  display: flex;
  align-items: center;
  gap: 0.8rem;
}

.chat-head h1 {
  margin: 0;
  font-size: 1.6rem;
  font-weight: 800;
}

.chat-window {
  flex: 1;
  min-height: 56vh;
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
  line-height: 1.5;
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

.chat-input {
  display: flex;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  border-top: 1px solid var(--card-border);
}

.chat-input input {
  flex: 1;
  padding: 0.75rem 1rem;
  font-size: 0.95rem;
  color: var(--text);
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 12px;
  outline: none;
}
</style>
