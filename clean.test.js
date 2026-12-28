import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clean} from './rules.js'
test('removes noise and leaves meaningful query parameters',()=>{
  assert.equal(clean('<!--x--><style>x</style><script>x</script><svg>x</svg><p hidden>x</p><b style="display: none">x</b><a class="red" onclick="x" href="/?utm_source=x&amp;q=a">go</a>'),'<a href="/?q=a">go</a>')
})
test('keeps structural facts and referenced footnote targets',()=>{
  const html='<h1>費用</h1><table><tr><td colspan="2">$12</td></tr></table><a href="#note">1</a><ol><li id="note">tax</li></ol><pre>  a\n b</pre>'
  assert.equal(load(clean(html),null,false).html(),html.replace('<tr>','<tbody><tr>').replace('</tr>','</tr></tbody>'))
})
test('keeps metadata inert',()=>{
  const out=clean('<meta property="og:title" content="T"><link rel="canonical" href="/x"><script type="application/ld+json">{"price": 5}</script>')
  assert.match(out,/og:title/)
  assert.match(out,/canonical/)
  assert.match(out,/<pre class="json-ld">{"price":5}<\/pre>/)
})
test('compacts directories without stripping inline spacing or priced navigation',()=>{
  const links='<a href="/">Home</a>'.repeat(12)
  assert.equal(clean('<h1> Title </h1> <aside>'+links+'</aside><p>A <b>B</b> C</p>'),'<h1>Title</h1><p>A <b>B</b> C</p>')
  assert.match(clean('<main>Plans</main><footer>'+links+'$29</footer>'),/\$29/)
})
import {load} from './vendor/parser.js'
import {select} from './select.js'
import {encode} from 'gpt-tokenizer/encoding/cl100k_base'
test('long repeated links resolve once and preserve labels',()=>{
 const url='https://example.org/'+ 'long'.repeat(20)
 const $=load(clean(['one','two','three'].map(x=>'<a href="'+url+'">'+x+'</a>').join(' ')))
 assert.equal($('a[href="#url1"]').length,3)
 assert.equal($('#url1').attr('href'),url)
})
test('large tables keep row context in a bounded excerpt',()=>{
 const rows=Array.from({length:60},(_,i)=>'<tr><td>Plan '+i+'</td><td>$'+i+'</td></tr>').join('')
 const text=select('<h2>Rates</h2><table><tr><th>Plan</th><th>Price</th></tr>'+rows+'</table>',{budget:100,query:'59'})
 assert.ok(encode(text).length<=100)
 for(const s of ['Rates','Price','$59']) assert.ok(text.includes(s))
})
test('preserves nested table boundaries, spans and data',()=>{
 const table='<table><thead><tr><th colspan="2">Cost</th></tr></thead><tbody><tr><td rowspan="2">A</td><td><table><tr><td>1</td></tr></table></td></tr><tr><td>2</td></tr></tbody></table>'
 assert.equal(load(clean(table),null,false).html(),load(table,null,false).html())
})
test('selection is opt-in and rejects invalid budgets',()=>{
 assert.throws(()=>select('test',{budget:0}),RangeError)
 assert.equal(select('<p>Short</p>'),'Short')
 assert.equal(select('<p>Short</p>',{mode:'html'}),'<p>Short</p>')
 assert.equal(select('<pre>'+'word '.repeat(500)+'</pre>',{budget:12}),'')
})
test('pricing windows group a split amount with the plan and billing terms',()=>{
 const html='<p>'+'extra '.repeat(250)+'</p><h3>Solo</h3><div>$<span>15</span> per month</div><h3>Team</h3><p>$40 billed yearly</p>'
 const result=select(html,{pricing:true,budget:85})
 assert.match(result,/Solo.*\$\s*15.*per month/)
 assert.match(result,/Team.*\$40.*billed yearly/)
 assert.ok(encode(result).length<=85)
})
test('price row carries the source headers',()=>{
 const html='<p>'+'extra '.repeat(250)+'</p><table><thead><tr><th>Level</th><th>Fee</th></tr></thead><tbody><tr><td>Plus</td><td>$4</td></tr></tbody></table>'
 const result=select(html,{pricing:true,budget:100})
 assert.match(result,/Level.*Fee.*Plus.*\$4/s)
})
