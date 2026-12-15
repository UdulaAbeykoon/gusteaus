import {createMap} from '../src/paris/map.js'
import {Explorer,height,radius} from '../src/paris/movement.js'
import {atBeat,serviceStep} from '../src/paris/house/promenade.js'
import {aisle} from '../src/paris/house/aisle.js'
import {base} from '../src/paris/house/layout.js'
import {makePorter} from './porter-rig.mjs'
import assert from 'node:assert/strict'
const man=await makePorter(),map=createMap(),run=aisle(man,map)
map.house.crossing=run.advance;map.house.clearLane=run.clear
const r=new Explorer(map),summary={}
const full=process.argv.includes('full')
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function test(name,x,z,q,yaw=0,cmd={},duration=1.57,start=0,hz=60){
   const key=name
   if(!summary[key])summary[key]={name: key,n:0,min:9,fail:0,ticks:0,halt:0,shift:0,door:0}
   const summaryRow=summary[key];summaryRow.n++
   r.clock=atBeat(q);r.reset({x,z,y:base+start,yaw,pitch:0});run.advance(r)
   let worst=10,paused=false
   for(let i=0;i<hz*duration;i++){
      const input=typeof cmd==='function'?cmd(r,i/hz):cmd
      if(input.jump)r.jump()
      const before={...r.pos}
      r.step(1/hz,input)
      const change=dist(before,r.pos)*hz
      if(change>summaryRow.shift){summaryRow.shift=change;summaryRow.fast={x,z,q,yaw,t:i/hz,hz,p:{...r.pos},input,k:man.frame.q,before}}
      for(const b of map.near(r.pos.x,r.pos.z)){
        if(b.service||r.pos.y+height<=b.y0+.007||r.pos.y>=b.top-.033)continue
        const dx=Math.max(0,b.l-r.pos.x,r.pos.x-b.r)
        const dz=Math.max(0,b.n-r.pos.z,r.pos.z-b.s)
        if((b.round?dist(b,r.pos)-b.round:Math.hypot(dx,dz))<.041){summaryRow.door++;summaryRow.missed={x,z,q,yaw,t:i/hz,hz,p:{...r.pos},input,k:man.frame.q,kind:b.kind,wall:r.walling,wallObject:r.wall?.b?.kind,b:[b.x,b.z,b.top-base]}}
      }
      if(man.frame.waiting)paused=true
      summaryRow.ticks++
      for(const b of run.pieces){
         const p=r.pos
         if(b===r.supportBlock||p.y+height<=b.y0+.003||p.y>=b.top-.031)continue
         const d=dist(p,b)-b.round-radius
         if(d<worst)worst=d
         if(d<summaryRow.min){
            summaryRow.min=d
            summaryRow.record={x,z,q,yaw,t:i/hz,hz,kind:b.kind,p:{...p},start,k:man.frame.q,wait:man.frame.waiting}
         }
      }
   }
   if(worst<-.002)summaryRow.fail++
   if(paused)summaryRow.halt++
   return r
}
const times=process.argv.slice(2).filter(x=>+x).map(Number)
for(const hz of times.length?times:[60]){
 for(const q of [1,5,7,15.5,21,29,37,43,48.531,57,62.16,67,74,78,85]){
    const last=test('pause',-16,-.324,q,0,{},q<9?11:3,0,hz)
    const result=test('walk',-10.43,0,q,-Math.PI/2,{z:1},9.3,0,hz)
    assert.ok(result.pos.x< -24.62&&Math.abs(result.pos.z)<.004)
 }
 for(const q of full?[6,11.321,18.31,26.56,47.78,55.44,66.61,68.87]:[10.41,17.021,53.49,67.608]){
   const a=serviceStep(atBeat(q)),w=Math.sign(Math.sin(a.yaw))
   const modes=full?[{z:1},{z:1,sprint:true},{z:1,walk:true}]:[{z:1,sprint:true}]
   for(const input of modes){
      for(const side of [-1,1])for(let j=0;j<(full?17:7);j++){
        const f=j/(full?16:6)
        const distance=side>0?.613:.325
        const x=a.x+w*(.95*f-.29),z=a.z+distance*side
        const dir=side>0?0:Math.PI
        test('cross',x,z,q,dir,input,1.076,0,hz)
        test('reverse',x,z,q,dir,(r,t)=>({...input,z:t<.352?1:-1}),.89,0,hz)
        test('jump',x,z,q,dir,(r,t)=>({...input,jump:t===0}),.93,0,hz)
      }
      for(const side of [-1,1])for(let j=-2;j<=2;j++){
         const angle=-side*a.yaw
         const z=a.z+j*.115
         test('meet',a.x+w*1.382*side,z,q,angle,input,1.532,0,hz)
         test('hop',a.x+w*.747*side,z,q,angle,(r,t)=>({...input,jump:t===0}),1.112,0,hz)
      }
   }
 }
}
for(const g of Object.values(summary))console.log(g.name,g.ticks,g.n,g.fail,g.halt,+g.shift.toFixed(1),g.door,+(g.min*1000).toFixed(2),g.fail?JSON.stringify(g.record,(key,value)=>typeof value==='number'?+value.toFixed(4):value):'')
for(const g of Object.values(summary))if(g.shift>5||g.missed)console.log(g.name,JSON.stringify([g.fast,g.missed],(k,v)=>typeof v==='number'?+v.toFixed(5):v))
if(process.argv.includes('strict'))for(const g of Object.values(summary))assert.equal(g.fail,0,g.name+' failures')
