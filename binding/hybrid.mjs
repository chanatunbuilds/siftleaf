import {drop} from './filter.mjs'
import {load} from '../vendor/parser.js'
import fs from 'node:fs'
import {features} from '../reward/features.mjs'
const bytes=fs.readFileSync(new URL('../reward/model.bin',import.meta.url))
const weights=Array.from({length:16},(_,i)=>bytes.readInt8(i+4)*bytes.readFloatLE())
const allowed={a:['href'],base:['href'],link:['rel','href'],meta:['name','property','content'],time:['datetime'],img:['alt'],td:['rowspan','colspan'],th:['scope','rowspan','colspan'],ol:['start'],li:['value'],data:['value'],abbr:['title']}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
const semantic=/^(?:price|plan|product|author|byline|date|content|footnotes?|fn-?\d+|json-ld|language-[\w-]+)$/i
export function hybrid(html,stats={},policy,compact=false){
 const $=load(html)
 let baseHref
 const notices=[]
 const refs=new Set(),seen=new Set(),appendix=[]
 // Keep IDs only when needed to resolve an explicit relationship.
 function collect(nodes){
  for(const e of nodes){
   const a=e.attribs
   if(!a)continue
   if(e.name==='base')baseHref??=a.href
   if(policy?.dedupe&&e.children.length===1&&e.children[0].type==='text'&&/^(p|small|div)$/.test(e.name))notices.push(e)
   if(e.name==='a'&&a.href?.includes('#'))refs.add(a.href.split('#').pop())
   if(a.headers||a['aria-labelledby']||a['aria-describedby']||a.itemref||e.name==='label'&&a.for){
    for(const k of ['headers','aria-labelledby','aria-describedby','itemref','for']){
     if(a[k])for(const id of a[k].split(/\s+/))refs.add(id)
    }
   }
   if(e.children.length)collect(e.children)
  }
 }
 collect($.root()[0].children)
 policy?.start?.(baseHref)
 policy?.dedupe?.($,notices)
 function visit(e,pre=false,protectedParent=false,chromeParent=false){
  if(e.type==='text')return escape(pre?e.data:e.data.replace(/\s+/g,' '))
  const tag=e.name,a=e.attribs
  if(!a||!tag||/^(style|svg|template|iframe|canvas)$/.test(tag)||a.hidden!==undefined||a['aria-hidden']==='true'||/(?:^|;)\s*(display\s*:\s*none|visibility\s*:\s*hidden)/i.test(a.style||''))return ''
  if(compact&&(tag==='meta'||tag==='button'&&!protectedParent)&&!refs.has(a.id)&&!a.itemprop&&a.itemscope===undefined&&!a['aria-labelledby']&&drop(e))return ''
  if(tag==='script'){
   if(!/^application\/ld\+json\b/i.test(a.type||''))return ''
   let text=e.children[0]?.data||''
   try{text=JSON.stringify(JSON.parse(text))}catch{}
   return '<pre class="json-ld">'+escape(text)+'</pre>'
  }
  if(tag==='link'&&!/\bcanonical\b/i.test(a.rel||'')||tag==='meta'&&!a.content||tag==='input'&&!/^(number|range)$/i.test(a.type))return ''
  let attrs=''
  const add=(k,v)=>{if(v){
   const value=escape(v).replaceAll('"','&quot;')
   attrs+=policy?.attribute?policy.attribute(k,value):' '+k+'="'+value+'"'
  }}
  for(const key of allowed[tag]||[]){
   let v=a[key]
   if(key==='href'&&v)v=v.replace(/([?&])(?:utm_\w+|gclid|fbclid)=[^&#]*(&?)/gi,(_,s,next)=>next?s:'')
   add(key,v)
  }
  if(tag==='input'){add('type',a.type);add('value',a.value);add('min',a.min);add('max',a.max)}
  if(tag==='label')add('for',a.for)
  if(tag==='td'||tag==='th')add('headers',a.headers)
  if(a.itemscope!==undefined)attrs+=' itemscope'
  add('itemtype',a.itemtype)
  add('itemref',a.itemref)
  add('itemprop',a.itemprop)
  add('aria-labelledby',a['aria-labelledby'])
  add('aria-describedby',a['aria-describedby'])
  if(a.id&&(refs.has(a.id)||semantic.test(a.id)))add('id',a.id)
  if(a.class)add('class',a.class.split(/\s+/).filter(c=>semantic.test(c)).join(' '))
  if(/^(input|meta|base|link|img|br|hr|wbr|col|source|area|embed|param|track)$/.test(tag))return tag==='img'&&!attrs?'':'<'+tag+attrs+'>'
  const fixed=protectedParent||/^(table|pre|code|time|dt|dd|h[1-6])$/.test(tag)||a.itemscope!==undefined||!!a.itemprop||a.role==='doc-footnote'
  if(chromeParent&&policy?.drop&&!fixed&&!pre&&/^(li|p|button|small)$/.test(tag)&&!attrs&&
     !/<|>/.test(e.children[0]?.data||'')){
   const node=$(e),text=node.text().trim()
   if(text.length>=12&&!node.find('a,[aria-labelledby],[aria-describedby]').length&&policy.drop(node,text)){
    stats.dropped=(stats.dropped||0)+1
    return ''
   }
  }
  let body=''
  const literal=pre||/^(pre|code|textarea)$/.test(tag)
  const chromeScope=chromeParent||!!policy&&(tag==='nav'||tag==='footer'||a.role==='navigation')
  if(policy?.list&&!literal&&!fixed&&!attrs&&(tag==='ul'||tag==='ol')){
   const items=[]
   for(const child of e.children){
    const part=visit(child,false,fixed,chromeScope)
    body+=part
    if(child.name==='li'&&part.startsWith('<li>')&&part.endsWith('</li>'))items.push(part.slice(4,-5))
   }
   const block=policy.list(e,items)
   if(block){
    const candidate='\n'+block.trimEnd()+'\n'
    if(!policy.shorter||!Object.keys(e.attribs).length&&!e.children.some(c=>c.attribs&&Object.keys(c.attribs).length))return candidate
    return policy.shorter(candidate,'<'+tag+'>'+body+'</'+tag+'>')
   }
  }else if(policy?.join&&!literal&&e.children.some(c=>/^(p|li|td|th|tr|dt|dd|option)$/.test(c.name)))body=policy.join(tag,e.children,child=>visit(child,false,fixed,chromeScope))
  else for(const child of e.children)body+=visit(child,literal,fixed,chromeScope)
  if(!attrs&&/^(html|head|body|span|font)$/.test(tag))return body
  if(!compact){
  if(policy&&!literal&&!attrs&&tag==='div'&&/^\s*<(?:div|section|article|table|ul|ol|p|h[1-6])\b/.test(body)&&e.children.filter(c=>c.type==='tag'||c.type==='text'&&c.data.trim()).length===1)return body.trim()
  if(!attrs&&tag==='div'&&(!body.trim()||e.children.length===1&&/^\s*<(?:div|p|ul|ol|section|article|h[1-6]|table)\b/.test(body)))return body
  }else if(!fixed&&!pre&&!attrs){
   if(/^(p|div|section|aside|header|footer|form|button|textarea|output|nav)$/.test(tag)&&!body.trim())return ''
   if(tag==='div'&&/^\s*<(?:div|section|article|table|ul|ol|p|h[1-6]|dl|pre)\b/.test(body)&&
      e.children.filter(c=>c.type==='tag'||c.type==='text'&&c.data.trim()).length===1)return body
   if(policy&&/^(div|main|section|header|footer|form)$/.test(tag)&&
      !/<(?:article|form|input|select|textarea|table|dl)\b/.test(body)&&
      (body.includes('\n')||!body.includes('<')))return '\n'+body.trim()+'\n'
   if(tag==='button'&&e.children[0]?.name==='code'){
    const rest=e.children.slice(1).filter(c=>c.type!=='text'||c.data.trim())
    const label=rest[0]
    if(rest.length===1&&(label.type==='text'||label.name==='span'&&!label.attribs.id&&label.children.every(c=>c.type==='text'))&&
       /^copy$/i.test($(label).text().trim())&&/copy\s*$/i.test(body))return body.replace(/\s*copy\s*$/i,'')+' '
   }
   if(tag==='output'&&/^loading(?:\.{3}|…)?$/i.test(body.trim()))return ''
   if(tag==='div'&&e.children.every(c=>c.type==='text'?!c.data.trim():/^(div|p|section|article|h[1-6]|ul|ol|table|dl|pre)$/.test(c.name))&&
      !e.children.some(c=>c.name==='div'&&!policy))return body
  }
  if(!fixed&&/^(a|button|p|li|small|div)$/.test(tag)&&body.trim()&&
    (tag==='a'||tag==='button'||/<(?:b|i|em|strong)>/.test(body))){
   const text=body.replace(/<[^>]+>/g,'').trim()
   const x=features(e,text),z=x.reduce((s,x,i)=>s+x*weights[i],0)
   const key=tag+attrs+'>'+body
   const chrome=x[1]
   const duplicate=seen.has(key)
   seen.add(key)
   // Only exact repetitions in navigation can disappear. Preserve unique facts.
   if(z<0&&duplicate&&chrome&&/^(a|button)$/.test(tag)&&!a.id&&!body.includes('<')){
    stats[0]=(stats[0]||0)+1
    return ''
   }
   if(z<1.5&&/<(?:b|i|em|strong)>/.test(body)&&!/<(?:table|code|pre)\b/.test(body)){
    body=body.replace(/<(b|i|em|strong)>([^<>]*)<\/\1>/g,'$2')
    stats[1]=(stats[1]||0)+1
   }else stats[2]=(stats[2]||0)+1
  }
  if(policy?.render&&!pre&&!protectedParent&&/^(a|p|div|h[1-6]|code|strong|em|b|i)$/.test(tag)){
   const block=policy.render(e,attrs,body)
   if(block!=null)return block
  }
  const output='<'+tag+attrs+'>'+body+'</'+tag+'>'
  if(policy?.table&&tag==='table'&&!attrs&&!protectedParent&&!pre){
   const md=policy.table(body)
   if(md)return policy.shorter(md,output)
   // A single implicit row group adds no boundaries.
   if(/^<tbody>/.test(body.trim())&&body.trim().endsWith('</tbody>')&&body.split('<tbody').length===2)
    return '<table>'+body.trim().slice(7,-8)+'</table>'
  }
  if(policy?.shorter&&tag==='div'&&!attrs&&!pre&&!fixed&&e.parent?.name==='body'&&
     e.parent.children.filter(n=>n.type==='tag').length===1&&body.includes('\n'))return body
  if(tag==='nav'&&!fixed&&!attrs&&!$(e).parents('main,article,section,nav,li').length){
   appendix.push(output)
   return ''
  }
  return !(policy?.join&&tag==='tr')&&!pre&&/^(tr|h1|h2|section|main)$/.test(tag)?'\n'+output:output
 }
 return $.root()[0].children.map(e=>visit(e)).join('').trim()+(appendix.length?'\n'+appendix.join('\n'):'')
}
