<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 40 })
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="ChineHe Agent Platform"
  >
    <defs>
      <!-- 渐变直接引用全站主题色，改一处即可整体换色 -->
      <linearGradient id="chlogo-c" x1="8" y1="12" x2="40" y2="36" gradientUnits="userSpaceOnUse">
        <stop style="stop-color: var(--accent)" />
        <stop offset="1" style="stop-color: var(--accent-2)" />
      </linearGradient>
    </defs>

    <!-- 开口圆环：呼应 ChineHe 的 “C” -->
    <path
      d="M33 34.72 A 14 14 0 1 1 33 13.28"
      stroke="url(#chlogo-c)"
      stroke-width="4.5"
      stroke-linecap="round"
    />
    <!-- 环口中的节点：代表 agent -->
    <circle cx="37.5" cy="24" r="4" style="fill: var(--accent-3)" />
  </svg>
</template>
