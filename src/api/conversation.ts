import { http } from './http'
import type { Conversation, ConversationPage } from './types'

// 会话列表
export async function listConversations(page = 1, pageSize = 20): Promise<ConversationPage> {
  const resp = await http.get<ConversationPage>('/conversations', {
    params: { page, page_size: pageSize },
  })
  return resp.data
}

// 显式创建新会话
export async function createConversation(title?: string): Promise<Conversation> {
  const resp = await http.post<Conversation>('/conversations', {
    title,
  })
  return resp.data
}

// 重命名，返回更新后的会话
export async function renameConversation(id: string, title: string): Promise<Conversation> {
  const resp = await http.patch<Conversation>(`/conversations/${id}`, { title })
  return resp.data
}

// 删除单个（204）
export async function deleteConversation(id: string): Promise<void> {
  await http.delete(`/conversations/${id}`)
}

// 批量删除（204，后端对不存在/非本人的 id 静默忽略）
export async function batchDeleteConversations(ids: string[]): Promise<void> {
  await http.post('/conversations/batch-delete', { ids })
}
