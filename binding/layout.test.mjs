import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clean} from '../index.js'

for(const mode of ['compact','compact-html'])test(mode+' removes generic layout wrappers while keeping document structure',()=>{
 const output=clean(`<div><main><header><section><article id="story" aria-labelledby="story-title"><h1 id="story-title">A useful title</h1><p>Body <code>const answer = 42</code>.</p><table><thead><tr><th scope="col">Metric</th><th scope="col">Value</th></tr></thead><tbody><tr><td>Count</td><td>12</td></tr></tbody></table><article><h2>Nested article</h2><p>Nested content.</p></article><form><label for="choice">Plan</label><select id="choice"><option value="basic">Basic plan</option><option value="pro" selected>Pro plan</option></select><input type="hidden" name="csrf" value="token-123"><input readonly value="Inventory 52"><input type="password" value="private-password"><button type="button">Copy</button><button type="button" aria-controls="story">Read story</button></form></article></section></header></main></div>`,{mode})

 for(const wrapper of ['<div','<main','<header','<section'])assert.doesNotMatch(output,new RegExp(wrapper),output)
 for(const text of ['A useful title','Body','const answer = 42','Nested article','Nested content.','Metric','Value','Count','12','Basic plan','Pro plan','Inventory 52'])assert.ok(output.includes(text),`missing ${text}: ${output}`)
 assert.match(output,/id=["']story-title["']/)
 assert.match(output,/id=["']story["']/)
 assert.match(output,/aria-labelledby=["']story-title["']/)
 assert.match(output,/aria-controls=["']story["']/)
 assert.doesNotMatch(output,/Copy|token-123|private-password/)
})

test('metadata aliases deduplicate only when their values agree',()=>{
 const html='<title>Manual</title><meta property="og:title" content="Manual"><meta name="twitter:title" content="Quick start"><meta name="description" content="A &amp; B"><meta property="og:description" content="A &amp; B"><link rel="canonical" href="https://example.org/">'
 const out=clean(html,{mode:'compact'})
 assert.equal(out.match(/Manual/g).length,1)
 assert.equal(out.match(/A &amp; B/g).length,1)
 assert.match(out,/twitter:title: Quick start/)
 assert.match(out,/canonical: https:\/\/example.org\//)
 assert.doesNotMatch(out,/<(?:title|meta|link)/)
 assert.match(clean(html,{mode:'compact-html'}),/<meta property="og:title"/)
})

test('wrappers inside code remain literal and record boundaries survive',()=>{
 for(const mode of ['compact','compact-html']){
  const out=clean('<section><div class="product-card">A $35</div><div class="product-card">B $12</div><pre>&lt;div&gt;  x</pre><fieldset></fieldset><select></select><textarea></textarea></section>',{mode})
  assert.match(out,/<div>A \$35<\/div>\s*<div>B \$12<\/div>/)
  assert.match(out,/<pre>&lt;div>  x<\/pre>/)
  assert.doesNotMatch(out,/<(?:select|textarea|fieldset)/)
 }
})
