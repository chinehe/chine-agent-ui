<script setup lang="ts">
import { RouterLink } from 'vue-router'

const year = new Date().getFullYear()

const links = [
  { name: '首页', to: '/' },
  { name: '对话', to: '/chat' },
  { name: 'Agent', to: '/agents' },
  { name: '模型', to: '/models' },
  { name: '友情链接', to: '/links' },
]
</script>

<template>
  <footer class="app-footer">
    <div class="container footer-inner">
      <nav class="footer-nav">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="footer-link">
          {{ l.name }}
        </RouterLink>
      </nav>
      <p class="copyright">© {{ year }} ChineHe · ChineHe Agent Platform</p>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  border-top: 1px solid var(--card-border);
  background: var(--card-bg);
}

.footer-inner {
  padding-top: 1.5rem;
  padding-bottom: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  align-items: center;
  text-align: center;
}

.footer-nav {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem 1.2rem;
}

.footer-link {
  font-size: 0.9rem;
  color: var(--text-dim);
  text-decoration: none;
  transition: color 0.2s ease;
}

.footer-link:hover {
  color: var(--text);
}

.copyright {
  margin: 0;
  font-size: 0.8rem;
  color: var(--text-dim);
}
</style>
