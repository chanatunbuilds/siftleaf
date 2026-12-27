const unsafeScheme = /^(?:javascript|vbscript|data):/i
const control = /[\u0000-\u001f\u007f]/

function escapeLabel(value) {
  return value.replace(/([\\`*_{}\[\]])/g, '\\$1')
}

function escapeDestination(value) {
  // Escape Markdown syntax while leaving balanced URL parentheses readable.
  if (!/[()\\`*_{}\[\]<>]/.test(value)) return value
  let out = ''
  let depth = 0
  for (const ch of value) {
    if (ch === '(') { depth++; out += ch }
    else if (ch === ')' && depth > 0) { depth--; out += ch }
    else if (ch === ')') out += '\\)'
    else if (/[\\`*_{}\[\]<>]/.test(ch)) out += `\\${ch}`
    else out += ch
  }
  if (depth) return `<${value.replace(/>/g, '%3E')}>`
  return out
}

/** Return a compact Markdown inline link, or null when its meaning is uncertain. */
export function link(label, href, base) {
  if (typeof label !== 'string' || typeof href !== 'string' || typeof base !== 'string' && !(base instanceof URL)) return null
  if (/[\s\u007f]/.test(href)) return null
  const text = label.trim()
  const raw = href.trim()
  if (!text || !raw || control.test(raw) || control.test(text) || /[\[\]]/.test(text)) return null
  if (unsafeScheme.test(raw)) return null

  let target
  let page
  try {
    page = base instanceof URL ? base : new URL(base)
    if (!/^https?:$/.test(page.protocol) || page.username || page.password) return null
    target = new URL(raw, page)
  } catch {
    return null
  }
  if (!/^https?:$/.test(target.protocol) || target.username || target.password) return null
  let destination = target.href
  if (target.origin === page.origin && !target.pathname.startsWith('//')) {
    destination = target.href.slice(target.origin.length)
    if (!raw.startsWith('//') && !/^[a-z]+:/i.test(raw) && raw[0]!=='#' && raw.length<destination.length) destination=raw
  }
  if (control.test(destination)) return null
  return `[${escapeLabel(text)}](${escapeDestination(destination)})`
}
