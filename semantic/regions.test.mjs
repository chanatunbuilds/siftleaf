import {test} from 'node:test'
import assert from 'node:assert/strict'
import {semantic} from './clean.mjs'

const menu=['News','Company','About','Events'].map(s=>`<a href="/${s}">${s}</a>`).join('')
const body='<main><h1>Catalog</h1><p>Choose a plan</p></main>'
const run=html=>semantic(html,{url:'https://example.org/'})
test('dense generic menus retain factual outliers',()=>{
 const out=run('<nav>'+menu+'<a href="/pro">Pro $50</a><a href="https://social.example/me">Contact</a></nav>'+body)
 assert.doesNotMatch(out,/Company/)
 assert.match(out,/Pro \$50/)
 assert.match(out,/social.example/)
})
test('directory pages and menus with contextual text survive',()=>{
 assert.match(run('<nav>'+menu+'</nav>'),/Company/)
 assert.match(run('<nav>Departments'+menu+'</nav>'+body),/Company/)
})
