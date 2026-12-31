import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import { createWebFetchTool } from '@ai-sdk/tool-web-fetch'
import { siftleafFetch } from './siftleaf-fetch.js'

const serve = (body, type, status = 200) => async () =>
  new Response(body, { status, headers: { 'content-type': type } })

function run(base, { options, tool } = {}, input = { url: 'https://example.org/docs/' }) {
  return createWebFetchTool({ ...tool, fetch: siftleafFetch(base, options) }).execute(input, {
    toolCallId: '1',
    messages: [],
    context: {},
  })
}

test('HTML reaches the tool already cleaned', async () => {
  const out = await run(serve('<h1>Docs</h1><a href="https://example.org/a">A</a><script>x()</script>', 'text/html'))
  assert.equal(out.type, 'document')
  assert.equal(out.contentType, 'text/markdown')
  assert.equal(out.content, '# Docs\n[A](/a)')
})

test('charset from the header and from a meta tag', async () => {
  const latin1 = (text) => Buffer.from(text, 'latin1')
  for (const [body, type] of [
    [latin1('<p>Café</p>'), 'text/html; charset=iso-8859-1'],
    [latin1('<meta charset="iso-8859-1"><p>Café</p>'), 'text/html'],
  ]) {
    assert.match((await run(serve(body, type))).content, /Café/)
  }
})

test('other content types and HTTP errors are untouched', async () => {
  assert.equal((await run(serve('{"a":"<b>"}', 'application/json'))).content, '{"a":"<b>"}')
  const missing = await run(serve('<h1>gone</h1>', 'text/html', 404))
  assert.equal(missing.errorCode, 'http_error')
})

test("the tool's size limit still applies to oversized pages", async () => {
  const big = '<p>' + 'word '.repeat(1000) + '</p>'
  const out = await run(serve(big, 'text/html'), { options: { maxBytes: 100 }, tool: { maxBytes: 100 } })
  assert.equal(out.errorCode, 'too_large')
  // Above the wrapper's limit but within the tool's, the tool converts it itself.
  const passed = await run(serve(big, 'text/html'), { options: { maxBytes: 100 } })
  assert.equal(passed.contentType, 'text/html')
  assert.match(passed.content, /word word/)
})

test('redirects are still checked by the tool', async () => {
  const out = await run(async () => new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/' } }))
  assert.equal(out.errorCode, 'url_not_allowed')
})

test('pagination reads cleaned content with one download', async () => {
  let calls = 0
  const tool = createWebFetchTool({
    maxLength: 10,
    fetch: siftleafFetch(async (...args) => (calls++, serve('<p>abcdefghijklmnopqrstuvwxyz</p>', 'text/html')(...args))),
  })
  const call = (offset) =>
    tool.execute({ url: 'https://example.org/', offset }, { toolCallId: '1', messages: [], context: {} })
  const first = await call(0)
  const second = await call(first.nextOffset)
  assert.equal(first.content + second.content, 'abcdefghijklmnopqrst')
  assert.equal(calls, 1)
})

test('example runs a tool loop', () => {
  const out = execFileSync(process.execPath, [new URL('example.js', import.meta.url).pathname], { encoding: 'utf8' })
  assert.match(out, /\| Team \| \$29 \|/)
  assert.doesNotMatch(out, /track/)
})
