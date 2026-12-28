import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './worker.mjs'

const origin = 'https://chanatunbuilds.github.io'
const run = (body='https://example.org/', site=origin, success=true) =>
  worker.fetch(new Request('https://relay.example/fetch', {
    method:'POST', headers:{Origin:site, Cookie:'private'}, body
  }), {LIMIT:{limit:async()=>({success})}})

test('rejects unsafe URLs, disallowed origins and exhausted limits before fetching', async t=>{
  const mock=t.mock.method(globalThis,'fetch',()=>{throw Error()})
  for(const url of ['http://example.org','https://127.1','https://[::1]','https://localhost',
    'https://user@example.org','https://example.org:8443','https://metadata.google.internal','x'.repeat(4097)])
    assert.equal((await run(url)).status,400)
  assert.equal((await run(undefined,'https://other.org')).status,403)
  assert.equal((await run(undefined,origin,false)).status,429)
  assert.equal(mock.mock.callCount(),0)
})
test('checks redirects and emits inert HTML with final URL',async t=>{
  let location='/final'
  const mock=t.mock.method(globalThis,'fetch',(url,options)=>{
    assert.equal(options.redirect,'manual')
    assert.equal(new Headers(options.headers).get('cookie'),null)
    return url.endsWith('/final') ? new Response('<p>Hello</p>',{headers:{'Content-Type':'text/html'}})
      : new Response(null,{status:302,headers:{location}})
  })
  const result=await run()
  assert.equal(await result.text(),'<p>Hello</p>')
  assert.equal(result.headers.get('X-Source-URL'),'https://example.org/final')
  assert.equal(result.headers.get('Content-Type'),'application/octet-stream')
  location='https://10.0.0.1'
  assert.equal((await run()).status,502)
  assert.equal(mock.mock.callCount(),3)
})
test('rejects non-HTML and oversized streams',async t=>{
  t.mock.method(globalThis,'fetch',()=>new Response('plain'))
  assert.equal((await run()).status,415)
  globalThis.fetch=async()=>new Response('x'.repeat(2000001),{headers:{'Content-Type':'text/html'}})
  assert.equal((await run()).status,413)
})
