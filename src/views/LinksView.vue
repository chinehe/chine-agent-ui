<script setup lang="ts">
import { RouterLink } from 'vue-router'

interface FriendLink {
  name: string
  description: string
  url: string
}

// 以后加友链在此数组追加即可
const links: FriendLink[] = [
  {
    name: '我的知识库',
    description: 'ChineHe 个人知识库 · 技术与学习笔记',
    url: 'https://chinehe.github.io/knowledge-mkdocs/',
  },
]
</script>

<template>
  <main class="links">
    <div class="links-head">
      <h1 class="gradient-text">友情链接</h1>
      <p class="subtitle">我们欣赏并推荐的站点</p>
    </div>

    <ul class="link-list">
      <li v-for="link in links" :key="link.url">
        <a class="surface link-card" :href="link.url" target="_blank" rel="noopener noreferrer">
          <div class="link-info">
            <span class="link-name">{{ link.name }}</span>
            <span class="link-desc">{{ link.description }}</span>
            <span class="link-url">{{ link.url }}</span>
          </div>
          <span class="link-arrow" aria-hidden="true">↗</span>
        </a>
      </li>
    </ul>

    <RouterLink class="back-link" to="/">← 返回主页</RouterLink>
  </main>
</template>

<style scoped>
.links {
  max-width: 720px;
  margin: 0 auto;
  padding: clamp(3rem, 8vh, 5rem) 1.5rem 4rem;
  display: flex;
  flex-direction: column;
  gap: 1.6rem;
  animation: rise 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

.links-head h1 {
  margin: 0;
  font-size: clamp(1.9rem, 4vw, 2.6rem);
  font-weight: 800;
  letter-spacing: -0.01em;
}

.subtitle {
  margin: 0.4rem 0 0;
  color: var(--text-dim);
  font-size: 0.98rem;
}

.link-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.link-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.3rem 1.5rem;
  text-decoration: none;
  color: var(--text);
  transition:
    transform 0.18s ease,
    box-shadow 0.25s ease,
    border-color 0.2s ease;
}

.link-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
  box-shadow:
    var(--shadow),
    0 0 60px -24px rgba(109, 94, 252, 0.5);
}

.link-info {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;
}

.link-name {
  font-size: 1.1rem;
  font-weight: 700;
}

.link-desc {
  font-size: 0.9rem;
  color: var(--text-dim);
}

.link-url {
  font-size: 0.8rem;
  color: var(--text-dim);
  opacity: 0.8;
  word-break: break-all;
}

.link-arrow {
  flex: none;
  font-size: 1.3rem;
  color: var(--accent);
}

.back-link {
  color: var(--text-dim);
  text-decoration: none;
  font-size: 0.85rem;
  transition: color 0.2s ease;
}

.back-link:hover {
  color: var(--text);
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
