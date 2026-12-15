import {build} from 'esbuild'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
const source=await build({entryPoints:['tools/supper-kernel.mjs'],format:'iife',bundle:true,write:false,minify:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:900,height:608}})
const dir='checks/reception/'
mkdirSync(dir,{recursive:true})
try{
 p.on('pageerror',e=>console.error(e.message))
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:53000})
 await p.evaluate(()=>paris.freeze(true))
 await p.addScriptTag({content:source.outputFiles[0].text})
 const rows=await p.evaluate(step=>supperProbe(step),Number(process.env.STEPS)||1)
 writeFileSync(dir+'spoon.json',JSON.stringify(rows))
 for(const k of ['steel','bowl','mouth','shaft','hand']){
    const values=rows.filter(r=>r[k]!==undefined).map(r=>[r.frame,...(Array.isArray(r[k])?r[k]:[r[k]])])
    console.log(k,values.length,values.filter(v=>v[1]===0).length,values.sort((a,b)=>a[1]-b[1])[0].join(' '))
 }
}finally{await browser.close()}
