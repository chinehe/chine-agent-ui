import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'

import { clearToken, getAccessToken, getRefreshToken, setToken } from './token'
import type { TokenResponse } from './types'

// 所有业务请求都走这个示例
export const http = axios.create({
  baseURL: '/api/v1',
})

// 这些认证端点不触发自动刷新，否则会死循环
const AUTH_PATHS = ['/auth/login', '/auth/refresh', '/auth/logout']

function isAuthPath(url: string | undefined): boolean {
  return !!url && AUTH_PATHS.some((p) => url.startsWith(p))
}

// 请求拦截器，带上access token
http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken()
  if (token && !isAuthPath(config.url)) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 单飞刷新
// 同一时刻只允许一个刷新请求在途，其余 401 等它完成后用新令牌重试
let refreshing: Promise<string> | null = null

async function refreshAccessToken(): Promise<string> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    throw new Error('no refresh token')
  }

  // 用裸 axios（不走上面的实例/拦截器）发刷新请求，避免递归
  const resp = await axios.post<TokenResponse>('/api/v1/auth/refresh', {
    refresh_token: refreshToken,
  })
  setToken(resp.data.access_token, resp.data.refresh_token)
  return resp.data.access_token
}

export function runSingleFlightRefresh(): Promise<string> {
  if (!refreshing) {
    refreshing = refreshAccessToken().finally(() => {
      refreshing = null
    })
  }
  return refreshing
}

// 响应拦截器：401 时刷新一次并重试原请求
http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !isAuthPath(original.url)
    ) {
      original._retry = true
      try {
        const newToken = await runSingleFlightRefresh()
        original.headers.Authorization = `Bearer ${newToken}`
        return http(original)
      } catch (refreshError) {
        // 刷新也失败：清空本地登录态，交给上层跳登录页
        clearToken()
        return Promise.reject(refreshError)
      }
    }

    return Promise.reject(error)
  },
)
