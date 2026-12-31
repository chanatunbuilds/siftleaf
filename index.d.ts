export type Mode = 'compact' | 'compact-html' | 'hybrid' | 'semantic' | 'html' | 'binding' | 'rules'
export const defaultMode: 'hybrid'
export interface CleanOptions {
  mode?: Mode
  /** Original page URL, used to resolve links. No network request is made. */
  url?: string
  /** Legacy options select rules mode unless mode is explicit. */
  links?: boolean
  tables?: boolean
  lenient?: boolean
  keep?: (block: unknown) => boolean
  classify?: (document: unknown) => void
}
/** Returns untrusted extraction input. No scripts are executed. */
export function clean(html: string, options?: CleanOptions): string
