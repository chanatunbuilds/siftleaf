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
function update(){
 $('hint').textContent={
  hybrid:'Hybrid converts simple tables and lists to Markdown and keeps complex relationships in HTML.',
  html:'Clean HTML removes clutter while keeping semantic tags, including headings, tables and lists.',
  rules:'Rules only uses the original HTML cleaner without the classifier.'
 }[$('mode').value]
 $('baseline').value=''
 $('reference').textContent='Benchmark baseline'
 clearTimeout(timer)
 clearTimeout(limit)
 worker?.terminate()
 $('result').value=$('before').textContent=$('after').textContent=''
 $('copy').disabled=true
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
   $('baseline').value=baseline
   $('reference').textContent='Benchmark baseline · '+baseCount+' tokens without scripts or styles · '+change(baseCount,count)+' in output'
   stop(change(input,count)+' vs pasted source · '+ms.toFixed(2)+' ms cleaning')
  }
  worker.postMessage({html,mode:$('mode').value})
 },200)
}
function sample(key){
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
