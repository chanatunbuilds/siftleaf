import test from 'node:test'
import assert from 'node:assert/strict'
import {clean} from '../index.js'

const run=html=>clean(html,{url:'https://shop.example/catalog',mode:'semantic'})

test('semantic navigation deduplicates equivalent same-site links and keeps meaningful links',()=>{
 const result=run(`<nav>
  <a href="https://shop.example/catalog">Catalog</a>
  <a href="/catalog">Catalog</a>
  <a href="/sale">Sale $19</a>
  <a href="/journal/2026-12-31">Journal updated 2026-12-31</a>
  <a href="https://social.example/shop">Social profile</a>
 </nav>
 <main>
  <article><h2>Starter</h2><a href="/details">Details</a></article>
  <article><h2>Pro</h2><a href="/details">Details</a></article>
  <p><a href="/one">Compare</a> <a href="/two">Compare</a></p>
 </main>`)

 assert.equal(result.match(/\[Catalog\]\(\/catalog\)/g)?.length,1)
 assert.match(result,/\[Sale \$19\]\(\/sale\)/)
 assert.match(result,/\[Journal updated 2026-12-31\]\(\/journal\/2026-12-31\)/)
 assert.match(result,/\[Social profile\]\(https:\/\/social\.example\/shop\)/)
 assert.equal(result.match(/\[Compare\]\(\/one\)/g)?.length,1)
 assert.equal(result.match(/\[Compare\]\(\/two\)/g)?.length,1)
 assert.equal(result.match(/\[Details\]\(\/details\)/g)?.length,2)
})

test('long destinations are shared without moving labels out of their records',()=>{
 const dest='https://external.example/policies/international-delivery-and-returns'
 const html=['Alpha','Beta','Gamma'].map(name=>`<article><h2>${name}</h2><a href="${dest}">Details</a></article>`).join('')
 const out=run(html)
 assert.equal(out.split(dest).length,2)
 assert.equal(out.match(/\[Details\]\[sl1\]/g).length,3)
 assert.ok(out.endsWith('[sl1]: '+dest))
 assert.ok(run('<pre>[sl1]</pre>'+html).includes('[Details]('+dest+')'))
})

test('short links resolve against the effective base, including query and fragment',()=>{
 const out=run('<base href="https://shop.example/docs/api/"><a href="/docs/api/start?q=1#top">Start</a>')
 assert.match(out,/base: "https:\/\/shop.example\/docs\/api\/"/)
 assert.ok(out.includes('[Start](start?q=1#top)'))
})
