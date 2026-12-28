import test from 'node:test'
import assert from 'node:assert/strict'
import { clean } from './index.js'
import { select } from './select.js'
import examples from './docs/examples.json' with { type: 'json' }

for (const [i, example] of examples.entries()) {
  test('documented example '+i, () => {
    const { fn, html, options, output } = example
    assert.equal(({ clean, select })[fn](html, options), output)
  })
}
