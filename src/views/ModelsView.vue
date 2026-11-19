<script setup lang="ts">
// 占位：模型广场，汇聚可用的大模型（待接入）
const models = [
  { name: 'GPT-4o', vendor: 'OpenAI', tag: '通用' },
  { name: 'Claude 4.5', vendor: 'Anthropic', tag: '长文本' },
  { name: 'Gemini 2.5', vendor: 'Google', tag: '多模态' },
  { name: 'DeepSeek V3', vendor: 'DeepSeek', tag: '推理' },
  { name: 'Qwen 3', vendor: '阿里云', tag: '中文' },
  { name: 'Llama 4', vendor: 'Meta', tag: '开源' },
]
</script>

<template>
  <div class="models container">
    <header class="page-head">
      <h1 class="gradient-text">模型广场</h1>
      <p class="subtitle">汇聚主流大模型，按需切换（功能开发中）</p>
    </header>

    <div class="grid">
      <article v-for="m in models" :key="m.name" class="surface model-card">
        <div class="model-top">
          <span class="model-name">{{ m.name }}</span>
          <span class="model-tag">{{ m.tag }}</span>
        </div>
        <span class="model-vendor">{{ m.vendor }}</span>
        <span class="badge">即将上线</span>
      </article>
    </div>
  </div>
</template>

<style scoped>
.models {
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
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 1.3rem;
}

.model-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 1.5rem;
  transition:
    transform 0.18s ease,
    box-shadow 0.25s ease,
    border-color 0.2s ease;
}

.model-card:hover {
  transform: translateY(-3px);
  border-color: var(--accent);
  box-shadow:
    var(--shadow),
    0 0 60px -24px rgba(109, 94, 252, 0.5);
}

.model-top {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.model-name {
  font-size: 1.1rem;
  font-weight: 700;
}

.model-tag {
  font-size: 0.72rem;
  padding: 0.12rem 0.5rem;
  border-radius: 999px;
  color: var(--accent);
  background: rgba(109, 94, 252, 0.12);
}

.model-vendor {
  font-size: 0.88rem;
  color: var(--text-dim);
}
</style>
