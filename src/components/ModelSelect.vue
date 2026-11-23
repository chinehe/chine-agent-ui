<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import type { LLMModel } from '@/api/types'

const props = defineProps<{
  modelValue: string | null
  options: LLMModel[]
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const open = ref(false)
const rootRef = ref<HTMLElement | null>(null)

const selected = computed(() => props.options.find((m) => m.id === props.modelValue) ?? null)

function toggle() {
  if (props.disabled) return
  open.value = !open.value
}

function choose(id: string) {
  emit('update:modelValue', id)
  open.value = false
}

// 点击组件外部 / 按 Esc 关闭
function onDocMousedown(e: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(e.target as Node)) {
    open.value = false
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false
}

// 仅在展开时挂全局监听，关闭即卸载
watch(open, (v) => {
  if (v) {
    document.addEventListener('mousedown', onDocMousedown)
    document.addEventListener('keydown', onKeydown)
  } else {
    document.removeEventListener('mousedown', onDocMousedown)
    document.removeEventListener('keydown', onKeydown)
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDocMousedown)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div ref="rootRef" class="model-select" :class="{ open, disabled }">
    <button type="button" class="ms-trigger" :disabled="disabled" @click="toggle">
      <span class="ms-label">{{ selected?.display_name ?? '选择模型' }}</span>
      <svg
        class="ms-chevron"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </button>

    <div v-if="open" class="ms-panel surface">
      <ul class="ms-list">
        <li
          v-for="m in options"
          :key="m.id"
          class="ms-option"
          :class="{ active: m.id === modelValue }"
          @click="choose(m.id)"
        >
          <span class="ms-option-main">
            <span class="ms-option-name">{{ m.display_name }}</span>
            <span v-if="m.description" class="ms-option-desc">{{ m.description }}</span>
          </span>
          <svg
            v-if="m.id === modelValue"
            class="ms-check"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </li>
        <li v-if="options.length === 0" class="ms-empty">暂无可用模型</li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.model-select {
  position: relative;
  display: inline-block;
}

.ms-trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 190px;
  padding: 0.45rem 0.7rem;
  font-size: 0.85rem;
  color: var(--text);
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 10px;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}

.ms-trigger:hover:not(:disabled) {
  border-color: var(--accent);
}

.ms-trigger:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.ms-label {
  flex: 1;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ms-chevron {
  flex-shrink: 0;
  color: var(--text-dim);
  transition: transform 0.2s ease;
}

.model-select.open .ms-chevron {
  transform: rotate(180deg);
}

/* 向上弹出，避免盖住下方输入框 */
.ms-panel {
  position: absolute;
  bottom: calc(100% + 0.4rem);
  left: 0;
  z-index: 50;
  width: max(260px, 100%);
  max-height: 320px;
  overflow-y: auto;
  padding: 0.35rem;
  border-radius: 14px;
  animation: ms-rise 0.14s ease;
}

@keyframes ms-rise {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.ms-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.ms-option {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.55rem 0.65rem;
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.12s ease;
}

.ms-option:hover,
.ms-option.active {
  background: var(--hover);
}

.ms-option-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.ms-option-name {
  font-size: 0.88rem;
  color: var(--text);
}

.ms-option.active .ms-option-name {
  color: var(--accent);
  font-weight: 600;
}

.ms-option-desc {
  font-size: 0.75rem;
  color: var(--text-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ms-check {
  flex-shrink: 0;
  color: var(--accent);
}

.ms-empty {
  padding: 0.6rem 0.65rem;
  font-size: 0.82rem;
  color: var(--text-dim);
}
</style>
