import test from 'node:test'
import assert from 'node:assert/strict'
import {clean} from './clean.mjs'
import fixtures from '../binding/fixtures.json' with {type:'json'}
const url='https://example.org/docs/'
for(const [i,f] of fixtures.entries())test('preserves scoped HTML '+i,()=>{
 const out=clean(f.html,{url})
 for(const s of f.required)assert.ok(out.includes(s),out)
})
test('compact blocks, links and lists coexist with HTML',()=>{
 const out=clean('<h2>Docs</h2><p>See <a href="https://example.org/start">Getting started</a>.</p><ul><li>One</li><li>Two</li></ul><pre> a  b</pre>',{url})
 for(const s of ['## Docs','See [Getting started](/start).','- One\n- Two','<pre> a  b</pre>'])assert.ok(out.includes(s),out)
})
