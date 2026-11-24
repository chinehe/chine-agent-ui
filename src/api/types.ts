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
  // 能力位：前端据此显隐思考开关 / 等级选择器
  supports_thinking: boolean
  thinking_toggleable: boolean
  supports_effort: boolean
  returns_reasoning_text: boolean
  supports_tools: boolean
  supports_builtin_search: boolean
  context_window: number | null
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

// 推理等级
export type Effort = 'low' | 'medium' | 'high'

// 消息
export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  model_id: string | null
  created_at: string
  // 用量（assistant 消息有值；user 消息与旧数据为 null）
  prompt_tokens?: number | null
  completion_tokens?: number | null
  total_tokens?: number | null
  // 以下为前端流式期间的临时字段，后端历史不返回（推理不持久化）
  reasoning?: string
  reasoningStreaming?: boolean
}
