import {load} from './vendor/parser.js'

export function clean(html, {keep,lenient=false,classify} = {}) {
  const $ = load(html)
  $.root().contents().filter((_,el)=>el.type==="comment").remove()
  $('style,svg,template,iframe,canvas,[hidden],[aria-hidden="true"],input[type=hidden]').remove()
  $('[style]').each((_, el) => {
    if (/(?:^|;)\s*(display\s*:\s*none|visibility\s*:\s*(hidden|collapse)|content-visibility\s*:\s*hidden)\b/i.test(el.attribs.style)) $(el).remove()
  })
  $('script').each((_, el) => {
    const node = $(el)
    if (/^application\/ld\+json\b/i.test(el.attribs.type || '')) {
      let data = node.text()
      try { data = JSON.stringify(JSON.parse(data)) } catch {}
      node.replaceWith($('<pre class="json-ld">').text(data))
    } else node.remove()
  })
  if (lenient) {
    $('link:not([rel~="canonical"]),meta:not([content])').remove()
    classify?.($)
  } else {
    $('link:not([rel~="canonical"]),meta:not([content]),nav, [role=navigation],.cookie-banner,.social-share,.advertisement').each((_,el)=>{
      if (!$(el).find('table,time,code,[itemprop],.price,[role=doc-footnote]').length && !/[$€£¥]|\d/.test($(el).text())) $(el).remove()
    })
    // Remove link directories only when there is other page content.
    if ($('main,article,h1').length) {
      $('footer,header,aside,nav,[role=navigation],[role=contentinfo]').each((_,el)=>{
        const n=$(el)
        if (n.find('main,article,h1,table,code,time,[itemprop],.price,.footnotes,[role=doc-footnote],address').length) return
        const links=n.find('a'), text=n.text().replace(/\s/g,'')
        if (links.length>=10 && links.text().replace(/\s/g,'').length > text.length*.8 &&
            !/[$€£¥]|@|\d{4}[-/]\d|\d+%/.test(text)) n.remove()
      })
    }
  }
  $('meta').each((_,el)=>{
    const {name,property,content,itemprop}=el.attribs
    if (!content || (!property && !itemprop && (!name || /^(viewport|robots|theme-color|color-scheme|generator|referrer|google-site-verification|csrf-.*|.*experiment.*)$/i.test(name)))) $(el).remove()
  })
  $('a[href^="#"]').each((_,el)=>{
    const n=$(el)
    if (/^[#¶§🔗]$/u.test(n.text().trim()) && !n.find('img').length) n.remove()
  })
  if (keep) $('p,li,aside,footer,section,div').each((_,el)=>{
    if (!$(el).find('p,li,aside,section,div,table,pre').length && !keep($(el))) $(el).remove()
  })
  const refs = new Set($('a[href*="#"]').toArray().map(e=>e.attribs.href.split('#').pop()))
  $('*').contents().each((_, el)=>{
    if (el.type === 'comment') $(el).remove()
    if (el.type === 'text' && !$(el).parents('pre,code,textarea').length)
      el.data = el.data.replace(/[\t\n\r ]+/g,' ')
  })
  for (const el of $('*').toArray().reverse()) {
    const node = $(el), a = el.attribs, tag = el.name
    const allowed = {a:'href',link:'rel href',base:'href',meta:'name property content',time:'datetime',img:'alt',td:'rowspan colspan',th:'rowspan colspan scope',ol:'start',li:'value',data:'value',abbr:'title'}[tag]?.split(' ') || []
    const semantic = /^(?:price|plan|product|author|byline|date|content|footnotes?|fn-?\d+|json-ld|language-[\w-]+)$/i
    for (const key of Object.keys(a)) {
      if (key === 'class') a[key] = a[key].split(/\s+/).filter(x=>semantic.test(x)).join(' ')
      if (key === 'href') a[key] = a[key].replace(/([?&])(?:utm_\w+|gclid|fbclid)=[^&#]*(&?)/gi,(_,s,next)=>next?s:'')
      if (allowed.includes(key) || key==='itemprop' || (key==='class' && a[key]) || (key==='id' && (semantic.test(a[key]) || refs.has(a[key])))) continue
      delete a[key]
    }
    if (!Object.keys(a).length) {
      if (tag==='img') node.remove()
      else if (['html','head','body','span','font'].includes(tag) || (tag==='div' && !node.contents().toArray().some(c=>c.type==='text' && c.data.trim()) && !node.children('a,b,strong,i,em,time,code').length))
        node.replaceWith(node.contents())
    }
  }
  // Compact only whitespace between blocks. Preserve inline separators and code.
  const block=/^(div|p|main|section|header|footer|ul|ol|li|h[1-6]|article|aside|table|thead|tbody|tr|td|th|meta|link|title|pre|hr|br|dl|dt|dd)$/
  $.root().add($('*')).contents().each((_,el)=>{
    if (el.type!=='text' || $(el).parents('pre,code,textarea').length) return
    if (block.test(el.prev?.name) || (!el.prev && block.test(el.parent?.name))) el.data=el.data.trimStart()
    if (block.test(el.next?.name) || (!el.next && block.test(el.parent?.name))) el.data=el.data.trimEnd()
  })
  $('header,footer,div,section,button,aside,nav').each((_,el)=>{
    if (!el.children.length && !Object.keys(el.attribs).length) $(el).remove()
  })
  return $.html().replace(/^<!doctype html>/i,'').trim()
}
