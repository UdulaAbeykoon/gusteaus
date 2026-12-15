import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const pg=await b.newPage({viewport:{width:714,height:1253}})
const dir='checks/drag'
fs.mkdirSync(dir,{recursive:true})
const issues=[]
pg.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,320))})
pg.on('pageerror',e=>issues.push(e.message))
try{
 await pg.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&place=trolley')
 await pg.waitForFunction(()=>!!window.paris&&document.getElementById('cover').hidden)
 const where=await pg.evaluate(()=>{paris.freeze(true);return paris.run.pos})
 assert.ok(Math.abs(where.x+5.973)<.005&&Math.abs(where.z+5.584)<.005)
 const data=[]
 for(const [w,h] of [[714,1253],[1440,900]]){
   await pg.setViewportSize({width:w,height:h})
   await pg.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
   for(const [place,t] of [['kitchen',1],['windowSide',.71],['windowSide',1.76]]){
      const before=await pg.evaluate(([place,t])=>{
         const {engine:e,run:r,still}=paris
         e.resize();r.warp(place);r.clock=0
         still(1/60,true)
         for(let i=0;i<60*t;i++){
           r.step(1/60,{sniff:place==='windowSide'})
           still(1/60)
         }
         return {subject:e.measure(),cam:e.stats().cam}
      },[place,t])
      // At the window these coordinates can land on a slice. A three
      // pixel left-button movement there is a tap, so use free look.
      const button=place==='windowSide'?'right':'left'
      await pg.mouse.move(319,447);await pg.mouse.down({button})
      await pg.mouse.move(322,449)
      const frames=await pg.evaluate(place=>{
         const {engine:e,run:r,still}=paris
         const result=[]
         for(let i=0;i<40;i++){
            r.step(1/60,{sniff:place==='windowSide'})
            still(1/60)
            result.push({t:r.clock,subject:e.measure(),cam:e.stats().cam,manual:r.manual,zoom:r.zoom})
         }
         return result
      },place)
      await pg.mouse.up({button})
      const after=frames[0]
      const diff=Math.hypot(...before.cam.map((v,i)=>v-after.cam[i]))
      const rate=Math.abs(after.subject.area/before.subject.area-1)
      const offset=Math.hypot(before.subject.x-after.subject.x,before.subject.y-after.subject.y)
      const speed=Math.max(...frames.slice(1).map((v,i)=>Math.hypot(...v.cam.map((x,j)=>x-frames[i].cam[j]))))
      data.push({place,t,w,h,button,diff,rate,offset,speed,frames})
      console.log(w,place,t,Math.round(diff*1000)+'mm',100*rate+'%',(offset*100).toFixed(2)+'% shift',Math.round(speed*1000)+'mm peak')
      if(after.manual<2||diff>.028||rate>.122||offset>.049||speed>.032)issues.push([place,t,w,diff,rate,offset,speed])
      await pg.screenshot({path:dir+'/'+w+'-'+place+'-'+t+'.jpg',quality:93})
   }
 }
 fs.writeFileSync(dir+'/report.json',JSON.stringify(data,null,2))
 assert.deepEqual(issues,[])
}finally{await b.close()}
