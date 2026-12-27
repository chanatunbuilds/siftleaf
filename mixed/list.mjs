const inline=new Set('a abbr b bdi bdo cite code data del dfn em i img ins kbd mark q s samp small span strong sub sup time u var wbr'.split(' '))
const blockStart=/^(?:[-+*](?:\s|$)|\d{1,9}[.)](?:\s|$)|#{1,6}(?:\s|$)|[>|]|```|~~~|=+$|([-*_])(?:\s*\1){2,}$)/

const plain=node=>Object.keys(node.attribs).every(k=>k==='class'||k==='style'||k.startsWith('data-'))
const blank=node=>node.type==='comment'||node.type==='text'&&!node.data.trim()
const inlineOnly=node=>(node.children??[]).every(child=>
  child.type==='text'||child.type==='comment'||inline.has(child.name)&&inlineOnly(child))

function insideList(node){
  for(let p=node.parent;p;p=p.parent)if(p.name==='li')return true
  return false
}

export function list(e,items){
  if(e.name!=='ul'&&e.name!=='ol'||!plain(e)||insideList(e))return null
  const children=e.children.filter(child=>!blank(child))
  if(!children.length||children.length!==items.length)return null
  if(!children.every(li=>li.name==='li'&&plain(li)&&inlineOnly(li)))return null
  const lines=items.map(item=>item.trim())
  if(lines.some(line=>!line||line.includes('\n')||blockStart.test(line)))return null
  return lines.map((line,i)=>`${e.name==='ol'?`${i+1}.`:'-'} ${line}`).join('\n')
}
