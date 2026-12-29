import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clean} from '../index.js'

for(const mode of ['compact-html','compact']){
 test(mode+' removes browser settings and keeps descriptive metadata',()=>{
  const output=clean(`<meta name=viewport content=mobile><meta http-equiv=Content-Security-Policy content=private><meta property=og:title content=News><link rel=canonical href="https://example.org/"><script type="application/ld+json">{"name":"Leaf"}</script>`,{mode})
  assert.doesNotMatch(output,/mobile|private/)
  for(const term of ['og:title','News','canonical','Leaf'])assert.ok(output.includes(term))
 })
 test(mode+' simplifies controls without losing commands or referenced elements',()=>{
  const output=clean(`<div><div><button>Copy</button><button><code>npm install example</code> <span>Copy</span></button><button>Upgrade $15</button><output>Loading…</output><p></p></div></div><a href="#target">Go</a><button id="target">Clear</button>`,{mode})
  assert.doesNotMatch(output,/Copy|Loading|<p><\/p>/)
  for(const term of ['npm install example','Upgrade $15','id="target"','Clear'])assert.ok(output.includes(term),output)
 })
}
test('simple inline Markdown leaves version numbers intact inside links',()=>{
 const out=clean('<main><h1>API<br>reference</h1><p>Use <code>run()</code> <em>now</em>. <a href="/docs">v2.<strong>11</strong>.0</a></p></main>',{url:'https://example.org',mode:'compact'})
 for(const term of ['# API reference','`run()`','*now*','[v2.11.0](/docs)'])assert.ok(out.includes(term),out)
})

import fixtures from './fixtures.json' with {type:'json'}
for(const mode of ['compact','compact-html'])test(mode+' preserves relationship fixtures',()=>{
 for(const {html,required} of fixtures){
  const output=clean(html,{mode})
  for(const part of required)assert.ok(output.includes(part),output)
 }
})
