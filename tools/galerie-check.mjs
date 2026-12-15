// Sample the live locomotion rig on the covered gallery. The secondary
// motion of the tail must clear the actual pipe even when the feet do.
import {chromium} from 'playwright'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {crossTube} from '../src/paris/galerie.js'
import {createMap,roofY} from '../src/paris/map.js'
import {inside} from '../src/paris/movement.js'
const map=createMap()
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:714,height:1253}})
const fast=process.argv.includes('fast')
const dir='checks/galerie'+(fast?'-fast':'')
fs.mkdirSync(dir,{recursive:true})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,275))})
const marks=[0,11,22,37,48,57,68,74,80,85,91,96,100,105,109,111,113,115,116,117,118,119,120,121,122,124,127,130,133,140,147,153,158,160,163,166,170,173,176,180,185,189,192,196,201,205,211,216,218,221]
const rates=process.argv.slice(2).map(Number).filter(n=>n>=15)
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&place=home')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:51000})
 await p.evaluate(()=>paris.freeze(true))
 for(const rate of rates.length?rates:[60,30,144]){
    const frames=[]
    await p.evaluate(()=>{const r=paris.run;r.warp('home');r.clock=0;paris.still(1/60,true);r.jump()})
    let begin=0
    for(const end of rate===60&&!fast?marks:[Math.round(3.69*rate)]){
       frames.push(...await p.evaluate(([begin,end,rate])=>{
          const {run:r,engine:e,still}=paris,frames=[]
          for(let i=begin;i<end;i++){
             r.step(1/rate,{z:1,vault:true})
             still(1/rate)
             const joint=e.rig(),{cam,root}=e.subject(),screen=xyz=>root.position.clone().fromArray(xyz).project(cam).toArray()
             frames.push({i:i+1,t:r.clock,p:{...r.pos},velocity:{...r.vel},solid:r.supportBlock?.drift||r.surface,
               pitch:root.rotation.x,cam:cam.position.toArray(),ground:r.ground,arm:e.stats().distance,
               points:[joint.FrontPawL,joint.FrontPawR,joint.BackPawL,joint.BackPawR,joint.Head,joint.Snout,...e.tail()],
               screen:[joint.Head,joint.Snout,e.tail().at(-1)].map(screen)})
          }
          return frames
       },[begin,end,rate]))
       if(rate===60&&!fast)await p.screenshot({path:dir+'/q'+end+'.jpg',quality:97})
       begin=end
    }
    const rows=frames.filter(f=>f.p.z>53.787&&f.p.z<81)
    for(const row of rows){
       let gap=1,pipeGap=1,apronGap=1,overlap=[],shade=0
       const pool=map.near(row.p.x,row.p.z).filter(b=>b.tube||b.drift)
       const sample=(a,index)=>{
           const [x,y,z]=a
           for(const b of pool){
              if(!inside(x,z,b))continue
              const height=roofY(b,x,z)
              const d=y-height
              if(index<0)shade=Math.max(shade,-d)
              else{
                 gap=Math.min(gap,d)
                 if(b.tube&&Math.abs(b.z-crossTube)<.01)pipeGap=Math.min(pipeGap,d)
                 if(b.tube&&Math.abs(b.z-58)<.01)apronGap=Math.min(apronGap,d)
                 if(d<-.002)overlap.push([index,+d.toFixed(5),b.tube?b.kind:b.drift])
              }
           }
       }
       row.points.forEach(sample)
       const {p,cam}=row
       for(let j=0;j<36;j++){
         const t=j/36
         sample([p.x+t*(cam[0]-p.x),p.y+.066+t*(cam[1]-p.y-.066),p.z+t*(cam[2]-p.z)],-1)
       }
       Object.assign(row,{gap,pipeGap,apronGap,shade,overlap})
    }
    const through=rows.filter(f=>f.overlap.length),mm=n=>Math.round(n*10000)*.1
    const stats={rate,n:rows.length,overlap:through.length,clipMm:mm(Math.min(0,...rows.map(q=>q.gap))),
       pipeMm:mm(Math.min(...rows.map(q=>q.pipeGap))),apronMm:mm(Math.min(...rows.map(q=>q.apronGap))),hidden:rows.filter(f=>f.shade>.001).length,
       largestJumpPct:50*Math.max(...rows.slice(1).map((q,j)=>Math.abs(q.screen[0][1]-rows[j].screen[0][1])))}
    fs.writeFileSync(dir+'/'+rate+'.json',JSON.stringify({frames,stats}))
    console.log(stats,through.slice(0,4).map(o=>[o.i,o.overlap[0]]))
    assert.equal(stats.overlap,0,'A limb or tail penetrated the zinc or snow')
    assert.ok(stats.pipeMm>5&&stats.apronMm>5,'The animated joints must clear both pipes')
    assert.equal(stats.hidden,0,'A roof hid the subject')
    assert.ok(stats.largestJumpPct*rate<320,'Check the continuity of vertical framing')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
