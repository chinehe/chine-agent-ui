import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import * as authApi from '@/api/auth'
import { clearToken, getAccessToken, getRefreshToken, setToken } from '@/api/token'
import type { User } from '@/api/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)

  const isAuthenticated = computed(() => user.value !== null)

  async function login(username: string, password: string): Promise<void> {
    const tokens = await authApi.login(username, password)
    setToken(tokens.access_token, tokens.refresh_token)
    user.value = await authApi.fetchMe()
  }

  async function logout(): Promise<void> {
    const refreshToken = getRefreshToken()
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken)
      }
    } finally {
      // 不管后端成不成，本地都清掉
      clearToken()
      user.value = null
    }
  }

  // 应用启动时若本地有令牌，尝试用它恢复登录态
  async function restore(): Promise<void> {
    if (!getAccessToken()) {
      return
    }
    try {
      user.value = await authApi.fetchMe()
    } catch {
      clearToken()
      user.value = null
    }
  }

  return { user, isAuthenticated, login, logout, restore }
})
