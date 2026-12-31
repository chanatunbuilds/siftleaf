import test from 'node:test'
import assert from 'node:assert/strict'
import {clean} from '../index.js'
import {documentModel} from './clean.mjs'
const run=html=>clean(html,{url:'https://example.org/',mode:'semantic'})

test('metadata, contextual controls and profile facts',()=>{
 const result=run(`<title>About</title><meta property="og:title" content="About">
 <meta property="og:description" content="Research"><meta name="description" content="Research">
 <a href="#main">Skip to content</a><aside><button aria-controls="links">Socials</button>
 <div id="links"><a href="/profile">Profile</a></div></aside>
 <main id="main"><section aria-labelledby="bio"><h1 id="bio">Bio</h1>
 <dl><div><dt>Where?</dt><dd>Cary</dd></div></dl></section></main>`)
 assert.equal(result.match(/Research/g).length,1)
 assert.match(result,/^---\ntitle: "About"/)
 assert.match(result,/Where\? Cary/)
 assert.match(result,/\[Profile\]\(\/profile\)/)
 assert.match(result,/# Bio/)
 assert.doesNotMatch(result,/Skip to|Socials|<div|<main|<meta/)
})

test('a label is contextual and repeated cards remain separate',()=>{
 const html='<nav><a href="/">Home</a></nav><main><div class="item"><h2>Home</h2><p>$5</p></div><div class="item"><h2>Pro</h2><p>$12</p></div></main>'
 assert.equal(run(html).match(/Home/g).length,1)
 assert.match(run(html),/Home\s+\$5\s+## Pro\s+\$12/)
 assert.equal(documentModel('<article>First</article>').blocks[0].kind,'record')
})
test('simple rows, complex tables, code, JSON-LD and footnotes',()=>{
 assert.equal(run('<table><tr><th>Speed</th><td>30 mph</td></tr></table>').split('\n').at(-1),'Speed: 30 mph')
 assert.match(run('<table><tr><th id="t">Time</th><td headers="t">17:00</td></tr></table>'),/headers="t"/)
 assert.match(run('<pre>  a\n\n\n  b</pre>'),/  a\n\n\n  b/)
 assert.match(run('<script type="application/ld+json">{"name":"Ada"}</script>'),/"name":"Ada"/)
 assert.match(run('<sup><a href="#n">1</a></sup><p id="n">Note</p>'),/id="n"/)
})
test('nested lists, scalar rows and layout grids preserve reading order',()=>{
 const result=run('<ol start="10"><li>One<ul><li>Child</li></ul></li></ol><table><tr><td>Left</td><td>Right</td></tr></table>')
 assert.match(result,/10\. One\n    - Child/)
 assert.match(result,/Left \| Right/)
})
