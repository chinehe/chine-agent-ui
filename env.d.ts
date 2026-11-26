/// <reference types="vite/client" />

// markdown-it-texmath 未随包提供类型声明，这里补一个最小声明
declare module 'markdown-it-texmath' {
  import type { PluginWithOptions } from 'markdown-it'
  interface TexmathOptions {
    engine: unknown
    delimiters?: string | string[]
    outerSpace?: boolean
    katexOptions?: Record<string, unknown>
  }
  const texmath: PluginWithOptions<TexmathOptions>
  export default texmath
}
