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

// 更新会话（部分更新：标题 / 工具勾选 / 策略），对应后端 PATCH /conversations/{id}
export async function updateConversation(
  id: string,
  patch: { title?: string; enabled_tools?: string[]; strategy?: string | null },
): Promise<Conversation> {
  const resp = await http.patch<Conversation>(`/conversations/${id}`, patch)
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
