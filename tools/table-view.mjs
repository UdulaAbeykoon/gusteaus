import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {base,placeAt,tables,seats} from '../src/paris/house/layout.js'
import {tableside} from '../src/paris/house/reservations.js'
const dir='checks/'+(process.argv[2]||'response'),filter=process.argv.slice(3)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:filter.includes('portrait')?{width:714,height:1253}:{width:1280,height:800}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,380))})
const stats={}
mkdirSync(dir,{recursive:true})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:42000})
 await p.evaluate(()=>paris.freeze(true))
 for(const g of tableside){
   const {id,table,chair}=g
   if(filter.some(f=>tableside.find(a=>a.id===f))&&!filter.includes(id))continue
   const c=seats(tables[table])[chair]
   const seeds={left:[.269,.622,-.35],right:[-.229,.608,-.325],front:[-.124,.766,-.248],edge:[.021,.435,-.662]}
   for(const [key,[u,v,pitch]] of Object.entries(seeds)){
      if(filter.some(n=>n in seeds)&&!filter.includes(key))continue
      const [x,z]=placeAt(c,c,-u,-v)
      const [X,Z]=placeAt(c,c,0,-.105)
      const yaw=Math.atan2(X-x,z-Z)
      const name=id+'-'+key
      const times=(process.env.TIMES||'46').split(',').map(Number)
      for(const count of times){
         const label=times.length===1?name:name+'-'+count
         stats[label]=await p.evaluate(({id,base,x,z,yaw,pitch,count,walk})=>{
             const {run:r,engine:e,map}=paris
             const actor=e.guestPose().company.find(g=>g.id===id)
             r.clock=1.2
             for(const a of e.guestPose().company)a.sample(r.clock,{x:-10.25,y:base,z:0})
             const y=r.support(x,base+.776,z).floor
             r.reset({x,y,z,facing:yaw,yaw,pitch})
             paris.still(1/60,true)
             let min=1,hidden=0
             for(let i=0;i<count;i++){
                r.step(1/60,walk?{walk:true,z:1}:{})
                paris.still(1/60)
                const {distance,visible}=e.stats()
                min=Math.min(min,distance)
                if(!visible)hidden++
             }
             const clips=map.near(r.pos.x,r.pos.z).filter(b=>b.top>r.pos.y+.031&&b.y0<r.pos.y+.124&&b.round&&Math.hypot(r.pos.x-b.x,r.pos.z-b.z)<b.round+.045).map(b=>b.kind)
             const a=actor.sample(r.clock)
             return {min,hidden,y:r.pos.y-base,kind:r.surface,pos:{...r.pos},cam:e.stats().cam,clips,attention:a.notice,wrist:actor.rig.arms.map(a=>a.bend*180/Math.PI)}
         },{id,base,x,z,yaw,pitch,count,walk:filter.includes('walk')})
         await p.screenshot({path:dir+'/'+label+'.jpg',quality:95})
      }
   }
 }
 writeFileSync(dir+'/stats.json',JSON.stringify(stats))
 const rows=Object.values(stats)
 console.log(rows.length,'dining views',Math.min(...rows.map(r=>r.min)).toFixed(3),'camera,',rows.reduce((a,b)=>a+b.hidden,0),'hidden,',rows.filter(s=>s.clips.length).length,'intersections')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
