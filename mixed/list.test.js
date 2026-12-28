import {test} from 'node:test'
import assert from 'node:assert/strict'
import {load} from '../vendor/parser.js'
import {list} from './list.mjs'

const raw=(html,selector='body>*')=>load(html)(selector).get(0)

test('renders a plain unordered list',()=>{
  assert.equal(list(raw('<ul>\n <li>a</li>\n <!-- c -->\n <li><em>b</em></li>\n</ul>'),['a',' *b* ']),'- a\n- *b*')
})

test('numbers a plain ordered list from 1',()=>{
  assert.equal(list(raw('<ol><li>a</li><li>b</li></ol>'),['a','b']),'1. a\n2. b')
})

test('allows prose that only resembles block syntax',()=>{
  const items=['2026 was busy','-5 degrees','**bold** start','#hashtag','[link](/x)']
  const html=`<ul>${'<li>x</li>'.repeat(items.length)}</ul>`
  assert.equal(list(raw(html),items),items.map(x=>'- '+x).join('\n'))
})

for(const [name,html] of Object.entries({
  'nested list':'<ul><li>a<ul><li>b</li></ul></li></ul>',
  'wrapped nested list':'<ul><li><span><ol><li>b</li></ol></span></li></ul>',
  'start attribute':'<ol start="3"><li>a</li></ol>',
  'reversed attribute':'<ol reversed><li>a</li></ol>',
  'item attribute':'<ol><li value="7">a</li></ol>',
  'block content':'<ul><li><p>a</p></li></ul>',
  'table':'<ul><li><table><tr><td>a</td></tr></table></li></ul>',
  'form control':'<ul><li><input type="checkbox">a</li></ul>',
  'non-li child':'<ul><li>a</li><div>b</div></ul>',
  'stray text':'<ul>title<li>a</li></ul>',
  'non-list element':'<div><li>a</li></div>',
})) test(`falls back on ${name}`,()=>{
  assert.equal(list(raw(html),['a']),null)
})

test('falls back when the list sits inside another list item',()=>{
  assert.equal(list(raw('<ul><li><div><ul><li>a</li></ul></div></li></ul>','div>ul'),['a']),null)
})

test('falls back on unusable items',()=>{
  const e=raw('<ul><li>a</li></ul>')
  for(const item of ['',' ','a\nb','- a','+ a','* a','1. a','2) a','# a','> a','---','***','```js','~~~','| a |','=']){
    assert.equal(list(e,[item]),null,JSON.stringify(item))
  }
  assert.equal(list(e,[]),null)
  assert.equal(list(e,['a','b']),null)
  assert.equal(list(raw('<ul></ul>'),[]),null)
})
