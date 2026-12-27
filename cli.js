#!/usr/bin/env node
import {readFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {clean} from './index.js'
const {values,positionals}=parseArgs({allowPositionals:true,options:{url:{type:'string'},html:{type:'boolean'},rules:{type:'boolean'},pricing:{type:'boolean'},budget:{type:'string'},query:{type:'string'}}})
if(values.html&&values.rules)throw new Error('Choose either --html or --rules')
const mode=values.rules?'rules':values.html?'html':'hybrid'
const url=values.url
const html=readFileSync(positionals[0]||0,'utf8')
console.log(values.budget===undefined&&!values.pricing?clean(html,{mode,url}):(await import('./select.js')).select(html,{mode,url,pricing:values.pricing,budget:Number(values.budget??1024),query:values.query}))
