import { ref } from 'vue'

export type ThemeMode = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'chine_agent.theme'
const ORDER: ThemeMode[] = ['system', 'light', 'dark']

const media = window.matchMedia('(prefers-color-scheme: dark)')

function readSavedMode(): ThemeMode {
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system'
}

// 模块级单例：整个应用共享同一份主题状态
const mode = ref<ThemeMode>(readSavedMode())

function resolve(m: ThemeMode): 'light' | 'dark' {
  if (m === 'system') {
    return media.matches ? 'dark' : 'light'
  }
  return m
}

function apply(): void {
  document.documentElement.dataset.theme = resolve(mode.value)
}

function setMode(m: ThemeMode): void {
  mode.value = m
  localStorage.setItem(STORAGE_KEY, m)
  apply()
}

function cycle(): void {
  const next = ORDER[(ORDER.indexOf(mode.value) + 1) % ORDER.length] ?? 'system'
  setMode(next)
}

// 系统主题变化时，仅在「跟随系统」模式下自动切换
media.addEventListener('change', () => {
  if (mode.value === 'system') {
    apply()
  }
})

// 模块加载即应用一次（与 index.html 的内联脚本保持一致）
apply()

export function useTheme() {
  return { mode, setMode, cycle }
}
