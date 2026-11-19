<script setup lang="ts">
// 占位：Agent 广场，点击进入对应 Agent 的使用页（待实现）
const agents = [
  { icon: '🧠', name: '通用助手', desc: '日常问答与写作的全能帮手。' },
  { icon: '💻', name: '代码助手', desc: '生成、解释与调试多语言代码。' },
  { icon: '📊', name: '数据分析师', desc: '解读数据、生成图表与洞察。' },
  { icon: '✍️', name: '文案写手', desc: '营销文案、文章与润色改写。' },
  { icon: '🌐', name: '翻译官', desc: '多语种互译，保留语气与语境。' },
  { icon: '🎧', name: '客服助手', desc: '基于知识库的自动客服应答。' },
]
</script>

<template>
  <div class="agents container">
    <header class="page-head">
      <h1 class="gradient-text">Agent 广场</h1>
      <p class="subtitle">挑选一个智能体开始使用（功能开发中）</p>
    </header>

    <div class="grid">
      <article v-for="a in agents" :key="a.name" class="surface agent-card">
        <span class="agent-icon">{{ a.icon }}</span>
        <h3 class="agent-name">{{ a.name }}</h3>
        <p class="agent-desc">{{ a.desc }}</p>
        <span class="badge">即将上线</span>
      </article>
    </div>
  </div>
</template>

<style scoped>
.agents {
  padding-top: clamp(2.5rem, 6vh, 4rem);
  padding-bottom: 4rem;
}

.page-head {
  text-align: center;
  margin-bottom: 2.4rem;
}

.page-head h1 {
  margin: 0;
  font-size: clamp(1.9rem, 4vw, 2.6rem);
  font-weight: 800;
  letter-spacing: -0.01em;
}

.subtitle {
  margin: 0.5rem 0 0;
  color: var(--text-dim);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1.3rem;
}

.agent-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 1.6rem;
  transition:
    transform 0.18s ease,
    box-shadow 0.25s ease,
    border-color 0.2s ease;
}

.agent-card:hover {
  transform: translateY(-3px);
  border-color: var(--accent);
  box-shadow:
    var(--shadow),
    0 0 60px -24px rgba(109, 94, 252, 0.5);
}

.agent-icon {
  font-size: 1.8rem;
}

.agent-name {
  margin: 0.2rem 0 0;
  font-size: 1.1rem;
  font-weight: 700;
}

.agent-desc {
  margin: 0 0 0.4rem;
  font-size: 0.9rem;
  color: var(--text-dim);
}
</style>
