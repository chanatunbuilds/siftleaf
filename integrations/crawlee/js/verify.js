import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { after, test } from 'node:test'
import { createCleanerCrawler } from './clean.js'

const storage = mkdtempSync(join(tmpdir(), 'siftleaf-'))
process.env.CRAWLEE_STORAGE_DIR = storage
after(() => rmSync(storage, { recursive: true, force: true }))

const server = createServer((request, response) => {
  if (request.url === '/start') {
    response.writeHead(200, { 'content-type': 'text/html' })
    response.end('<title>Plans</title><h1>Plans</h1><table><tr><th>Plan</th><th>Price</th></tr><tr><td>Team</td><td>$29 / month</td></tr></table><script>tracking()</script><a href="/detail">Details</a>')
  } else if (request.url === '/detail') {
    response.writeHead(200, { 'content-type': 'text/html' })
    response.end('<h1>Details</h1><p>Includes 100 GB storage.</p>')
  } else if (request.url === '/data') {
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end('{"html":"<b>kept</b>"}')
  } else {
    response.writeHead(404).end()
  }
})

let origin
const listening = new Promise((resolve) => server.listen(0, '127.0.0.1', () => {
  origin = `http://127.0.0.1:${server.address().port}`
  resolve()
}))
after(() => server.close())

test('Crawlee runs handlers on offline fixtures and Siftleaf preserves relevant content', async () => {
  await listening
  const pages = []
  const crawler = createCleanerCrawler({
    maxRequestsPerCrawl: 1,
    onPage: async (page) => pages.push(page),
  })
  await crawler.run([`${origin}/start`])

  assert.equal(pages.length, 1)
  assert.match(pages[0].input, /Plans/)
  assert.match(pages[0].input, /\$29 \/ month/)
  assert.match(pages[0].input, /Team/)
  assert.doesNotMatch(pages[0].input, /tracking\(\)/)
})

test('non-HTML responses pass through unchanged', async () => {
  await listening
  const pages = []
  const crawler = createCleanerCrawler({ onPage: (page) => pages.push(page) })
  await crawler.run([`${origin}/data`])
  assert.equal(pages[0].input, '{"html":"<b>kept</b>"}')
})

test('integration rejects missing result callback', () => {
  assert.throws(() => createCleanerCrawler(), /onPage must be a function/)
})
