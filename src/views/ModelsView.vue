<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { listModels } from '@/api/models'
import type { LLMModel } from '@/api/types'

const models = ref<LLMModel[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    models.value = await listModels()
  } catch {
    error.value = '加载模型列表失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="models container">
    <header class="page-head">
      <h1 class="gradient-text">模型广场</h1>
      <p class="subtitle">汇聚可用的大模型，对话时按需切换</p>
    </header>

    <p v-if="loading" class="state">正在加载…</p>

    <div v-else-if="error" class="state">
      <p>{{ error }}</p>
      <button type="button" class="btn btn--ghost btn--sm" @click="load">重试</button>
    </div>

    <p v-else-if="models.length === 0" class="state">暂无可用模型</p>

    <div v-else class="grid">
      <article v-for="m in models" :key="m.id" class="surface model-card">
        <div class="model-top">
          <span class="model-name">{{ m.display_name }}</span>
          <span class="model-id">{{ m.model_name }}</span>
        </div>
        <p v-if="m.description" class="model-desc">{{ m.description }}</p>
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

.state {
  text-align: center;
  color: var(--text-dim);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.9rem;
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
  flex-direction: column;
  gap: 0.25rem;
}

.model-name {
  font-size: 1.1rem;
  font-weight: 700;
}

.model-id {
  font-size: 0.78rem;
  color: var(--accent);
  font-family: ui-monospace, 'SFMono-Regular', Menlo, monospace;
}

.model-desc {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--text-dim);
}
</style>
