import type { Mode } from 'siftleaf'

export function siftleafFetch(
  baseFetch?: typeof fetch,
  options?: { mode?: Mode; maxBytes?: number },
): typeof fetch
