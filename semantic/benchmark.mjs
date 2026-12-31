import fs from 'node:fs'
import {createRequire} from 'node:module'
import {resolve,dirname,join} from 'node:path'
import {clean} from '../index.js'
import {measure,summarize} from './metrics.mjs'
import fixtures from './fixtures.json' with {type:'json'}

const pages=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2])):fixtures
const run={
 hybrid:p=>clean(p.html,{url:p.url}),
 compact:p=>clean(p.html,{url:p.url,mode:'compact'}),
 semantic:p=>clean(p.html,{url:p.url,mode:'semantic'}),
}
if(process.env.DEFUDDLE_DIR){
 const require=createRequire(resolve(process.env.DEFUDDLE_DIR,'package.json'))
 const {JSDOM,VirtualConsole}=require('jsdom')
 const {Defuddle}=require(join(dirname(require.resolve('defuddle')),'node.js'))
 const {buildFrontmatter}=require(join(dirname(require.resolve('defuddle')),'frontmatter.js'))
 run.defuddle=async({url,html})=>{
  const dom=new JSDOM(html,{url,virtualConsole:new VirtualConsole()})
  try{
   const result=await Defuddle(dom,url,{markdown:true})
   return buildFrontmatter(result,url)+result.content
  }finally{dom.window.close()}
 }
}
const results={}
for(const [name,fn] of Object.entries(run)){
 const rows=[]
 for(const page of pages)rows.push(measure(await fn(page),page))
 results[name]=summarize(rows)
}
console.table(results)
