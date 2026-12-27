import {encode} from 'gpt-tokenizer/encoding/cl100k_base'

export function shorter(candidate,html){
 return encode(candidate).length<encode(html).length?candidate:html
}

// Only parse the renderer's constrained output, never arbitrary source HTML.
export function table(body){
 const groups=body.trim().match(/^\s*(?:<thead>([\s\S]*?)<\/thead>\s*)?<tbody>([\s\S]*?)<\/tbody>$/)
 if(!groups)return null
 const rows=[]
 for(const [i,group] of groups.slice(1).entries()){
  if(group==null)continue
  const chunks=group.trim().split(/<\/tr>\s*/)
  if(chunks.pop()!==''||(!i&&chunks.length!==1))return null
  for(const chunk of chunks){
   if(!chunk.startsWith('<tr>'))return null
   const header=!rows.length
   const cells=chunk.slice(4).trim().split(header?/<\/th>\s*/:/<\/td>\s*/)
   if(cells.pop()!==''||cells.length<2||(!header&&cells.length!==rows[0].length))return null
   const values=[]
   for(const cell of cells){
    const open=header?/^<th(?: scope="col")?>/:/^<td>/
    if(!open.test(cell))return null
    const value=cell.replace(open,'').trim()
    if(!value||/[<>|\n\\`*_~\[\]]/.test(value))return null
    values.push(value)
   }
   rows.push(values)
  }
 }
 if(rows.length<2||new Set(rows[0]).size!==rows[0].length)return null
 rows.splice(1,0,rows[0].map(()=>'---'))
 return '\n\n'+rows.map(row=>'| '+row.join(' | ')+' |').join('\n')+'\n\n'
}
