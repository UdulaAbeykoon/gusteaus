// Project world landmarks through the actual game camera. A clear sight
// line can pass through the dark iron lattice into the sky, so the depth
// of the first opaque hit is more useful than an exact object name.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {butte} from '../src/paris/hill.js'
import {tower} from '../src/paris/map.js'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:714,height:1253}})
const dir='checks/casement/'
fs.mkdirSync(dir,{recursive:true})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,480))})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&trace')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 await p.evaluate(()=>{
    paris.freeze(true)
    const r=paris.run
    r.warp('windowSide');r.clock=0;paris.still(1/60,true)
 })
 const records=[]
 for(const frame of [42,106]){
    const points=await p.evaluate(({frame,tower,butte})=>{
      const {run:r,engine}=paris
      while(r.clock+1/120<frame/60){r.step(1/60,{sniff:true});paris.still(1/60)}
      const marks=[]
      function measure(id,x,y,z){
         const q=engine.screen({x,y,z})
         if(q.x<0||q.x>1||q.y<0||q.y>1||q.behind)return
         const hit=engine.pick(q.x,q.y)[0]||{name:'Sky',point:[],distance:3140}
         marks.push({id,y,x:Math.round(q.x*514),v:Math.round(q.y*902),hit,clear:hit.distance>Math.abs(z)*.82})
      }
      for(const y of [315,276,233,193,162,139,118])measure('tower',tower.x,y,tower.z)
      for(const y of [162,148,136,124])measure('basilica',butte.x,y,butte.z-6)
      return marks
    },{frame,tower,butte})
    records.push({frame,points})
    console.log(frame,points.map(({id,y,x,v,hit,clear})=>(id==='tower'?'T':'B')+y+' '+x+','+v+' '+hit.name+' '+Math.round(hit.distance*10)/10+(clear?' ✓':'')).join(' | '))
    await p.screenshot({path:dir+frame+'.jpg',quality:97})
 }
 fs.writeFileSync(dir+'sightlines.json',JSON.stringify(records,null,2))
 assert.deepEqual(errors,[])
 for(const {frame,points} of records){
   const visible=points.filter(p=>p.id==='tower'&&p.clear)
   assert.ok(visible.length>=3,'tower at '+frame)
   assert.ok(visible.some(p=>p.y<=193),'midsection at '+frame)
   if(frame===42)assert.ok(points.some(p=>p.id==='basilica'&&p.clear),'Montmartre')
 }
}finally{await browser.close()}

