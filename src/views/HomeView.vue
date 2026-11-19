<script setup lang="ts">
import { RouterLink } from 'vue-router'

const features = [
  {
    icon: '💬',
    title: '通用对话',
    desc: '与模型自然交流，支持多轮上下文。',
    to: '/chat',
  },
  {
    icon: '🤖',
    title: 'Agent 广场',
    desc: '挑选预置智能体，直接开始使用。',
    to: '/agents',
  },
  {
    icon: '🧩',
    title: '模型广场',
    desc: '汇聚主流大模型，按需切换。',
    to: '/models',
  },
]
</script>

<template>
  <div class="home">
    <section class="hero container">
      <div class="badge">✦ AI Agent Platform</div>
      <h1 class="gradient-text">构建、编排、驾驭<br />你的 AI 智能体</h1>
      <p class="lead">
        统一的智能体平台：对话、Agent、模型一站式搞定，让团队以更少的摩擦交付更多成果。
      </p>
      <div class="hero-actions">
        <RouterLink class="btn btn--primary" to="/chat">开始对话</RouterLink>
        <RouterLink class="btn btn--ghost" to="/agents">浏览 Agent</RouterLink>
      </div>
    </section>

    <section class="features container">
      <RouterLink v-for="f in features" :key="f.to" :to="f.to" class="surface feature">
        <span class="feature-icon">{{ f.icon }}</span>
        <h3 class="feature-title">{{ f.title }}</h3>
        <p class="feature-desc">{{ f.desc }}</p>
        <span class="feature-more">进入 →</span>
      </RouterLink>
    </section>
  </div>
</template>

<style scoped>
.home {
  padding: clamp(3rem, 8vh, 6rem) 0 4rem;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.2rem;
  animation: rise 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

.hero h1 {
  margin: 0.4rem 0 0;
  font-size: clamp(2.3rem, 6vw, 4rem);
  font-weight: 800;
  line-height: 1.12;
  letter-spacing: -0.02em;
}

.lead {
  max-width: 640px;
  margin: 0;
  font-size: 1.1rem;
  color: var(--text-dim);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.9rem;
  margin-top: 0.6rem;
}

.features {
  margin-top: clamp(3rem, 7vh, 5rem);
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1.3rem;
}

.feature {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1.6rem;
  text-decoration: none;
  color: var(--text);
  transition:
    transform 0.18s ease,
    box-shadow 0.25s ease,
    border-color 0.2s ease;
}

.feature:hover {
  transform: translateY(-3px);
  border-color: var(--accent);
  box-shadow:
    var(--shadow),
    0 0 60px -24px rgba(109, 94, 252, 0.5);
}

.feature-icon {
  font-size: 1.8rem;
}

.feature-title {
  margin: 0.3rem 0 0;
  font-size: 1.15rem;
  font-weight: 700;
}

.feature-desc {
  margin: 0;
  font-size: 0.92rem;
  color: var(--text-dim);
}

.feature-more {
  margin-top: 0.4rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--accent);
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
