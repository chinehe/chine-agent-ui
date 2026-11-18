<script setup lang="ts">
import { RouterLink } from 'vue-router'

import BrandLogo from '@/components/BrandLogo.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

async function onLogout() {
  await auth.logout()
}
</script>

<template>
  <main class="home">
    <div class="home-brand">
      <BrandLogo :size="60" />
      <div class="badge">✦ AI Platform</div>
    </div>

    <h1 class="title gradient-text">ChineHe Agent Platform</h1>

    <template v-if="auth.isAuthenticated">
      <p class="subtitle">
        你好，<strong>{{ auth.user?.username }}</strong
        >，欢迎回来。
      </p>
      <button type="button" class="btn btn--ghost" @click="onLogout">注销</button>
    </template>
    <template v-else>
      <p class="subtitle">构建、编排、驾驭你的 AI 智能体</p>
      <RouterLink class="btn btn--primary" to="/login">立即登录</RouterLink>
    </template>
  </main>
</template>

<style scoped>
.home {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 1.2rem;
  padding: 2rem 1.25rem;
  animation: rise 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

.home-brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.9rem;
}

.title {
  margin: 0.2rem 0 0;
  font-size: clamp(2.1rem, 5.5vw, 3.6rem);
  font-weight: 800;
  letter-spacing: -0.02em;
}

.subtitle {
  margin: 0;
  font-size: 1.05rem;
  color: var(--text-dim);
}

.subtitle strong {
  color: var(--text);
}

.btn {
  margin-top: 0.6rem;
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
