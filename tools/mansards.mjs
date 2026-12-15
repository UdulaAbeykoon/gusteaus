// Sweep the middle of all four pitched faces at mixed input speeds.
// Use the real city broad phase and all neighbouring colliders.
import assert from 'node:assert/strict'
import {Explorer,inside} from '../src/paris/movement.js'
import {createMap,roofY,edge,north} from '../src/paris/map.js'
import fs from 'node:fs'
const map=createMap()
const roofs=map.colliders.filter(b=>b.cap),r=new Explorer(map)
const summary={roofs:roofs.length,approaches:0,crest:0,blocked:0,through:0,edge:0,ms:0,largestStep:0}
const start=performance.now()
const problems=[]
for(const [i,b] of roofs.entries())for(const j of [0,1,2,3]){
 const hz=[24,30,60,75,90,120,144,240][(i+j)%8]
 const yaw=j*Math.PI/2,sprint=(i*17+j)%3===1
 const dx=Math.round(Math.sin(yaw)),dz=-Math.round(Math.cos(yaw))
 const offset=(j%2?b.w:b.d)*.5+.075
 r.reset({x:b.x-dx*offset,y:b.top-.484,z:b.z-dz*offset,yaw,pitch:0,facing:yaw})
 if([b,r.pos].some(o=>Math.abs(o.x)>edge||o.z<north||o.z>edge)){summary.edge++;continue}
 let entered=false,through=0,high=false,peak=-1000,jump=0
 const duration=(offset+.55+b.cap.rise)/(sprint?8.81:4.18)+.38
 for(let t=0;t<duration;t+=1/hz){
    const last=r.pos.y
    r.step(1/hz,{z:1,sprint})
    const {x,y,z}=r.pos
    if(inside(x,z,b)){
       entered=true
       const gap=roofY(b,x,z)-y
       through=Math.max(through,gap)
       peak=Math.max(peak,y)
       if(t>.03)jump=Math.max(jump,Math.abs(last-y))
       if(y>=b.top+b.cap.rise-.003)high=true
       if(high&&roofY(b,x,z)>=b.top+b.cap.rise-.001&&r.ground)break
    }
    if(entered&&!inside(x,z,b))break
 }
 const details={id:b.id,x:b.x,z:b.z,face:j,hz,sprint,through:+through.toFixed(6),peak:+peak.toFixed(3),rise:b.cap.rise,position:{...r.pos}}
 if(high)summary.crest++
 else {summary.blocked++;problems.push(details)}
 if(through>.005){summary.through++;problems.push(details)}
 summary.approaches++
 summary.largestStep=Math.max(summary.largestStep,jump)
}
summary.ms=Math.round(performance.now()-start)
fs.mkdirSync('checks',{recursive:true})
fs.writeFileSync('checks/mansards.json',JSON.stringify({summary,problems},null,2))
console.log(summary)
assert.equal(summary.through,0)
assert.equal(summary.blocked,0)

