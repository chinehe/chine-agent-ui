import { http } from './http'
import type { StrategyInfo, ToolInfo } from './types'

// 可用工具列表
export async function listTools(): Promise<ToolInfo[]> {
  const resp = await http.get<ToolInfo[]>('/agent/tools')
  return resp.data
}

// 可用策略列表
export async function listStrategies(): Promise<StrategyInfo[]> {
  const resp = await http.get<StrategyInfo[]>('/agent/strategies')
  return resp.data
}
