import {table,shorter} from './compact.mjs'
import {hybrid} from '../binding/hybrid.mjs'
import {link} from './link.mjs'
import {list} from './list.mjs'

// Extraction text. Retain HTML wherever attributes or nested blocks carry scope.
export function clean(html,{url,links=true,lists=true,blocks=true,compact=false,headings=true}={},extra={}){
 let base=url
 const policy={
  table,shorter,
  ...extra,
  start(href){
   try{base=href?new URL(href,url):new URL(url)}catch{base=undefined}
  },
  list:lists?list:null,
  render(e,attrs,body){
   const tag=e.name,text=body.trim()
   if(!text)return null
   if(links&&tag==='a'&&/^ href="[^"]+"$/.test(attrs)&&!text.includes('<')){
    const href=attrs.slice(7,-1).replaceAll('&amp;','&')
    if(!href.startsWith('#')&&!href.includes('&quot;')&&!href.includes('&lt;')){
     if(extra.omit?.(text,href))return body
     const md=link(text,href,base)
     if(md)return (body.startsWith(' ')?' ':'')+md+(body.endsWith(' ')?' ':'')
    }
   }
   if(compact&&!attrs&&blocks&&/^(code|strong|em|b|i)$/.test(tag)&&text===body&&!/[<>\n`*_\\]/.test(text)){
    // Link serialization escapes emphasis markers. Keep the label literal.
    for(let parent=e.parent;parent;parent=parent.parent){
     if(parent.name==='a')return body
    }
    const marker=tag==='code'?'`':tag==='strong'||tag==='b'?'**':'*'
    return marker+text+marker
   }
   if(e.parent?.name==='article'||attrs||text.includes('\n'))return null
   if(headings&&/^h[1-6]$/.test(tag)&&!(compact?text.replaceAll('<br>',''):text).includes('<'))return '\n'+'#'.repeat(+tag[1])+' '+text.replace(/ *<br> */g,' ')+'\n'
   if(blocks&&(tag==='p'||tag==='div')&&!/<(?:div|section|article|ul|ol|table|h[1-6]|form|p|dl|pre|figure|aside|main)\b/.test(text)){
    if(tag==='div'&&e.children.filter(c=>c.type==='tag').length>1)return null
    if(/^(?:[-*+>] |#|~~~|\x60\x60\x60|\d+[.)] )/.test(text))return null
    return '\n'+text+'\n'
   }
   return null
  }
 }
 return hybrid(html,{},policy,compact)
}
