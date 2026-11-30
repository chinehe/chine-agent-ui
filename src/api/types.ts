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
  enabled_tools: string[]
  strategy: string | null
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
  role: 'user' | 'assistant' | 'tool'
  content: string
  model_id: string | null
  created_at: string
  prompt_tokens?: number | null
  completion_tokens?: number | null
  total_tokens?: number | null
  // 后端持久化的工具字段（重载历史时有值）
  tool_calls?: { id: string; name: string; arguments: string }[] | null
  tool_call_id?: string | null
  // 前端字段
  reasoning?: string
  reasoningStreaming?: boolean
  toolSteps?: ToolStep[]
  // assistant 消息按事件到达顺序排列的段落：实现 思考→工具→思考→工具→回答 的交错展示
  segments?: MessageSegment[]
}

// assistant 消息的有序段落（按到达顺序渲染）
export type MessageSegment =
  | { kind: 'reasoning'; text: string; streaming?: boolean }
  | {
      kind: 'tool'
      id: string
      name: string
      arguments: string
      result?: string
      isError?: boolean
    }
  | { kind: 'text'; text: string }
  | { kind: 'step'; index: number }

// Agent 工具信息（GET /agent/tools）
export interface ToolInfo {
  name: string
  description: string
  parameters: Record<string, unknown>
}

// Agent 策略信息（GET /agent/strategies）
export interface StrategyInfo {
  name: string
}

// 一次工具调用的展示步骤（前端把 tool_call + tool_result 拼成它）
export interface ToolStep {
  id: string // tool_call_id
  name: string
  arguments: string
  result?: string
  isError?: boolean
}
