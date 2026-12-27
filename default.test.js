import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {clean} from './index.js'
import {clean as rules} from './rules.js'
import {clean as mixed} from './mixed/clean.mjs'
import {hybrid} from './binding/hybrid.mjs'
import {select} from './select.js'
import fixtures from './binding/fixtures.json' with {type:'json'}

test('public default preserves all relationship fixtures',()=>{
 for(const {html,required} of fixtures){
  assert.equal(clean(html),mixed(html))
  assert.equal(clean(html,{mode:'html'}),hybrid(html))
  for(const part of required)assert.ok(clean(html).includes(part))
 }
})
test('CLI, library and budgeted excerpts use the requested implementation',()=>{
 const input=fixtures[0].html
 assert.notEqual(hybrid(input),rules(input))
 for(const mode of ['binding','rules']){
  const args=mode==='rules'?['--rules']:['--html']
  const expected=mode==='rules'?rules(input):hybrid(input)
  assert.equal(clean(input,{mode}),expected)
  assert.equal(select(input,{mode}),expected)
  assert.equal(execFileSync(process.execPath,['cli.js',...args],{input,encoding:'utf8'}),expected+'\n')
 }
 assert.equal(clean(input,{links:false}),rules(input,{links:false}))
 assert.throws(()=>clean(input,{mode:'unknown'}),RangeError)
})
test('default CLI and API use hybrid with page context',()=>{
 const input='<h1>Docs</h1><p><a href="https://example.org/start">Start</a></p>'
 const url='https://example.org/docs'
 const expected='# Docs\n\n[Start](/start)'
 assert.equal(clean(input,{url}),expected)
 assert.equal(select(input,{url}),expected)
 assert.equal(clean(input,{mode:'html'}),hybrid(input))
 assert.equal(execFileSync(process.execPath,['cli.js','--url',url],{input,encoding:'utf8'}),expected+'\n')
})
