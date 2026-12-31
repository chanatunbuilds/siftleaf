const $=id=>document.getElementById(id)
const examples={
pricing:`<div class="pricing-card flex gap-8" data-id="82">
  <h2 class="text-2xl font-bold">Team</h2>
  <p style="font-size:24px">$29 per month</p>
  <ul class="features">
    <li data-index="1">5 seats</li>
    <li data-index="2">Unlimited exports</li>
  </ul>
  <p hidden>Old price $19</p>
  <a href="https://example.org/terms?utm_source=ad">Billing terms</a>
  <script>track()</script>
</div>`.replace(/>\s+</g,"><"),
table:`<table class="inventory striped">
  <tr><th scope="col">Region</th><th scope="col">Sales</th></tr>
  <tr><td data-id="93">North</td><td>$412</td></tr>
  <tr><td data-id="97">South</td><td>$735</td></tr>
</table>`}
let worker,timer,limit
function change(input,count){
 if(!input)return 'no baseline'
 if(input===count)return 'same token count'
 return Math.floor(Math.abs(input-count)*1000/input)/10+'% '+(count>input?'more':'fewer')+' tokens'
}
const choices=document.querySelectorAll('.choices button')
for(const choice of choices)choice.onclick=()=>{
 $('mode').value=choice.dataset.mode
 update()
 $('mode').focus({preventScroll:true})
 $('mode').scrollIntoView({block:'start'})
}
function update(){
 for(const choice of choices)choice.setAttribute('aria-pressed',String(choice.dataset.mode===$('mode').value))
 $('hint').textContent={
  hybrid:'Hybrid keeps complex relationships in HTML. Try Compact Hybrid to remove more layout markup.',
  semantic:'Semantic mode starts with deduplicated metadata, followed by Markdown. Complex relationships may stay in HTML.',
  html:'Clean HTML preserves semantic tags. Try Compact HTML for fewer controls and wrappers.',
  compact:'Compact Hybrid converts simple content to Markdown, deduplicates key-value metadata, and strips generic layout markup while keeping complex relationships in HTML.',
  'compact-html':'Compact HTML keeps semantic tags and factual metadata as HTML while removing redundant wrappers.',
  rules:'Rules only uses the original HTML cleaner without the classifier.'
 }[$('mode').value]
 $('baseline').value=''
 $('reference').textContent='Benchmark baseline'
 clearTimeout(timer)
 clearTimeout(limit)
 worker?.terminate()
 $('result').value=$('before').textContent=$('after').textContent=''
 $('copy').disabled=true
 $('saving').textContent='—'
 $('direction').textContent='tokens'
 $('meter').style.width='0'
 const html=$('source').value
 if(!html||html.length>500000){
  $('status').textContent=html?'Limit 500,000 characters':'Waiting for HTML'
  return
 }
 $('status').textContent='Cleaning…'
 timer=setTimeout(()=>{
  worker=new Worker('worker.js')
  function stop(message){
   clearTimeout(limit)
   worker.terminate()
   $('status').textContent=message
  }
  limit=setTimeout(()=>stop('Timed out. Try a shorter input.'),15000)
  worker.onerror=()=>stop('Cleaner failed to load. Reload to retry.')
  worker.onmessage=({data:{error,input,count,ms,output,baseline,baseCount}})=>{
   if(error)return stop(error)
   $('before').textContent=input+' tokens'
   $('after').textContent=count+' tokens'
   $('result').value=output
   $('copy').disabled=false
   if(input){
    const more=count>input
    $('saving').textContent=Math.floor(Math.abs(input-count)*1000/input)/10+'%'
    $('direction').textContent=input===count?'change in token count':(more?'more':'fewer')+' tokens than the source'
    $('meter').style.width=Math.min(100,count*100/input)+'%'
   }
   $('baseline').value=baseline
   $('reference').textContent='Benchmark baseline · '+baseCount+' tokens without scripts or styles · '+change(baseCount,count)+' in output'
   stop(input+' tokens in, '+count+' out, cleaned in '+ms.toFixed(2)+' ms')
  }
  worker.postMessage({html,url:sourceUrl,mode:$('mode').value})
 },200)
}
let pending,sourceUrl
// Enable only after deploying the public Worker.
const endpoint='https://siftleaf-fetch.chanatun-kohsuwan.workers.dev/fetch'
const help=$('notice').textContent
function cancelFetch(){
 pending?.abort()
 pending=null
 $('compare').textContent='Compare URL'
}
function sample(key){
 cancelFetch()
 sourceUrl=undefined
 $('notice').textContent=help
 if(key)$('address').value=''
 for(const name in examples)$(name).classList.toggle('active',key===name)
 if(key)$('source').value=examples[key]||''
 update()
}
for(const key of [...Object.keys(examples),'clear'])$(key).onclick=()=>sample(key)
$('source').oninput=()=>sample()
$('mode').onchange=update
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('result').value);$('copy').textContent='Copied'}
 catch{$('result').select();$('copy').textContent='Select all'}
 setTimeout(()=>$('copy').textContent='Copy',1500)
}
document.documentElement.classList.toggle('dark',matchMedia('(prefers-color-scheme: dark)').matches)
$('theme').onclick=()=>document.documentElement.classList.toggle('dark')
sample('pricing')
for(const button of document.querySelectorAll('.install button'))button.onclick=async()=>{
 const code=button.querySelector('code')
 const label=button.querySelector('span')
 try{
  await navigator.clipboard.writeText(code.textContent)
  label.textContent='Copied'
 }catch{
  const range=document.createRange()
  range.selectNodeContents(code)
  getSelection().removeAllRanges()
  getSelection().addRange(range)
  label.textContent='Selected'
 }
 setTimeout(()=>label.textContent='Copy',1500)
}
$('address').oninput=()=>{
 cancelFetch()
 $('notice').textContent=sourceUrl?'Showing '+sourceUrl:help
}
$('fetchPage').onsubmit=event=>{
 event.preventDefault()
 return compare(false)
}
async function compare(relay){
 if(pending){
  cancelFetch()
  $('notice').textContent='Cancelled. Source unchanged.'
  return
 }
 const raw=$('address').value.trim()
 let url
 try{
  url=new URL(raw.includes('://')?raw:'https://'+raw)
  if(url.protocol!=='https:'||url.username||url.password)throw Error()
 }catch{
  $('notice').textContent='Enter an HTTPS URL without credentials.'
  return
 }
 url.hash=''
 const request=pending=new AbortController()
 const timeout=setTimeout(()=>request.abort(),15000)
 $('compare').textContent='Cancel'
 $('notice').textContent=relay?'Direct fetch failed. Fetching through Cloudflare…':'Fetching HTML…'
 let problem,fallback
 try{
  const options=relay?{method:'POST',body:url.href}:{}
  const response=await fetch(relay?endpoint:url,{...options,credentials:'omit',referrerPolicy:'no-referrer',signal:request.signal})
  const type=response.headers.get('content-type')||''
  if(!response.ok)problem=(relay&&({
   400:'Use a public HTTPS domain on port 443.',413:'Page exceeds 2 MB.',
   415:'Expected an HTML page.',429:'Too many requests. Try again in a minute.',
   502:'The site did not return a usable page.',504:'The site timed out.'
  })[response.status])||'HTTP '+response.status+'.'
  else if(!relay&&!/^(text\/html|application\/xhtml\+xml)\b/i.test(type))problem='Expected an HTML page.'
  if(problem)throw Error()
  const decoder=new TextDecoder(relay?response.headers.get('x-source-charset'):type.match(/charset=["']?([^;"'\s]+)/i)?.[1]||'utf-8')
  let html=''
  for await(const chunk of response.body){
   html+=decoder.decode(chunk,{stream:true})
   if(html.length>500000){
    problem='Page exceeds 500,000 characters.'
    throw Error()
   }
  }
  html+=decoder.decode()
  if(!html.trim())throw Error()
  if(pending!==request)return
  sourceUrl=relay?response.headers.get('x-source-url'):response.url
  $('source').value=html
  for(const key in examples)$(key).classList.remove('active')
  $('notice').textContent='Showing '+sourceUrl+' · Server HTML only. Page scripts did not run.'
  update()
 }catch{
  if(pending!==request)return
  if(endpoint&&!relay&&!problem&&!request.signal.aborted){
   fallback=true
   return
  }
  $('notice').textContent=(problem||(request.signal.aborted?'Request timed out.':'Could not fetch this page.'))+' Source unchanged. Paste HTML below.'
 }finally{
  clearTimeout(timeout)
  request.abort()
  if(pending===request){
   pending=null
   $('compare').textContent='Compare URL'
   if(fallback)compare(true)
  }
 }
}
