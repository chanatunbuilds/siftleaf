import {build} from 'esbuild'
import {readFileSync,copyFileSync,writeFileSync,existsSync} from 'node:fs'
const bytes=readFileSync('reward/model.bin')
const weights=Array.from({length:16},(_,i)=>bytes.readInt8(i+4)*bytes.readFloatLE())
const result=await build({entryPoints:['web/worker.js'],outfile:'docs/worker.js',bundle:true,minify:true,metafile:true,plugins:[{
 name:'inline-weights',setup(b){
  b.onLoad({filter:/binding\/hybrid\.mjs$/},({path})=>({
   contents:readFileSync(path,'utf8').replace(/^import fs .*|^const bytes=.*$/gm,'').replace(/^const weights=.*$/m,'const weights='+JSON.stringify(weights))
  }))
 }
}]})
const modules=new Set(Object.keys(result.metafile.inputs).filter(p=>p.startsWith('node_modules/')).map(p=>p.split('/')[1]))
let notices=''
for(const name of modules){
 const dir='node_modules/'+name+'/'
 const file=['LICENSE','LICENSE.md','LICENSE.txt','LICENSE-MIT','LICENSE-MIT.txt'].find(f=>existsSync(dir+f))
 if(name==='boolbase'){notices+=readFileSync('web/boolbase.txt','utf8');continue}
 if(!file)throw Error(name)
 notices+=name+'\n'+readFileSync(dir+file,'utf8')+'\n'
}
for(const name of ['geist','geist-mono']){
 const dir='node_modules/@fontsource-variable/'+name+'/'
 copyFileSync(dir+'files/'+name+'-latin-wght-normal.woff2','docs/'+name+'.woff2')
 notices+=name+'\n'+readFileSync(dir+'LICENSE','utf8')
}
writeFileSync('docs/licenses.txt',notices)
