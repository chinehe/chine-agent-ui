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

// 模型广场的单个模型
export interface LLMModel {
  id: string
  model_name: string
  display_name: string
  description: string | null
  sort_order: number
}

// 会话
export interface Conversation {
  id: string
  title: string
  last_model_id: string | null
  created_at: string
  updated_at: string
}

// 会话分页列表
export interface ConversationPage {
  items: Conversation[]
  total: number
  page: number
  page_size: number
}

// 消息
export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  model_id: string | null
  created_at: string
}
