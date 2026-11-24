<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'

import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import { computed } from 'vue'

const route = useRoute()
// appShell 页：无页脚、整页卡一屏、滚动交给内层
const isAppShell = computed(() => route.meta.appShell === true)
</script>

<template>
  <div class="layout" :class="{ 'layout--shell': isAppShell }">
    <AppHeader />
    <main class="layout-main">
      <RouterView />
    </main>
    <AppFooter v-if="!isAppShell" />
  </div>
</template>

<style scoped>
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.layout-main {
  flex: 1 0 auto;
  display: flex;
  flex-direction: column;
}

/* App Shell: 整页正好一屏，内容区把头部以外的高度占满 */
.layout--shell {
  height: 100vh;
}

.layout--shell .layout-main {
  flex: 1 1 auto;
  min-height: 0; /** 允许在flex里收缩，内存才能出现滚动条 */
  overflow: hidden;
}
</style>
