import { load } from './vendor/parser.js'
import { encode } from 'gpt-tokenizer/encoding/cl100k_base'
import { clean } from './index.js'
import pages from './eval.json' with { type: 'json' }

const tokens = text => encode(text).length
console.table(pages.map(({ url, html }) => {
  const $ = load(html)
  $('script, style').remove()
  return {
    url,
    baseline: tokens($.html()),
    rules: tokens(clean(html, { url, mode: 'rules' })),
    html: tokens(clean(html, { url, mode: 'html' })),
    compactHtml: tokens(clean(html, { url, mode: 'compact-html' })),
    compactHybrid: tokens(clean(html, { url, mode: 'compact' })),
    semantic: tokens(clean(html, { url, mode: 'semantic' })),
    hybrid: tokens(clean(html, { url }))
  }
}))
