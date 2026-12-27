export function features(e,t){
 let chrome=false,article=false,table=false
 for(let p=e;p;p=p.parent){
  if(/^(header|nav|footer|aside)$/.test(p.name))chrome=true
  if(/^(article|main)$/.test(p.name))article=true
  if(p.name==='table')table=true
 }
 return [1,chrome,article,table,e.name==='a',e.name==='button',/^h\d$/.test(e.name),/^(li|dt|dd)$/.test(e.name),/\d/.test(t),/[$€£¥%]/.test(t),t.length<24,t.length>90,/^(home|sign in|login|menu|share|back to top|skip to|next|previous)\b/i.test(t),/[.:!?]$/.test(t),e.name==='p',!!e.attribs.itemprop].map(Number)
}
