import {clean} from '../index.js'
import {encode} from 'gpt-tokenizer/encoding/cl100k_base'
onmessage=({data:{html,mode,url}})=>{
 try {
  const start=performance.now()
  const output=clean(html,{mode,url:url||undefined})
  const ms=performance.now()-start
  postMessage({output,ms,input:encode(html).length,count:encode(output).length})
 } catch {postMessage({error:'Could not process this input.'})}
}
