import {load} from '../vendor/parser.js'
import {hybrid} from '../binding/hybrid.mjs'
import {drop} from '../binding/filter.mjs'
import {link} from '../mixed/link.mjs'
import {table} from '../mixed/compact.mjs'

const space=s=>s.replace(/\s+/g,' ').trim()
const utility=/^(?:home|menu|log ?in|sign (?:in|up)|register|search|skip (?:to )?(?:main )?content|privacy(?: policy)?|terms(?: of use)?|subscribe|back to top|share|cookies?|socials)$/i
const chrome=/^(header|nav|footer|aside)$/
function insideRecord(e){
 for(let p=e.parent;p?.name;p=p.parent){
  if(/^(article|table|dl|figure|ol)$/.test(p.name)||/\b(product|record)\b/.test(p.attribs.class||''))return true
 }
 return false
}
const block=/^(div|main|section|article|aside|nav|header|footer|p|figure|figcaption|address|form|blockquote|details|summary|fieldset|legend|output|h[1-6])$/
const literal=s=>s.replaceAll('<','&lt;')
const fenced=text=>{
 let width=3
 for(const m of text.matchAll(/`+/g))width=Math.max(width,m[0].length+1)
 const fence='`'.repeat(width)
 return fence+'\n'+text+'\n'+fence
}

// Keep the classifier's filtered tree as the source of truth for HTML fallbacks.
export function documentModel(html,url){
 const $=load(hybrid(html,{},undefined,true,true),null,false)
 const metadata=new Map(),destinations=new Set()
 let base=url
 try{base=new URL($('base').first().attr('href')||url,url).href}catch{}
 function add(name,value){
  if(!name||!value?.trim())return
  const key=space(name).toLowerCase().replace(/^(og|twitter):(?=title$|description$|image$)/,'').replace(/^(canonical|og:url)$/,'source')
  if(!metadata.has(key))metadata.set(key,new Set())
  metadata.get(key).add(space(value))
 }
 $('title,link,meta,base').each((_,e)=>{
  const a=e.attribs
  if(a.itemprop||a.id)return
  const name=a.name||a.property
  if(e.name==='title')add('title',$(e).text())
  if(e.name==='link')add('source',a.href)
  if(e.name==='meta'&&!/^(google-site-verification|msvalidate\.01|yandex-verification|facebook-domain-verification|twitter:card|og:image:(width|height|type))$/i.test(name))add(name,a.content)
  $(e).remove()
 })
 if(!metadata.has('source')&&url)add('source',String(url))
 // Relative links need the actual resolution base even with a different canonical URL.
 if(base&&!metadata.get('source')?.has(String(base)))add('base',String(base))
 let page
 try{page=new URL(base)}catch{}
 const dir=page?.pathname.slice(0,page.pathname.lastIndexOf('/')+1)
 const links=new Map()
 const hasMain=$('main,article,h1').length>0
 // Resolve local section titles into headings. Keep cross-record references intact.
 if(hasMain)$('a[href^="#"],button[aria-controls]').each((_,e)=>{
  if(/^(skip (?:to )?(?:main )?content|socials|menu)$/i.test(space($(e).text())))$(e).remove()
 })
 $('textarea:empty').each((_,e)=>{
  const id=e.attribs.id
  if(!id||e.attribs.itemprop)return
  const labels=$('label').filter((_,l)=>l.attribs.for===id)
  if(labels.length&&labels.toArray().every(l=>/^(?:input|output|source|result|html|text|clean|paste|code|\s)+$/i.test($(l).text()))){
   labels.remove()
   $(e).remove()
  }
 })
 const refs=new Set()
 $('[href],[aria-controls],[aria-labelledby],[aria-describedby],[for],[itemref],[headers]').each((_,e)=>{
  const a=e.attribs
  if(a.href?.includes('#'))refs.add(a.href.split('#').pop())
  for(const key of ['aria-controls','aria-labelledby','aria-describedby','for','itemref','headers']){
   if(!a[key])continue
   if(key==='aria-labelledby'&&$(e).find('h1,h2,h3,h4,h5,h6').toArray().some(h=>h.attribs.id===a[key])){
    delete a[key]
    continue
   }
   for(const id of a[key].split(/\s+/))refs.add(id)
  }
 })
 function nodes(children,inChrome=false){
  const result=[]
  for(const child of children){
   const next=node(child,inChrome)
   if(!next)continue
   if(next.kind==='text'&&next.text===' '&&['block','record','heading','pairs','list','anchor'].includes(result.at(-1)?.kind))continue
   result.push(next)
  }
  return result
 }
 function node(e,inChrome){
  if(e.type==='text')return {kind:'text',text:literal(e.data.replace(/\s+/g,' '))}
  const tag=e.name,a=e.attribs
  if(!tag)return null
  const raw=()=>({kind:'html',text:$.html(e)})
  const scoped=a.itemprop||a.itemscope!==undefined||a.itemref||a['aria-describedby']||a['aria-controls']||a.headers
  if(scoped||a['aria-labelledby'])return raw()
  if(a.id&&refs.has(a.id)){
   if(/^(main|section|div|header|footer|aside)$/.test(tag))return {kind:'anchor',id:a.id,children:nodes(e.children,inChrome||chrome.test(tag))}
   return raw()
  }
  if(tag==='article'&&$(e).find('article').length)return raw()
  if(tag==='table'){
   // Only flatten unlabelled layout grids when explicit spans cannot cross cells.
   if(!$(e).find('th,caption,[rowspan],[colspan],[headers],[id],[itemprop]').length&&
      ($(e).find('table,h1,h2,h3,ul,ol,article').length||$(e).find('tr').length===1)){
    const rows=$(e).children('tbody,thead,tfoot').children('tr').toArray()
    if(rows.length)return {kind:'grid',rows:rows.map(row=>$(row).children('td').toArray().map(c=>nodes(c.children,inChrome)))}
   }
   const specs=$(e).children('tbody').children('tr').toArray()
   if(specs.length&&$(e).children().length===1&&!$(e).find('[rowspan],[colspan],[id],[headers],table,[itemprop]').length&&specs.every(row=>{
    const cells=$(row).children()
    return cells.length===2&&cells[0].name==='th'&&cells[0].attribs.scope!=='col'&&cells[1].name==='td'
   }))return {kind:'pairs',pairs:specs.map(row=>{
    const cells=$(row).children()
    return {key:nodes(cells[0].children),value:nodes(cells[1].children)}
   })}
   const rows=$(e).find('tbody th[scope="row"]')
   if(rows.length&&rows.toArray().every(cell=>Object.keys(cell.attribs).length===1&&cell.parent.children.find(c=>c.name)===cell)){
    const copy=$(e).clone()
    copy.find('tbody th[scope="row"]').each((_,cell)=>{cell.name='td';delete cell.attribs.scope})
    const md=table(copy.html())
    if(md)return {kind:'block',text:md}
   }
   return {kind:'block',text:table($(e).html())||$.html(e)}
  }
  if(tag==='pre')return {kind:'literal',text:fenced($(e).text())}
  if(tag==='br'||tag==='hr')return {kind:'break'}
  if(tag==='img')return a.alt?{kind:'text',text:literal(a.alt)}:null
  if(tag==='output'&&/^loading(?: [a-z]+)?(?:\.{3}|…)?$/i.test(space($(e).text())))return null
  if(tag==='a'||tag==='button'){
   const label=space($(e).text()||$(e).find('img[alt]').attr('alt')||'')
   if(!label)return a.href?raw():null
   if(drop(e)||hasMain&&utility.test(label)&&(inChrome||tag==='button'||a.href?.startsWith('#')))return null
   if(tag==='a'&&a.href){
    let target
    try{target=new URL(a.href,base)}catch{}
    // A repeated action in two records can still describe two different facts.
    if(inChrome&&!/[0-9$€£¥%]/.test(label)&&!insideRecord(e)){
     const signature=label+'\n'+(target?.href??a.href)
     if(destinations.has(signature))return null
     destinations.add(signature)
    }
    if(a.href.startsWith('#'))return inChrome&&/^#[\w-]+$/.test(a.href)?{kind:'text',text:' ['+label+']('+a.href+') '}:raw()
    let href=a.href
    if(page&&target&&/^https?:$/.test(target.protocol)&&!target.username&&!target.password){
     const relative=target.href.slice(page.origin.length+dir.length)
     if(dir.length>1&&target.origin===page.origin&&target.pathname.startsWith(dir)&&
        /^[\w~-][^:]*$/.test(relative)&&relative.length<href.length&&new URL(relative,page).href===target.href)href=relative
    }
    const md=link(label,href,page)
    if(md&&target&&md.length-label.length>22){
     const dest=md.slice(md.indexOf('](')+2,-1)
     const part={kind:'text',text:md}
     if(!links.has(dest))links.set(dest,[])
     links.get(dest).push(part)
     return part
    }
    return md?{kind:'text',text:md}:raw()
   }
  }
  if(tag==='code'){
   const text=$(e).text()
   return /[`\n]/.test(text)?raw():{kind:'text',text:'`'+text+'`'}
  }
  if(tag==='dl'){
   if($(e).children().toArray().some(c=>c.name==='div'&&c.children.some(x=>x.type==='text'&&x.data.trim()||x.name&&!/^(dt|dd)$/.test(x.name))))return raw()
   if($(e).find('[id],[itemprop],[aria-labelledby]').length)return raw()
   const list=$(e).children().toArray().flatMap(c=>c.name==='div'?$(c).children().toArray():[c])
   if(list.length&&list.length%2===0&&list.every((c,i)=>c.name===(i%2?'dt':'dd'))&&$(e).children().toArray().every(c=>c.name==='div'&&$(c).children().length===2)){
    for(let i=0;i<list.length;i+=2)[list[i],list[i+1]]=[list[i+1],list[i]]
   }
   if(!list.length||list.length%2||list.some((c,i)=>c.name!==(i%2?'dd':'dt')||c.attribs.id||$(c).find('dl,table,ul,ol').length))return raw()
   const pairs=[]
   for(let i=0;i<list.length;i+=2)pairs.push({key:nodes(list[i].children),value:nodes(list[i+1].children)})
   return {kind:'pairs',pairs}
  }
  if(tag==='ul'||tag==='ol'){
   if(e.children.some(c=>c.name&&c.name!=='li'||c.type==='text'&&c.data.trim()))return raw()
   if($(e).find('li[id],li[value],table').length)return raw()
   return {kind:'list',start:tag==='ol'?Number(a.start||1):null,items:$(e).children('li').toArray().map(c=>nodes(c.children,inChrome))}
  }
  if(/^(input|select|textarea|time|sup|sub|abbr|data|del|s|label)$/.test(tag)){
   if(tag==='time'&&!a.datetime)return {kind:'text',text:space($(e).text())}
   return raw()
  }
  // A short, separated menu in page chrome is weak evidence of content.
  // Keep destinations, names with numbers, and structured or long entries.
  if(hasMain&&/^(nav|footer|header)$/.test(tag)&&!$(e).find('a,table,time,article,code,h1,address,img').length){
   const text=space($(e).text())
   const items=text.split(/\s+[·|•/]\s+/)
   if(items.length>1&&!/[0-9@©$€£]/.test(text)&&items.every(s=>s.length<=24))return null
  }
  const context=inChrome||chrome.test(tag)
  if(hasMain&&chrome.test(tag)&&!$(e).find('a,table,time,article,code').length&&
     space($(e).text()).split(/\s*[·|•]\s*/).every(t=>utility.test(t)))return null
  const children=nodes(e.children||[],context)
  if(/^h[1-6]$/.test(tag))return {kind:'heading',depth:+tag[1],children}
  if(tag==='article'||a.class==='product'||a.class==='record')return {kind:'record',children}
  if(tag==='button')return {kind:'control',children}
  if(/^(em|strong|i|b)$/.test(tag))return {kind:'emphasis',marker:/^(em|i)$/.test(tag)?'*':'**',children}
  return {kind:block.test(tag)?'block':'inline',children}
 }
 const blocks=nodes($.root()[0].children)
 // Only rewrite renderer-created links, never code samples or fallback HTML.
 const definitions=[]
 if(links.size&&Array.from(links.values()).some(uses=>uses.length>1)&&!/\[sl\d+\]/i.test($.root().text())){
  for(const [dest,uses] of links){
   if(uses.length<2)continue
   const ref='[sl'+(definitions.length+1)+']'
   const definition=ref+': '+dest
   if((dest.length+2-ref.length)*uses.length<=definition.length+4)continue
   for(const part of uses)part.text=part.text.slice(0,-dest.length-2)+ref
   definitions.push(definition)
  }
 }
 return {metadata,blocks,definitions}
}

function render(parts){
 return parts.map(part=>{
  if(part.kind==='break')return '\n'
  if(part.kind==='pairs')return '\n'+part.pairs.map(({key,value})=>{
   const label=space(render(key))
   return label+(/[?:？：]$/.test(label)?' ':': ')+render(value).trim()
  }).join('\n')+'\n'
  if(part.kind==='grid')return '\n'+part.rows.map(row=>row.map(cell=>render(cell).trim()).join(' | ')).join('\n')+'\n'
  if(part.kind==='list'&&!part.items.length)return ''
  if(part.kind==='list')return '\n'+part.items.map((item,i)=>{
   const text=render(item).trim()
   const prefix=part.start===null?'- ':part.start+i+'. '
   return text?prefix+text.replaceAll('\n','\n'+' '.repeat(prefix.length)):''
  }).filter(Boolean).join('\n')+'\n'
  const text=part.text??render(part.children)
  if(part.kind==='emphasis'&&text.trim()===text&&!/[\n*<>]/.test(text)&&text)return part.marker+text+part.marker
  if(part.kind==='control')return ' '+text.trim()+' '
  if(part.kind==='literal')return '\n'+text+'\n'
  if(part.kind==='anchor')return '\n<a id="'+part.id.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')+'"></a>\n'+text.trim()+'\n'
  if(part.kind==='heading')return '\n'+'#'.repeat(part.depth)+' '+space(text)+'\n'
  if(part.kind==='record')return '\n\n'+text.trim()+'\n\n'
  if(part.kind==='block')return text.trim()?'\n'+text.trim()+'\n':''
  return text
 }).join('')
}
export function semantic(html,{url}={}){
 const {metadata,blocks,definitions}=documentModel(html,url)
 const lines=Array.from(metadata,([k,values])=>{
  const key=/^[\w.-]+$/.test(k)?k:JSON.stringify(k)
  return key+': '+JSON.stringify(values.size===1?[...values][0]:[...values])
 })
 // Only collapse whitespace between top-level blocks, never inside code samples.
 const content=render(blocks).trim()
 return (lines.length?'---\n'+lines.join('\n')+'\n---\n\n':'')+content+(definitions.length?'\n\n'+definitions.join('\n'):'')
}
