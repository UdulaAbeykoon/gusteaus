import test from 'node:test'
import assert from 'node:assert/strict'
import {footPhase,gaitRate,strikePosition} from '../src/hero/gait.js'
import {footprints} from '../src/paris/powder.js'

test('Ankle speed is continuous at both ends of support',()=>{
 const tau=2*Math.PI
 for(const speed of [.43,.93,1.657,3.851,5.619,7.98,10.4,18]){
    const step=footPhase(speed,0,true,-1)
    const offset=-tau*step.phase
    for(const handoff of [0,step.stance]){
      const sample=du=>{
         const {reach,extension}=footPhase(speed,offset+tau*(handoff+du),true,-1)
         return reach*extension
      }
      const r=1e-8
      const incoming=(sample(0)-sample(-r))/(r*step.cycle)
      const outgoing=(sample(r)-sample(0))/(r*step.cycle)
      assert.ok(Math.abs(incoming+1)<.000003&&Math.abs(outgoing+1)<.000003)
    }
 }
})
test('Short hind-paw contacts leave the same strikes at 24, 30, 60 and 144 Hz',()=>{
 const speed=7.974,rate=gaitRate(speed)
 const record=hz=>{
    const surface=footprints()
    const run={speed,pace:speed,facing:.375,ground:true,pos:{x:0,y:23,z:85},supportBlock:{drift:'home'}}
    const hit=(fore,s)=>strikePosition(footPhase(speed,run.stride,fore,s),run.pos.x,run.pos.z,run.facing,fore,s)
    const paw=(fore,s)=>{
       const [x,z]=hit(fore,s)
       return [x,23.004,z]
    }
    const rig={joints:()=>({FrontPawL:paw(true,-1),FrontPawR:paw(true,1),BackPawL:paw(false,-1),BackPawR:paw(false,1)})}
    const list=[[],[]]
    for(let i=0;i<=hz;i++){
       run.clock=i/hz
       run.stride=rate*run.clock
       run.pos.x=Math.sin(run.facing)*speed*run.clock
       run.pos.z=85-Math.cos(run.facing)*speed*run.clock
       surface.update(run,rig,i===0)
       for(const {x,z,sign} of surface.strikes)list[sign<0?0:1].push([x,z])
    }
    return list
 }
 const at=record(144)
 for(const hz of [24,30,60,75,90]){
    const other=record(hz)
    for(let i=0;i<2;i++){
       assert.ok(at[i].length>=8)
       assert.equal(at[i].length,other[i].length)
       for(let j=0;j<at[i].length;j++){
         const [x,z]=at[i][j],[u,v]=other[i][j]
         assert.ok(Math.hypot(x-u,z-v)<1e-6)
       }
    }
 }
})
