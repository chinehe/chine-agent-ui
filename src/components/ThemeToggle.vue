<script setup lang="ts">
import { computed } from 'vue'

import { useTheme } from '@/composables/useTheme'

const { mode, cycle } = useTheme()

const label = computed(() =>
  mode.value === 'system' ? '跟随系统' : mode.value === 'light' ? '浅色' : '深色',
)
</script>

<template>
  <button
    class="theme-toggle"
    type="button"
    :title="`主题：${label}（点击切换）`"
    :aria-label="`主题：${label}，点击切换`"
    @click="cycle"
  >
    <!-- 跟随系统：显示器 -->
    <svg
      v-if="mode === 'system'"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
    <!-- 浅色：太阳 -->
    <svg
      v-else-if="mode === 'light'"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path
        d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
      />
    </svg>
    <!-- 深色：月亮 -->
    <svg
      v-else
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  </button>
</template>

<style scoped>
.theme-toggle {
  position: fixed;
  top: 1.1rem;
  right: 1.1rem;
  z-index: 50;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  color: var(--text);
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 12px;
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  cursor: pointer;
  transition:
    background 0.2s ease,
    transform 0.15s ease,
    box-shadow 0.25s ease;
}

.theme-toggle:hover {
  background: var(--hover);
  box-shadow: 0 8px 24px -12px rgba(0, 0, 0, 0.5);
}

.theme-toggle:active {
  transform: translateY(1px);
}

.theme-toggle svg {
  width: 20px;
  height: 20px;
}
</style>
