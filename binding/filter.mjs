const CONFIG_KEYS = /^(?:viewport|theme-color|color-scheme|robots|referrer|generator|apple-mobile-web-app(?:-[\w-]+)?|mobile-web-app-capable|msapplication-[\w-]+)$/i
const UTILITY_LABEL = /^(?:copy(?:\s+(?:code|link|url|text))?|clear(?:\s+(?:all|input|search|filters?))?|close|dismiss|expand|collapse|open menu|menu|search|share|print|back to top)$/i

export function drop(e) {
  const a = e.attribs
  if (e.name === 'meta') return !a.itemprop && !a.property &&
    (CONFIG_KEYS.test(a.name) || /^(?:content-security-policy|x-ua-compatible|content-type|cache-control|expires|pragma)$/i.test(a['http-equiv']))
  // A toolbar can contain prices or commands. Never drop it by class alone.
  return e.name === 'button' && !a.value && !a['aria-label'] &&
    e.children.every(n => n.type === 'text') &&
    UTILITY_LABEL.test(e.children.map(n => n.data).join('').trim())
}
