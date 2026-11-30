import { http, runSingleFlightRefresh } from './http'
import type { Effort, Message } from './types'

// 用量
export interface Usage {
  prompt_tokens: number | null
  completion_tokens: number | null
  total_tokens: number | null
}

// 拉某会话的全部历史消息（后端按 created_at, id 升序）
export async function listMessages(conversationId: string): Promise<Message[]> {
  const resp = await http.get<Message[]>(`/conversations/${conversationId}/messages`)
  return resp.data
}

import { getAccessToken } from './token'

const SEND_URL = '/api/v1/conversations/messages'

// 发消息请求体
export interface ChatSendPayload {
  conversation_id?: string
  model_id: string
  content: string
  thinking_mode?: 'off' | 'auto' | 'on'
  effort?: Effort
  web_search?: boolean
  strategy?: string
  enabled_tools?: string[]
}

// 流式事件回调
export interface ChatStreamHandlers {
  onMeta?: (conversationId: string) => void
  onDelta?: (content: string) => void
  onReasoning?: (content: string) => void
  onReasoningEnd?: () => void
  onToolCall?: (call: { id: string; name: string; arguments: string }) => void
  onToolResult?: (result: {
    tool_call_id: string
    name: string
    content: string
    is_error: boolean
  }) => void
  onStep?: (index: number) => void
  onUsage?: (usage: Usage) => void
  onTitle?: (content: string) => void
  onError?: (message: string) => void
}

// 解析单个SSE帧
function handleSSEFrame(frame: string, handlers: ChatStreamHandlers): void {
  let event = 'message'
  const dataLines: string[] = []

  for (const line of frame.split('\n')) {
    if (line.startsWith('event: ')) {
      event = line.slice(6).trim()
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trim())
    }
  }

  if (dataLines.length === 0) {
    return
  }

  const data = JSON.parse(dataLines.join('\n'))
  switch (event) {
    case 'meta':
      handlers.onMeta?.(data.conversation_id)
      break
    case 'delta':
      handlers.onDelta?.(data.content)
      break
    case 'reasoning':
      handlers.onReasoning?.(data.content)
      break
    case 'reasoning_end':
      handlers.onReasoningEnd?.()
      break
    case 'usage':
      handlers.onUsage?.(data)
      break
    case 'title':
      handlers.onTitle?.(data.title)
      break
    case 'error':
      handlers.onError?.(data.message)
      break
    case 'tool_call':
      handlers.onToolCall?.(data)
      break
    case 'tool_result':
      handlers.onToolResult?.(data)
      break
    case 'step_start':
      handlers.onStep?.(Number(data.label))
      break
    // step_end 暂不处理：用 step_start 作分隔即可；step_end 留给将来携带每步小结(耗时/token)
    // done 无需处理，流结束即完成
  }
}

// 以fetch方式打开SSE流
function openSSEStream(payload: ChatSendPayload, token: string | null, signal?: AbortSignal) {
  return fetch(SEND_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
    signal,
  })
}

// 发送并流式消费
export async function sendMessageStream(
  payload: ChatSendPayload,
  handlers: ChatStreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  let resp = await openSSEStream(payload, getAccessToken(), signal)

  // 401：刷新一次令牌再重发
  if (resp.status === 401) {
    const newToken = await runSingleFlightRefresh()
    resp = await openSSEStream(payload, newToken, signal)
  }

  // 错误处理
  if (!resp.ok) {
    let message = '发送失败，请稍后重试'
    try {
      const err = await resp.json()
      if (err?.message) {
        message = err.message
      }
    } catch {
      // 响应体不是JSON，用默认文案
    }
    throw new Error(message)
  }
  if (!resp.body) {
    throw new Error('无响应流')
  }

  // 逐块读取
  const reader = resp.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) {
      break
    }
    buffer += decoder.decode(value, { stream: true })
    let sep = buffer.indexOf('\n\n')
    while (sep !== -1) {
      const frame = buffer.slice(0, sep)
      buffer = buffer.slice(sep + 2)
      handleSSEFrame(frame, handlers)
      sep = buffer.indexOf('\n\n')
    }
  }
}
