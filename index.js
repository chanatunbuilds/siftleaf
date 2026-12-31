import {semantic} from './semantic/clean.mjs'
import {hybrid as htmlCleaner} from './binding/hybrid.mjs'
import {clean as rules} from './rules.js'
import {clean as mixed} from './mixed/clean.mjs'

export const defaultMode='hybrid'
export function clean(html,{mode,url,...options}={}){
  mode ??= ['links','tables','keep','lenient','classify'].some(k=>k in options)?'rules':defaultMode
  if(mode==='semantic')return semantic(html,{url})
  if(mode==='compact-html')return htmlCleaner(html,{},undefined,true)
  if(mode==='compact')return mixed(html,{url,...options,compact:true})
  if(mode==='rules')return rules(html,options)
  if(mode==='binding'||mode==='html')return htmlCleaner(html)
  if(mode==='hybrid')return mixed(html,{url,...options,compact:false})
  throw new RangeError('Expected mode semantic, hybrid, compact, compact-html, html, binding or rules')
}
