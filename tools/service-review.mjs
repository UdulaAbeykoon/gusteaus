import {build} from 'esbuild'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const dir='checks/service/'
const args=process.argv.slice(2)
const src=await build({entryPoints:['tools/service-kernel.mjs'],format:'iife',bundle:true,write:false,minify:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:608,height:380}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,420))})
mkdirSync(dir,{recursive:true})
try{
 await p.goto(pathToFileURL(resolve(process.env.PARIS_OUTPUT||'Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:54000})
 await p.evaluate(()=>{paris.freeze(true);paris.engine.quality(.72);paris.run.warp('windowSide');paris.still(.016,true)})
 await p.addScriptTag({content:src.outputFiles[0].text})
 const reach=await p.evaluate(()=>reachTest())
 writeFileSync(dir+'reach.json',JSON.stringify(reach,null,2))
 const peak=fn=>Math.max(...reach.map(fn)),min=fn=>Math.min(...reach.map(fn))
 console.log('reach mm',peak(q=>q.error),'margin',min(q=>q.margin),'bend',peak(q=>q.bend[0]),peak(q=>q.bend[1]),'to board',min(q=>Math.min(...q.gap)),'left',min(q=>q.nearHand))
 const all=['run','walk','sprint','leap','turn','stop']
 const selected=all.filter(k=>args.includes(k))
 let n=0,closest=100,wrist=0
 if(!args.includes('reach'))for(const hz of args.includes('full')?[24,30,60,90,120,144]:[60]){
   for(const mode of selected.length?selected:all)for(const dirn of [1,-1]){
      const id=mode+'-'+(dirn>0?'east':'west')+'-'+hz
      const v=await p.evaluate(data=>testService(data),{mode,dir:dirn,hz,t:.122+n*.0179})
      writeFileSync(dir+id+'.json',JSON.stringify(v))
      if(!n)console.log('triangles',v.tri)
      const low=k=>Math.min(...v.trace.map(f=>f.gap[k][0]))
      console.log(id,v.trace.length,v.finish,low(0),low(1),low(2))
      n+=v.trace.length
      closest=Math.min(closest,low(0),low(1),low(2))
      wrist=Math.max(wrist,...v.trace.flatMap(q=>q.bend))
      // Crossing time depends on speed and display rate. Require an
      // actual pass through the cue in the intended direction.
      assert.ok(v.trace.length>=Math.floor(hz*.283)&&v.trace.length<hz*4.2)
      const position=(v.finish+3.79)*dirn
      assert.ok(mode==='turn'?position<-.31:position>.433,id+' route interrupted')
   }
 }
 console.log(n+' poses, minimum gap mm',closest,'peak wrist',wrist)
 if(!args.includes('review')){
    assert.ok(peak(q=>q.error)<.2)
    assert.ok(min(q=>Math.min(...q.gap))>-.45)
    assert.ok(min(q=>q.nearHand)>1)
    assert.ok(closest>3)
 }
 assert.deepEqual(errors,[])
}finally{if(errors.length)console.log(errors.slice(0,2));await browser.close()}
