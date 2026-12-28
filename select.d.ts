import type { Mode } from './index.js'
export interface SelectOptions {
  mode?: Mode
  url?: string
  /** Positive cl100k_base token limit. Defaults to 1024. */
  budget?: number
  query?: string
  pricing?: boolean
}
/** Selects an excerpt. May omit facts outside the requested budget. */
export function select(html: string, options?: SelectOptions): string
