import {createInterface} from 'node:readline'
import {clean} from '../index.js'
import {select} from '../select.js'

for await (const line of createInterface({input:process.stdin, crlfDelay:Infinity})) {
  try {
    const [method, html, options] = JSON.parse(line)
    const output = (method === 'select' ? select : clean)(html, options)
    process.stdout.write(JSON.stringify({output}) + '\n')
  } catch (error) {
    process.stdout.write(JSON.stringify({error:error.message}) + '\n')
  }
}
