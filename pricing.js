import {load} from './vendor/parser.js'
import {encode} from 'gpt-tokenizer/encoding/cl100k_base'

// Keep the source wording on both sides of an amount. Never infer a price
// from a nearby plan or generate a field that was not in the document.
export function priceWindows(full,budget){
  const $=load(full,null,false)
  $('pre,code,style,script,title,nav,footer').remove()
  const leaves=[]
  function walk(el){
    if(el.type==='text'){
      const text=el.data.replace(/\s+/g,' ').trim()
      if(text) leaves.push({text,el})
    }else for(const child of el.children||[])walk(child)
  }
  walk($.root()[0])
  const price=/[$€£¥₹]\s*\d|(?:USD|EUR|GBP)\s*\d|\d\s*(?:USD|EUR|GBP|€)/i
  const chunks=[],seen=new Set()
  for(let i=0;i<leaves.length;i++){
    const {el,text}=leaves[i]
    const pair=text+' '+(leaves[i+1]?.text||'')
    if(!price.test(text)&&!(/^(?:[$€£¥₹]|USD|EUR|GBP)$/i.test(text)&&price.test(pair)))continue
    const line=$(el).parents('tr').first()
    let markup
    if(line.length){
      const table=line.closest('table')
      const head=table.children('thead').first()
      markup='<table>'+(!line.closest('thead').length?head.toString():'')+line.toString()+'</table>'
    }else{
      let start=i,end=i+1
      const heading=j=>$(leaves[j].el).parents('h1,h2,h3,h4,dt').length>0
      while(start>0&&i-start<8){
        if(price.test(leaves[start-1].text))break
        start--
        if(heading(start))break
      }
      while(end<leaves.length&&end-i<=5&&!heading(end)&&!price.test(leaves[end].text))end++
      const before=leaves.slice(start,i).map(l=>l.text).join(' ').slice(-150)
      const after=leaves.slice(i+1,end).map(l=>l.text).join(' ').slice(0,95)
      markup=$('<p>').text([before,text,after].filter(Boolean).join(' ')).toString()
    }
    if(seen.has(markup))continue
    seen.add(markup)
    if(encode([...chunks,markup].join('\n')).length<=budget)chunks.push(markup)
    if(chunks.length&&encode(chunks.join('\n')).length>budget-12)break
  }
  return chunks.join('\n')
}
