import {hybrid as htmlCleaner} from './binding/hybrid.mjs'
import {clean as rules} from './rules.js'
import {clean as mixed} from './mixed/clean.mjs'

export const defaultMode='hybrid'
export function clean(html,{mode,url,...options}={}){
  mode ??= ['links','tables','keep','lenient','classify'].some(k=>k in options)?'rules':defaultMode
  if(mode==='rules')return rules(html,options)
  if(mode==='binding'||mode==='html')return htmlCleaner(html)
  if(mode==='hybrid')return mixed(html,{url,...options})
  throw new RangeError('Expected mode hybrid, html, binding or rules')
}
