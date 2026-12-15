import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createMap,home} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {socketXs,gripWidth,pull,reach,cordRadius,approach,cross} from '../src/paris/trapeze.js'
import {makeRat,pose} from './avatar-lab.mjs'
import {ease} from '../src/run.js'

const map=createMap()

test('Approach and steer either way without sliding a paw onto a lamp holder',()=>{
 for(let n=-60;n<=60;n++)for(const x of [-1,1]){
    const a=map.crossing,original=a.y,p={x:a.x+n*.056,y:15.99,z:32.475},v={},r={a,age:0}
    let catches=0,count=0,drift=0
    approach(r,p)
    for(let i=0;i<540;i++){
       r.age+=1/192
       const release=cross(r,p,v,1/192,{x,z:1},k=>{if(k==='catch')catches++})
       for(const k of ['x','y','z'])p[k]+=v[k]/192
       if(!r.caught)continue
       const margin=Math.min(...socketXs.map(m=>Math.abs(p.x-a.x-m)))-gripWidth
       assert.ok(margin>.0289)
       assert.ok(Math.abs((r.a.y-original)-pull(r.elapsed))<1e-10)
       assert.equal(a.y,original)
       drift=Math.max(drift,(p.x-r.entry.x)*x)
       count++
       if(release)break
    }
    assert.ok(count>50&&count<85&&drift<=.049001);assert.equal(catches,1)
 }
})
test('Both position and vertical velocity are continuous at release',()=>{
  const t=.318,h=.00001
  assert.ok(pull(.117)<-.008&&pull(.117)>-.01)
  const y=pull(t)
  assert.equal(y,pull(t,t))
  assert.ok(Math.abs(2*y-pull(t-h,t)-pull(t+h,t))<1e-9)
  assert.ok(Math.abs(pull(t+1.18,t))<.000001)
})
test('Open fingers clear the cable as the chin tucks and the paws close',async()=>{
  const rat=await makeRat(),anchor=new Vector3(),v=anchor.clone(),a=-.973
  const parts=['PadFrontL','PadFrontR','Nose','Chin','Cheeks','PinnaL','PinnaR','FrontSleeveL','FrontSleeveR','Coat'].map(k=>rat.root.getObjectByName(k))
  const distances=Array.from({length:99},(_,i)=>i<57?.00025*i:.014+.0032*(i-56))
  for(const d of distances){
    rat.drive(pose(0,{x:-.038,y:-reach*Math.cos(a)+d*(.628-.084*d),d:reach*Math.sin(a)-d,pitch:Math.PI*.5+a,
       wire:1,airborne:1,catchGap:d,duck:ease(.314,.063,d),anchor,gripWidth,floor:null}),6.81-.5*d)
    rat.root.updateMatrixWorld(true)
    for(const part of parts){
       const p=part.geometry.attributes.position
       let gap=1
       for(let j=0;j<p.count;j++){
          v.fromBufferAttribute(p,j).applyMatrix4(part.matrixWorld)
          gap=Math.min(gap,v.y*v.y+v.z*v.z)
       }
       assert.ok(gap>=cordRadius**2,part.name+' clips wire with '+d+' m to catch')
    }
  }
})
test('The spring off the brass letter stays visible on a slow display',()=>{
 for(const hz of [15,16,17,19,22,24,30,60,144])for(const vault of [true,false]){
   let count=0,springs=0
   const r=new Explorer(map,k=>{if(k==='spring')springs++})
   r.reset(home)
   if(vault)r.jump()
   for(let i=0;i<hz*11;i++){
      const z=r.pos.z
      if(!vault&&r.ground&&(z<73.81&&z>73.216||z<59.61&&z>59.136))r.jump()
      r.step(1/hz,{z:1,sprint:!vault,swing:!vault&&z<37&&z>21.6,vault})
      if(r.takeoff)count++
      if(r.room&&r.ground)break
   }
   assert.ok(count>=1,hz+' Hz '+(vault?'vault':'manual')+' sign contact')
   assert.equal(springs,1)
   assert.equal(r.room,'kitchen')
 }
})
