<script setup lang="ts">
import { RouterLink } from 'vue-router'

import BrandLogo from '@/components/BrandLogo.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

const nav = [
  { name: '首页', to: '/' },
  { name: '对话', to: '/chat' },
  { name: 'Agent', to: '/agents' },
  { name: '模型', to: '/models' },
]

async function onLogout() {
  await auth.logout()
}
</script>

<template>
  <header class="app-header">
    <div class="container header-inner">
      <RouterLink to="/" class="brand">
        <BrandLogo :size="30" />
        <span class="brand-name">ChineHe <span class="dim">Agent</span></span>
      </RouterLink>

      <nav class="nav">
        <RouterLink v-for="item in nav" :key="item.to" :to="item.to" class="nav-link">
          {{ item.name }}
        </RouterLink>
      </nav>

      <div class="actions">
        <ThemeToggle />
        <template v-if="auth.isAuthenticated">
          <span class="user">{{ auth.user?.username }}</span>
          <button type="button" class="btn btn--ghost btn--sm" @click="onLogout">注销</button>
        </template>
        <RouterLink v-else class="btn btn--primary btn--sm" to="/login">登录</RouterLink>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 40;
  border-bottom: 1px solid var(--card-border);
  background: var(--card-bg);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}

.header-inner {
  height: 64px;
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.brand {
  flex: 1;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  text-decoration: none;
  color: var(--text);
  font-weight: 700;
  letter-spacing: -0.01em;
}

.brand .dim {
  color: var(--text-dim);
  font-weight: 600;
}

.nav {
  display: flex;
  align-items: center;
  gap: 0.3rem;
}

.nav-link {
  padding: 0.45rem 0.85rem;
  border-radius: 10px;
  font-size: 0.95rem;
  color: var(--text-dim);
  text-decoration: none;
  transition:
    color 0.2s ease,
    background 0.2s ease;
}

.nav-link:hover {
  color: var(--text);
  background: var(--hover);
}

.nav-link.router-link-exact-active {
  color: var(--text);
  background: var(--hover);
}

.actions {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.75rem;
}

.user {
  font-size: 0.9rem;
  color: var(--text-dim);
}

@media (max-width: 720px) {
  .nav {
    display: none;
  }
}
</style>
