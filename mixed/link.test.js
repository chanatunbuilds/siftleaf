import test from 'node:test'
import assert from 'node:assert/strict'
import {link} from './link.mjs'

const base = 'https://example.test/docs/page.html?old=1#top'

test('shortens same-origin links while preserving resolved path, query and fragment', () => {
  assert.equal(link('Next page', '../next?x=1#part', base), '[Next page](/next?x=1#part)')
  assert.equal(link('Current', '#section', base), '[Current](/docs/page.html?old=1#section)')
})

test('keeps external destinations absolute', () => {
  assert.equal(link('Elsewhere', 'https://other.test/a(b)?q=x#y', base), '[Elsewhere](https://other.test/a(b)?q=x#y)')
})

test('escapes Markdown punctuation in labels and protects destination punctuation', () => {
  assert.equal(link('A [useful] label', '/a_(b)', base), null)
  assert.equal(link('A useful label', '/a_(b)', base), '[A useful label](/a\\_(b))')
  assert.equal(link('A \\ label', '/safe', base), '[A \\\\ label](/safe)')
})

test('returns null for unsafe, malformed or ambiguous values', () => {
  for (const href of ['javascript:alert(1)', 'data:text/html,x', 'mailto:a@example.test', '//user:pass@example.test/x', 'https://example.test/a b', 'http://[']) {
    assert.equal(link('label', href, base), null, href)
  }
  assert.equal(link('label', '/ok', 'not a URL'), null)
  assert.equal(link('', '/ok', base), null)
  assert.equal(link('label', '/ok\n', base), null)
})
