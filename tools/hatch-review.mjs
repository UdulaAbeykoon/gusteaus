// Walk to the service hatch from each side. Check the entire interleaved
// sequence so the dolly and tail can clear the shutter after the head.
import fs from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {base,depth,panelTravel} from '../src/paris/house/layout.js'
import {rails,sheetAt} from '../src/paris/track.js'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const dir='checks/hatch',errors=[],checks=[]
fs.mkdirSync(dir,{recursive:true})
try{
 for(const portrait of [true,false]){
    const page=await browser.newPage({viewport:portrait?{width:714,height:1253}:{width:1440,height:900}})
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&trace')
    await page.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:52000})
    for(const x of [0,-.149,.149])for(const s of [1,-1]){
       const z=depth+s*(s>0?1.64:1.47)
       const y=s>0?sheetAt(rails[2],x,z):base
       await page.evaluate(({x,y,z,s})=>{
          const {run:r,engine:e}=paris
          paris.freeze(true)
          const yaw=s===1?0:Math.PI
          r.reset({x,y,z,yaw,facing:yaw,pitch:.047});r.manual=3;r.clock=0
          paris.still(1/60,true)
          const {cam}=e.subject(),u=cam.position.clone()
          window.stepTo=(target)=>{
             const steps=[]
             while((r.pos.z-target)*s>0&&r.clock<2.3){
                r.step(1/60,{z:1})
                paris.still(1/60,false)
                const {Head}=e.rig(),d=cam.position.distanceTo(u.fromArray(Head))
                const at=e.screen(u)
                const hit=e.pick(at.x,at.y)[0]
                const blocked=hit&&hit.distance<d-.042?hit.distance:0
                steps.push({t:r.clock,p:{...r.pos},room:r.room,eye:{x:cam.position.x,y:cam.position.y,z:cam.position.z},at,blocked,
                 gap:d,tail:e.tail(),floor:r.surface})
             }
             return steps
          }
       },{x,y,z,s})
       const key=(portrait?'p':'w')+(s>0?'in':'out')
       const frames=[]
       for(const delta of [1.03,.58,.292,.067,-.124,-.411,-.758,-1.34]){
          const part=await page.evaluate(z=>window.stepTo(z),depth+s*delta)
          frames.push(...part)
          if(!x&&part.length)await page.screenshot({path:dir+'/'+key+Math.round(delta*100)+'.jpg',quality:95})
       }
       const last=frames.at(-1)
       const bad=[]
       for(const f of frames){
          const travel=panelTravel(f.p,f.eye,false)
          const near=({x,y,z})=>Math.abs(z-depth)<.021&&y<=base+.286&&Math.abs(x)>travel-.011
          if(near(f.eye)||near(f.p)||f.tail.some(([x,y,z])=>near({x,y,z})))bad.push({t:f.t,travel})
       }
       const m={key,x,s,n:frames.length,behind:frames.filter(x=>x.blocked).length,
         out:frames.filter(({at})=>at.x<0||at.x>1||at.y<0||at.y>1).length,
         bad:bad.length,surface:last.floor,end:+last.p.z.toFixed(3),nearest:+Math.min(...frames.map(x=>x.gap)).toFixed(3)}
       checks.push(m)
       if(!x)fs.writeFileSync(dir+'/'+key+'.json',JSON.stringify(frames))
    }
    await page.close()
 }
 console.table(checks)
 fs.writeFileSync(dir+'/results.json',JSON.stringify(checks))
 assert.deepEqual(errors,[])
 for(const t of checks){
   assert.equal(t.behind,0);assert.equal(t.out,0);assert.equal(t.bad,0)
   assert.ok(t.s*(depth-t.end)>1.32)
 }
}finally{await browser.close()}
