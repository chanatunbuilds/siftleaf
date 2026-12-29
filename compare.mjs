// Compare this checkout with a separately installed Siftleaf version.
// Input pages are local JSON records {url, html}. No page content is logged.
import fs from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {encode} from 'gpt-tokenizer/encoding/cl100k_base'
import {load} from './vendor/parser.js'
import {clean as after} from './index.js'

const [, , baseline, file='eval.json', previous] = process.argv
if (!baseline) throw Error('Usage: node compare.mjs path/to/baseline/index.js [pages.json] [--previous-compact]')
const {clean: before} = await import(pathToFileURL(resolve(baseline)))
const pages = JSON.parse(fs.readFileSync(file, 'utf8'))
const tokens = text => encode(text, {disallowedSpecial:new Set()}).length
const raw = pages.reduce((total,{html})=>{
  const $=load(html)
  $('script,style').remove()
  return total+tokens($.html())
},0)
const rows=[]
for (const mode of ['hybrid','html']) {
  const times=[[],[]], totals=[0,0]
  for(let pass=-1; pass<6; pass++) {
    for(const [i,{html,url}] of pages.entries()) {
      for(const j of (pass+i)%2 ? [0,1] : [1,0]) {
        const fn=j?after:before
        const start=performance.now()
        const output=fn(html,{mode:(j||previous==='--previous-compact')?(mode==='html'?'compact-html':'compact'):mode,url})
        if(pass<0) totals[j]+=tokens(output)
        else times[j].push(performance.now()-start)
      }
    }
  }
  for(const [j,a] of times.entries()){
    a.sort((x,y)=>x-y)
    const mid=a.length/2
    rows.push({mode,version:j?'compact':previous==='--previous-compact'?'previous compact':'baseline',pages:pages.length,raw,tokens:totals[j],
      medianMs:(a[mid-1]+a[mid])/2,p95Ms:a[Math.ceil(.95*a.length)-1]})
  }
}
console.table(rows)
