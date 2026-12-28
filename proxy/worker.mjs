const origin = 'https://chanatunbuilds.github.io'
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Expose-Headers': 'X-Source-URL, X-Source-Charset',
  'Cache-Control': 'no-store',
  'Content-Type': 'application/octet-stream',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; sandbox"
}
const fail = status => new Response(null, {status, headers})

// Use only Workers' public Internet fetch. Never attach private network bindings.
function target(value, base) {
  const url = new URL(value, base)
  const host = url.hostname
  if (url.protocol !== 'https:' || url.port || url.username || url.password ||
      !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(host) ||
      /\.(localhost|local|internal|home|lan|arpa|onion|test|invalid)$/.test(host) ||
      host === 'siftleaf-fetch' || host.endsWith('.workers.dev')) throw Error()
  url.hash = ''
  return url
}

async function bounded(body, max) {
  if (!body) return null
  const chunks = []
  let size = 0
  for await (const chunk of body) {
    size += chunk.length
    if (size > max) return null
    chunks.push(chunk)
  }
  return new Blob(chunks)
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/fetch') return fail(404)
    if (request.method !== 'POST') return fail(405)
    if (request.headers.get('Origin') !== origin) return fail(403)
    const key = request.headers.get('CF-Connecting-IP') || 'unknown'
    if (!(await env.LIMIT.limit({key})).success) return fail(429)
    let url
    try {
      const body = await bounded(request.body, 4096)
      if (!body) return fail(400)
      url = target(await body.text())
    } catch { return fail(400) }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 10000)
    try {
      for (let hop = 0; hop <= 3; hop++) {
        const res = await fetch(url.href, {
          redirect: 'manual', signal: controller.signal,
          headers: {Accept: 'text/html, application/xhtml+xml', 'User-Agent': 'Siftleaf-Playground/1.0'}
        })
        if ([301,302,303,307,308].includes(res.status)) {
          await res.body?.cancel()
          const next = res.headers.get('Location')
          if (!next) return fail(502)
          url = target(next, url)
          continue
        }
        if (!res.ok) return fail(502)
        const type = res.headers.get('Content-Type') || ''
        if (!/^(text\/html|application\/xhtml\+xml)\s*(;|$)/i.test(type)) return fail(415)
        const html = await bounded(res.body, 2000000)
        if (!html) return fail(413)
        return new Response(html, {headers: {
          ...headers, 'X-Source-URL': url.href,
          'X-Source-Charset': type.match(/charset=["']?([\w.-]+)/i)?.[1] || 'utf-8'
        }})
      }
      return fail(502)
    } catch { return fail(controller.signal.aborted ? 504 : 502) }
    finally { clearTimeout(timer) }
  }
}
