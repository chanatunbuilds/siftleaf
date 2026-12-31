import {priceWindows} from './pricing.js'
import {load} from './vendor/parser.js'
import {encode} from 'gpt-tokenizer/encoding/cl100k_base'
import {clean} from './index.js'
const count=s=>encode(s).length
export function select(html,{mode='hybrid',url,budget=1024,query='',pricing=false}={}){
  if(!Number.isSafeInteger(budget)||budget<1) throw RangeError('Expected a positive token budget')
  const full=clean(html,mode==="rules"?{mode,links:false}:{mode,url})
  if(count(full)<=budget) return full
  // Rank HTML blocks before converting an excerpt, so adjacent Markdown
  // paragraphs and headings do not collapse into one oversized text node.
  if(mode==='hybrid'||mode==='compact'||mode==='semantic'){
    const excerpt=select(html,{mode:mode==='compact'?'compact-html':'html',budget,query,pricing})
    const converted=clean(excerpt,{mode,url})
    return count(converted)<=budget?converted:excerpt
  }
  if(pricing){
    const windows=priceWindows(full,budget)
    if(windows)return windows
  }
  const $=load(full,null,false)
  const terms=[...new Set(query.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[])]
  const blocks=[]
  let heading=''
  function add(markup,text){
    text=text.toLowerCase()
    const matches=terms.filter(t=>text.includes(t)).length
    const price=/[$€£¥]\s*\d|\d\s*(usd|eur|gbp)/i.test(text)
    const score=matches*10+(price && /pric|plan|cost|usd/i.test(query)?8:0)+(/<tr\b/.test(markup)?1:0)
    blocks.push({markup,score,i:blocks.length})
  }
  function visit(el){
    const n=$(el)
    if(el.type==='text'){
      if(el.data.trim()) add($.html(el),el.data)
      return
    }
    if(!el.name) return
    if(/^h[1-6]$/.test(el.name)) heading=$.html(el)
    const source=$.html(el)
    if(el.name==='table' && count(source)>budget){
      const rows=n.find('tr').filter((_,r)=>$(r).closest('table')[0]===el).toArray()
      const head=rows.filter(r=>$(r).parents('thead').length)
      if(!head.length && $(rows[0]).find('th').length) head.push(rows[0])
      const prefix=heading+'<table>'+n.children('caption').toString()+head.map(r=>$.html(r)).join('')
      for(const r of rows) if(!head.includes(r)) add(prefix+$.html(r)+'</table>',$(r).text())
      return
    }
    if(!['table','pre','code'].includes(el.name) && source.length>250 && count(source)>budget/3 && n.children().length){
      n.contents().each((_,child)=>visit(child))
    }else if(n.text().trim()){
      const title=heading && !source.includes(heading)?heading:''
      add(title+source,$(title||'<span>').text()+' '+n.text())
    }
  }
  $.root().contents().each((_,el)=>visit(el))
  const chosen=[]
  let left=budget
  for(const b of blocks.sort((a,b)=>b.score-a.score)){
    const cost=count(b.markup)+1
    if(cost<=left){chosen.push(b);left-=cost}
    if(left<4) break
  }
  const output=()=>chosen.map(b=>b.markup).join('\n')
  chosen.sort((a,b)=>a.i-b.i)
  while(count(output())>budget) chosen.pop()
  return output()
}
