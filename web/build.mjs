import {build} from 'esbuild'
import {readFileSync,copyFileSync,writeFileSync,existsSync} from 'node:fs'
// npm ignores a dependency's overrides. Ship the audited parser graph itself.
const parser=await build({entryPoints:['web/parser.js'],outfile:'vendor/parser.js',
 format:'esm',bundle:true,minify:true,metafile:true})
const bytes=readFileSync('reward/model.bin')
const weights=Array.from({length:16},(_,i)=>bytes.readInt8(i+4)*bytes.readFloatLE())
const shared={bundle:true,minify:true,metafile:true,plugins:[{
 name:'inline-weights',setup(b){
  b.onLoad({filter:/binding\/hybrid\.mjs$/},({path})=>({
   contents:readFileSync(path,'utf8').replace(/^import fs .*|^const bytes=.*$/gm,'').replace(/^const weights=.*$/m,'const weights='+JSON.stringify(weights))
  }))
 }
}]}
const result=await build({...shared,entryPoints:['web/worker.js'],outfile:'docs/worker.js'})
await build({...shared,platform:'node',format:'esm',entryPoints:['web/python.mjs'],outfile:'python/siftleaf/worker.mjs'})
function directories(build){
 return [...new Set(Object.keys(build.metafile.inputs).filter(p=>p.includes('node_modules/'))
  .map(p=>p.match(/^.*node_modules\/[^/]+\//)[0]))].sort()
}
let notices=''
for(const dir of [...directories(parser),null,...directories(result)]){
 if(!dir){writeFileSync('vendor/licenses.txt',notices);continue}
 const {name,version}=JSON.parse(readFileSync(dir+'package.json'))
 const file=['LICENSE','LICENSE.md','LICENSE.txt','LICENSE-MIT','LICENSE-MIT.txt'].find(f=>existsSync(dir+f))
 if(name==='boolbase'){notices+=readFileSync('web/boolbase.txt','utf8');continue}
 if(!file)throw Error(name)
 notices+=name+' '+version+'\n'+readFileSync(dir+file,'utf8').replace(/[ \t]+$/gm,"").trimEnd()+'\n'
}
writeFileSync('python/siftleaf/licenses.txt',notices)
for(const name of ['geist','geist-mono']){
 const dir='node_modules/@fontsource-variable/'+name+'/'
 copyFileSync(dir+'files/'+name+'-latin-wght-normal.woff2','docs/'+name+'.woff2')
 notices+=name+'\n'+readFileSync(dir+'LICENSE','utf8')
}
writeFileSync('docs/licenses.txt',notices)
