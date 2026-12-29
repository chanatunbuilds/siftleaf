import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from 'cheerio'
import { drop } from './filter.mjs'

const nodes = (html, selector) => {
  const $ = load(html)
  return $(selector).toArray()
}

test('drops browser configuration metadata', () => {
  const [viewport, description] = nodes(
    '<meta name="viewport" content="width=device-width"><meta name="description" content="A factual description">',
    'meta',
  )
  assert.equal(drop(viewport), true)
  assert.equal(drop(description), false)
})

test('drops only clearly utility buttons', () => {
  const buttons = nodes(
    '<button>Copy</button><button>Clear filters</button><button>Install with npm install siftleaf</button><button>Buy for $35</button><button>Download the report</button>',
    'button',
  )
  assert.deepEqual(buttons.map(drop), [true, true, false, false, false])
})

test('preserves links, commands, and factual metadata', () => {
  const [link, command, author] = nodes(
    '<a href="https://example.com/install">Install</a><button>Run npm install siftleaf</button><meta name="author" content="R. Okafor">',
    'a, button, meta',
  )
  assert.equal(drop(link), false)
  assert.equal(drop(command), false)
  assert.equal(drop(author), false)
})

test('keeps containers regardless of toolbar classes', () => {
  const [toolbar, facts] = nodes(
    '<div class="browser-toolbar">Page controls</div><section class="product-details">Price and specifications</section>',
    'div, section',
  )
  assert.equal(drop(toolbar), false)
  assert.equal(drop(facts), false)
})
