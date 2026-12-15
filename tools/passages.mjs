import {build} from 'esbuild'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {tables} from '../src/paris/house/layout.js'
import {tableside} from '../src/paris/house/reservations.js'
const args=process.argv.slice(2),hz=Number(process.env.HZ)||60
const src=await build({entryPoints:['tools/passages-kernel.mjs'],format:'iife',bundle:true,write:false,minify:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:args.includes('portrait')?{width:714,height:1253}:{width:1280,height:800}})
const dir='checks/'+(process.env.SAVE||'passages')
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,420))})
mkdirSync(dir,{recursive:true})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:54000})
 await p.evaluate(()=>paris.freeze(true))
 await p.addScriptTag({content:src.outputFiles[0].text})
 const modes=['walk','run','sprint','sniff'].filter(mode=>args.includes(mode))
 const chosen=tableside.map(g=>g.id).filter(s=>args.includes(s))
 for(const {id,table} of tableside){
   if(chosen.length&&!chosen.includes(id))continue
   for(const mode of modes.length?modes:['run']){
      const key=id+'-'+mode
      await p.evaluate(opts=>makePassage(opts),{id,t:tables[table],mode,hz,offset:(+process.env.OFFSET||0)*.001,geometry:!args.includes('fast')})
      const step=args.includes('shots')?(mode==='walk'?12:mode==='sprint'?2:5):300
      let res
      do{
         res=await p.evaluate(n=>crossFloor(n),step)
         if(step<300)await p.screenshot({path:dir+'/'+key+'-'+res.step+'.jpg',quality:96})
      }while(!res.done)
      const {trace}=res
      writeFileSync(dir+'/'+key+'.json',JSON.stringify(trace))
      const min=(fn)=>trace.reduce((v,t)=>Math.min(v,fn(t)??23),99)
      console.log(key,res.step,res.last.pos.join(','),min(t=>t.shoes?.[0]),min(t=>t.hem?.[0]),'eye',min(t=>t.distance).toFixed(3),'hidden',trace.filter(t=>!t.visible).length)
      assert.ok(trace.every(t=>!t.wall))
      assert.ok(mode==='sniff'||res.last.pos[2]>=600)
   }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
