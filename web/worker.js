import {load} from '../vendor/parser.js'
import {clean} from '../index.js'
import {encode as tokenize} from 'gpt-tokenizer/encoding/cl100k_base'
const encode=text=>tokenize(text,{disallowedSpecial:new Set()})
onmessage=({data:{html,mode,url}})=>{
 try {
  const start=performance.now()
  const output=clean(html,{mode,url:url||undefined})
  const ms=performance.now()-start
  const $=load(html)
  $('script,style').remove()
  const baseline=$.html()
  postMessage({output,ms,baseline,baseCount:encode(baseline).length,input:encode(html).length,count:encode(output).length})
 } catch {postMessage({error:'Could not process this input.'})}
}
