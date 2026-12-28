import {load} from './vendor/parser.js'
import {clean as previous} from './previous.mjs'

// References are local to the full document. Keep literal URLs in excerpts.
export function clean(html,{links=true,tables=true,...options}={}){
  let output=previous(html,options)
  if(links){
    const $=load(output,null,false), groups=new Map()
    $('a[href]').each((_,a)=>{
      const url=a.attribs.href
      if(url.length<32 || url.startsWith('#')) return
      if(!groups.has(url)) groups.set(url,[])
      groups.get(url).push(a)
    })
    let serial=0
    const definitions=[]
    for(const [url,nodes] of groups){
      if(nodes.length<3 || (nodes.length-1)*url.length<100) continue
      let id
      do {id='url'+(++serial)} while(output.includes(id))
      for(const a of nodes) a.attribs.href='#'+id
      definitions.push($('<a>').attr({id,href:url}).text(id).toString())
    }
    if(definitions.length) output=$.html()+'<aside>'+definitions.join(' ')+'</aside>'
  }
  // HTML permits omitted cell and row end tags at these boundaries.
  return tables?output.replace(/<\/(?:td|th)>(?=<(?:td\b|th\b|\/tr>))/gi,'').replace(/<\/tr>(?=<(?:tr\b|\/(?:thead|tbody|tfoot|table)>))/gi,''):output
}
