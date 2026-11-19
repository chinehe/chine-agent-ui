import { http } from './http'
import type { LLMModel } from './types'

// 模型广场
export async function listModels(): Promise<LLMModel[]> {
  const resp = await http.get<LLMModel[]>('/models')
  return resp.data
}
