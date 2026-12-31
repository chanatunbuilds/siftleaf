import { clean } from 'siftleaf'

/**
 * Wrap a fetch function so HTML responses arrive already cleaned by Siftleaf.
 * Pass the result as `createWebFetchTool({ fetch })`. The tool returns
 * `text/markdown` as is, so its own HTML extraction is skipped. URL checks,
 * redirects, timeouts and pagination stay with the tool.
 *
 * @param {typeof fetch} [baseFetch] Transport to wrap, e.g. guarded-fetch.
 * @param {{ mode?: import('siftleaf').Mode, maxBytes?: number }} [options]
 *   Pages larger than maxBytes are passed on untouched, so the tool's own size
 *   limit still applies.
 */
export function siftleafFetch(baseFetch = fetch, { mode = 'hybrid', maxBytes = 10 * 1024 * 1024 } = {}) {
  return async (input, init) => {
    const response = await baseFetch(input, init)
    const type = response.headers.get('content-type') ?? ''
    const media = type.split(';')[0].trim().toLowerCase()
    if (!response.ok || !response.body || (media !== 'text/html' && media !== 'application/xhtml+xml')) {
      return response
    }

    const reader = response.body.getReader()
    const chunks = []
    let size = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      size += value.byteLength
      if (size > maxBytes) return new Response(replay(chunks, reader), response)
    }

    const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer())
    const url = input instanceof Request ? input.url : String(input)
    const headers = new Headers(response.headers)
    headers.set('content-type', 'text/markdown; charset=utf-8')
    headers.delete('content-length')
    headers.delete('content-encoding')
    return new Response(clean(decode(bytes, type), { url, mode }), {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  }
}

/** The chunks already read, followed by the rest of the original body. */
function replay(chunks, reader) {
  let next = 0
  return new ReadableStream({
    async pull(controller) {
      if (next < chunks.length) return controller.enqueue(chunks[next++])
      const { done, value } = await reader.read()
      if (done) controller.close()
      else controller.enqueue(value)
    },
    cancel: (reason) => reader.cancel(reason),
  })
}

/** Charset from the Content-Type header, then a meta tag, then UTF-8. */
function decode(bytes, contentType) {
  const head = new TextDecoder('windows-1252').decode(bytes.subarray(0, 1024))
  const charset =
    contentType.match(/charset\s*=\s*"?([^";\s]+)/i)?.[1] ??
    head.match(/<meta[^>]+charset\s*=\s*["']?\s*([\w.:-]+)/i)?.[1]
  let decoder
  try {
    decoder = new TextDecoder(charset || 'utf-8')
  } catch {
    decoder = new TextDecoder()
  }
  return decoder.decode(bytes)
}
