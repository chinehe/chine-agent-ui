import { http } from './http'
import type { TokenResponse, User } from './types'

export async function login(username: string, password: string): Promise<TokenResponse> {
  const resp = await http.post<TokenResponse>('/auth/login', { username, password })
  return resp.data
}

export async function logout(refreshToken: string): Promise<void> {
  await http.post('/auth/logout', { refresh_token: refreshToken })
}

export async function fetchMe(): Promise<User> {
  const resp = await http.get<User>('/auth/me')
  return resp.data
}
