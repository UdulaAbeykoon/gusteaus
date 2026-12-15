// Build-time only. Fetch exactly the credited CC0 notes in the orchestra.
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs'
import * as path from 'node:path'
import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const {libraries,samples}=JSON.parse(readFileSync('art/music/library.json'))
const run=promisify(execFile)
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
mkdirSync('checks/samples',{recursive:true})
let next=0,done=0
async function work(){
 while(next<samples.length){
   const {name,key,lib,path:source,sha}=samples[next++]
   const f='checks/samples/'+name+'-'+key+path.extname(source)
   if(existsSync(f)&&hash(readFileSync(f))===sha){done++;continue}
   const {repo,commit}=libraries[lib]
   const url='https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+source.split('/').map(encodeURIComponent).join('/')
   try{
     const {stdout:b}=await run('curl',['--fail','--silent','--show-error','--proto','=https','--retry','2','--max-time','48',url],{encoding:'buffer',maxBuffer:9*1024*1024})
     if(hash(b)!==sha)throw new Error('Sample did not match the pinned blob ID')
     writeFileSync(f,b)
     if(++done%20===0)console.log(done,'verified')
   }catch(e){console.error(f,e.message.slice(-215));process.exitCode=1}
 }
}
await Promise.all(Array.from({length:5},work))
console.log('Instrument files verified',done,'of',samples.length)
