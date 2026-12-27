import test from 'node:test'
import assert from 'node:assert/strict'
import {clean} from '../index.js'
import {shorter} from './compact.mjs'
import {encode} from 'gpt-tokenizer/encoding/cl100k_base'

const head='<tr><th scope="col">Region</th><th scope="col">Sales</th></tr>'
const row='<tr><td>North</td><td>$412</td></tr>'
const table='<table>'+head+row+row.replace('North','South').replace('412','735')+'</table>'
test('flat header grid becomes an aligned 22-token Markdown table',()=>{
 const text=clean(table)
 assert.equal(text,'| Region | Sales |\n| --- | --- |\n| North | $412 |\n| South | $735 |')
 assert.equal(encode(text).length,22)
 assert.equal(clean('<table><thead>'+head+'</thead><tbody>'+row+'</tbody></table>').split('\n')[2],'| North | $412 |')
 assert.match(clean(table,{mode:'html'}),/<th scope="col">/)
 assert.equal(shorter('longer text goes here','a'),'a')
})
test('preserves ambiguous, structured or irregular tables',()=>{
 for(const input of [table.replace('Sales','Region'),table.replace('col','row'),table.replace('North','N|W'),table.replace('North','<b>N</b>'),table.replace('<td>','<td rowspan="2">'),table.replace('<td>$412</td>',''),table.replace('North',table),table.replace('North','<a href="#x">A</a>'),table.replace('<table>','<table><caption>Data</caption>'),table.replace(row,'') .replace(head,'')]){
  assert.match(clean(input),/<table>/)
 }
})
test('drops decorative list attributes while preserving list semantics',()=>{
 assert.equal(clean('<div><ul class="items"><li data-id="9">One</li><li>Two</li></ul></div>'),'- One\n- Two')
 assert.match(clean('<ol start="7"><li>A</li></ol>'),/start="7"/)
 assert.match(clean('<ol><li value="7">A</li></ol>'),/value="7"/)
 assert.match(clean('<main><div>Group A</div><div>Group B</div></main>'),/Group A.*Group B/s)
})
