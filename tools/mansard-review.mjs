import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {apartment} from '../src/paris/roofplan.js'
import {createMap,roofY} from '../src/paris/map.js'
const map=createMap(),b=map.attic.body
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:1040,height:650}})
const dir='checks/'+(process.argv[2]||'pitch')+'/'
fs.mkdirSync(dir,{recursive:true})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,480))})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean'+(process.argv.includes('sight')?'&trace':''))
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 await p.evaluate(()=>paris.freeze(true))
 const cases=[
    ['up',b.x,map.block(0,-1).top,b.s+1.91,0,.066,106],
    ['down',b.x,apartment.h,b.s-1.62,Math.PI,.17,88],
    ['side',b.x+.528,roofY(b,b.x,b.s-.224),b.s-.224,-Math.PI*.5,.117,48],
    ['dormer',b.x+1.21,map.block(0,-1).top,b.s+1.91,0,.017,124]
 ]
 const scenarios={}
 for(const [name,x,y,z,yaw,pitch,steps] of cases){
   const records=[]
   await p.evaluate(args=>{
     const r=paris.run;r.reset(args);r.clock=0
     paris.still(1/60,true)
   },{x,y,z,yaw,pitch})
   const samples=Array.from({length:Math.ceil(steps/4)},(_,j)=>(j+1)*4)
   for(const end of samples){
     const frames=await p.evaluate(([end,b,name])=>{
       const {run:r,engine,still}=paris
       const data=[]
       const {root,cam}=engine.subject()
       const v=cam.position.clone()
       // Signed distance to the leading pitch and flat roof. Points
       // beyond the lip also test their distance to the masonry.
       const rise=b.cap.rise,grade=rise/(b.d/2-b.cap.z),normal=Math.hypot(1,grade)
       function gap(x,y,z){
          return Math.max(z-b.s,y-b.top-rise,(y-b.top-(b.s-z)*grade)/normal)
       }
       while(r.clock+1/120<end/60){
          r.step(1/60,{z:1,walk:name==='side'})
          still(1/60)
          const step=Math.round(60*r.clock)
          const [cx,cy,cz]=cam.position.toArray()
          const paw=[],body=[],tail=engine.tail().map(a=>gap(...a))
          root.traverseVisible(o=>{
            if(!o.isMesh||!(o.name==='Coat'||o.name==='Cheeks'||o.name==='Nose'||o.name.startsWith('Digit')||o.name.startsWith('Pad')))return
            const a=o.geometry.attributes.position
            let low=1
            for(let i=0;i<a.count;i+=6){
               v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
               low=Math.min(low,gap(v.x,v.y,v.z))
            }
            if(o.name==='Coat'||o.name==='Cheeks'||o.name==='Nose')body.push(low)
            else paw.push(low)
          })
          const head=engine.rig().Head
          const at=engine.screen({x:head[0],y:head[1],z:head[2]})
          let cover
          if(engine.pick&&step%4===0){
            const hit=engine.pick(at.x,at.y)[0]
            const d=cam.position.distanceTo(v.fromArray(head))
            if(hit&&hit.distance<d-.027)cover={...hit,gap:d-hit.distance}
          }
          const least=a=>Math.round(1000*Math.min(...a))
          data.push({step,cover,z:r.pos.z,y:r.pos.y,heading:r.facing,wall:r.walling,ground:r.ground,cam:[cx,cy,cz],view:[at.x,at.y],body:least(body),paw:least(paw),tail:least(tail),distance:cam.position.distanceTo(root.position)})
       }
       return data
     },[end,b,name])
     records.push(...frames)
     if(name==='up'&&end>=22||name==='down'&&end>=12&&end<=76||name==='dormer'&&end>=12&&end<=88&&end%8===0||name==='side'&&end%12===0)await p.screenshot({path:dir+name+end+'.jpg',quality:95})
   }
   scenarios[name]=records
   let max=0
   for(let j=1;j<records.length;j++)max=Math.max(max,Math.hypot(...records[j].cam.map((v,k)=>v-records[j-1].cam[k])))
   console.log(name,'peak displacement',max.toFixed(3),...['body','paw','tail','distance'].map(k=>{
     const a=records.reduce((a,r)=>a[k]<r[k]?a:r)
     return k+' '+a[k].toFixed(3)+' @'+a.step
   }))
 }
 fs.writeFileSync(dir+'results.json',JSON.stringify(scenarios,null,2))
 for(const [name,records] of Object.entries(scenarios)){
    const limit={up:.127,down:.248}[name]
    for(const [i,r] of records.entries()){
       const where=name+' step '+r.step
       assert.ok(r.body>=-.8&&r.paw>=-1&&r.tail>=0,where+' intersects the roof')
       if(process.argv.includes('sight'))assert.ok(!r.cover,where+' head hidden by a prop')
       if(i&&limit){
         const jump=Math.hypot(...r.cam.map((v,k)=>v-records[i-1].cam[k]))
         assert.ok(jump<limit,where+' camera moved '+jump+' m')
       }
    }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}

