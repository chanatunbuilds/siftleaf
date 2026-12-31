import {encode} from 'gpt-tokenizer/encoding/cl100k_base'
import {load} from '../vendor/parser.js'
const count=s=>encode(s,{disallowedSpecial:new Set()}).length
const normalize=s=>s.replace(/\s+/g,' ').trim()

// Strip syntax only for scoring. Keep the unmodified output for the LLM.
export function measure(out,{facts=[],boilerplate=[],relationships=[]}){
 const labels=out.replace(/^\[sl\d+\]: \S+$/gm,'').replace(/\[([^\]\n]*)\]\[sl\d+\]/g,'$1').replace(/\[([^\]\n]*)\]\([^\s)]*\)/g,'$1')
 const strict=normalize(load(labels)('body').text())
 const marked=labels.replace(/(\*\*|\*|`)([^\n*`]+?)\1/g,'$2')
 const text=normalize(load(marked)('body').text())
 const rows=marked.replace(/<\/(?:tr|dd|p|li|article)>/gi,'\n')
  .replace(/<[^>]+>/g,' ').split('\n').map(normalize).filter(Boolean)
 const has=s=>text.includes(normalize(s))
 const hits=facts.filter(s=>strict.includes(normalize(s))||has(s))
 return {
  tokens:count(out),strict:facts.filter(s=>strict.includes(normalize(s))).length,
  facts:hits.length,labels:facts.length,
  repeats:hits.reduce((n,s)=>n+Math.max(0,text.split(normalize(s)).length-2),0),
  tagDelta:count(out)-count(out.replace(/<\/?[A-Za-z][^<>]*>/g,'')),
  noise:boilerplate.filter(has).length,noiseLabels:boilerplate.length,
  linked:relationships.filter(({key,value})=>rows.some(row=>row.includes(key)&&row.slice(row.indexOf(key)+key.length).includes(value))).length,
  links:relationships.length,
 }
}
export function summarize(rows){
 const sum=Object.fromEntries(Object.keys(rows[0]).map(k=>[k,rows.reduce((n,r)=>n+r[k],0)]))
 return {...sum,factsPer1000:Math.floor(1e5*sum.facts/sum.tokens)/100}
}
