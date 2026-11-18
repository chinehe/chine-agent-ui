export interface TokenResponse {
  access_token: string
  token_type: 'bearer'
  access_token_expires_at: string
  refresh_token: string
  refresh_token_expires_at: string
}

export interface User {
  id: string
  username: string
  is_active: boolean
  created_at: string
}

// 后端统一错误应答结构
export interface ApiError {
  code: string
  message: string
  request_id: string | null
  details: unknown
}
