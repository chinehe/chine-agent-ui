<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import axios from 'axios'

import BrandLogo from '@/components/BrandLogo.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import { useAuthStore } from '@/stores/auth'
import type { ApiError } from '@/api/types'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const username = ref('')
const password = ref('')
const error = ref('')
const submitting = ref(false)

async function onSubmit() {
  error.value = ''
  submitting.value = true
  try {
    await auth.login(username.value, password.value)
    // 跳转前让密码框失焦，释放 macOS 的「安全输入模式」，否则 SPA 卸载聚焦中的密码框会把输入法卡在英文
    ;(document.activeElement as HTMLElement | null)?.blur()
    const redirect = (route.query.redirect as string) || '/'
    router.push(redirect)
  } catch (e) {
    error.value = extractMessage(e)
  } finally {
    submitting.value = false
  }
}

// 优先展示后端统一错误响应里的 message
function extractMessage(e: unknown): string {
  if (axios.isAxiosError<ApiError>(e) && e.response?.data?.message) {
    return e.response.data.message
  }
  return '登录失败，请稍后重试'
}
</script>

<template>
  <div class="login-page">
    <div class="login-theme"><ThemeToggle /></div>
    <div class="login-inner">
      <!-- 品牌文案：平铺在整页背景上 -->
      <div class="brand">
        <RouterLink to="/" class="brand-top">
          <BrandLogo :size="40" />
          <span class="brand-name">ChineHe <span class="brand-name-dim">Agent Platform</span></span>
        </RouterLink>

        <div class="brand-hero">
          <h2 class="brand-title gradient-text">构建、编排、驾驭<br />你的 AI 智能体</h2>
          <p class="brand-desc">统一的智能体平台，让团队以更少的摩擦交付更多成果。</p>
          <ul class="brand-points">
            <li><span class="dot" />多智能体编排与协作</li>
            <li><span class="dot" />企业级安全认证</li>
            <li><span class="dot" />全链路可观测</li>
          </ul>
        </div>

        <p class="brand-foot">© 2025 ChineHe</p>
      </div>

      <!-- 悬浮的登录卡片 -->
      <section class="surface login-card">
        <div class="form-logo">
          <BrandLogo :size="44" />
        </div>
        <h1>欢迎回来</h1>
        <p class="subtitle">登录以继续使用 ChineHe Agent Platform</p>

        <form @submit.prevent="onSubmit">
          <label class="field">
            <span>用户名</span>
            <input v-model="username" autocomplete="username" placeholder="请输入用户名" required />
          </label>
          <label class="field">
            <span>密码</span>
            <input
              v-model="password"
              type="password"
              autocomplete="current-password"
              placeholder="请输入密码"
              required
            />
          </label>
          <p v-if="error" class="error">{{ error }}</p>
          <button type="submit" class="btn btn--primary" :disabled="submitting">
            {{ submitting ? '登录中…' : '登录' }}
          </button>
        </form>

        <RouterLink class="back-link" to="/">← 返回主页</RouterLink>
      </section>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  position: relative;
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: stretch;
  padding: clamp(2rem, 5vw, 4rem);
  overflow: hidden;
}

/* 左侧柔和品牌光 */
.login-page::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background:
    radial-gradient(60% 80% at 16% 30%, rgba(109, 94, 252, 0.16), transparent 60%),
    radial-gradient(50% 60% at 8% 85%, rgba(45, 212, 255, 0.1), transparent 60%);
  pointer-events: none;
}

/* 左侧点阵网格，向右淡出，增加质感 */
.login-page::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background-image: radial-gradient(circle, rgba(140, 145, 195, 0.14) 1px, transparent 1.5px);
  background-size: 26px 26px;
  -webkit-mask-image: radial-gradient(115% 115% at 0% 38%, #000 0%, transparent 52%);
  mask-image: radial-gradient(115% 115% at 0% 38%, #000 0%, transparent 52%);
  pointer-events: none;
}

.login-theme {
  position: fixed;
  top: 1.1rem;
  right: 1.1rem;
  z-index: 50;
}

/* 居中的内容带，避免卡片贴到屏幕最右 */
.login-inner {
  width: 100%;
  max-width: 1180px;
  display: flex;
  align-items: stretch;
  gap: clamp(2rem, 6vw, 5rem);
}

/* ---------- 品牌文案 ---------- */
.brand {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 0.5rem 0;
}

.brand-top {
  display: inline-flex;
  align-items: center;
  gap: 0.7rem;
  text-decoration: none;
  color: var(--text);
}

.brand-name {
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.brand-name-dim {
  color: var(--text-dim);
  font-weight: 600;
}

.brand-hero {
  max-width: 540px;
  margin: auto 0;
}

.brand-title {
  margin: 0 0 1.2rem;
  font-size: clamp(2.1rem, 3.6vw, 3.2rem);
  font-weight: 800;
  line-height: 1.16;
  letter-spacing: -0.02em;
}

.brand-desc {
  margin: 0 0 2rem;
  color: var(--text-dim);
  font-size: 1.08rem;
}

.brand-points {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.brand-points li {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  font-size: 1rem;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--accent), var(--accent-3));
  flex: none;
}

.brand-foot {
  margin: 0;
  color: var(--text-dim);
  font-size: 0.8rem;
}

/* ---------- 悬浮登录卡片 ---------- */
.login-card {
  flex: 0 0 auto;
  align-self: center;
  width: 100%;
  max-width: 440px;
  padding: clamp(2.75rem, 3.5vw, 3.75rem);
  box-shadow:
    var(--shadow),
    0 0 100px -30px rgba(109, 94, 252, 0.45);
  animation: rise 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

.form-logo {
  display: none;
  margin-bottom: 1.4rem;
}

.login-card h1 {
  margin: 0;
  font-size: 2rem;
  font-weight: 800;
  letter-spacing: -0.01em;
}

.subtitle {
  margin: 0.5rem 0 2.2rem;
  color: var(--text-dim);
  font-size: 0.95rem;
}

form {
  display: flex;
  flex-direction: column;
  gap: 1.3rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.field span {
  font-size: 0.85rem;
  color: var(--text-dim);
}

.field input {
  padding: 0.9rem 1rem;
  font-size: 0.95rem;
  color: var(--text);
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 12px;
  outline: none;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;
}

.field input::placeholder {
  color: var(--text-dim);
  opacity: 0.7;
}

.field input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 4px rgba(109, 94, 252, 0.18);
}

.btn--primary {
  width: 100%;
  margin-top: 0.6rem;
  padding-top: 0.85rem;
  padding-bottom: 0.85rem;
}

.error {
  margin: 0;
  font-size: 0.85rem;
  color: var(--danger);
}

.back-link {
  display: inline-block;
  margin-top: 1.9rem;
  font-size: 0.85rem;
  color: var(--text-dim);
  text-decoration: none;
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

/* 窄屏：隐藏品牌文案，卡片居中，顶部补 logo */
@media (max-width: 900px) {
  .login-inner {
    justify-content: center;
  }

  .brand {
    display: none;
  }

  .form-logo {
    display: block;
  }

  .login-card {
    margin: 0 auto;
  }
}
</style>
