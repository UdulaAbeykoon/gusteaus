import test from 'node:test'
import assert from 'node:assert/strict'
import {axisPair,cursor,thumb,readPad,turnView,dragView,zoomView,wheelZoom} from '../src/paris/controls.js'
import {Explorer} from '../src/paris/movement.js'
import {createMap,home,roofY} from '../src/paris/map.js'
import {crossTube,passage,passageY} from '../src/paris/galerie.js'
import {pipeProfile,pipeHeight,pipes,supportOf} from '../src/paris/roofplan.js'
import {rails,spanY,spanZ,trackAt} from '../src/paris/track.js'

test('Mouse orbit looks along the drag while a finger and the open menu pan the surface',()=>{
 const r={yaw:0,pitch:0,manual:0,interaction:{}}
 dragView(r,0,0,false,1440,900)
 assert.equal(r.manual,0)
 dragView(r,60,-40,false,1440,900)
 assert.ok(r.yaw>0&&r.pitch<0&&r.manual>0)
 dragView(r,60,-40,true,1440,900)
 assert.equal(r.yaw,0);assert.equal(r.pitch,0)
 r.interaction.current={type:'menu'}
 dragView(r,60,-40,false,1440,900)
 assert.ok(r.yaw<0&&r.pitch>0)
})
test('Looking at the work surface cannot turn the walking camera or flip the view',()=>{
 const cooking={active:{type:'prep'},viewYaw:0,viewPitch:0}
 const r={cooking,yaw:.21,pitch:.23,manual:0}
 turnView(r,12,-14)
 assert.ok(cooking.viewYaw>0&&cooking.viewYaw<Math.PI/2)
 assert.ok(cooking.viewPitch<0&&cooking.viewPitch>-.7)
 assert.deepEqual([r.yaw,r.pitch,r.manual],[.21,.23,0])
 cooking.active=null
 turnView(r,.05,12)
 assert.equal(r.yaw,.26);assert.equal(r.pitch,1.34)
})
test('Trackpad, line and page wheels use a bounded zoom with reversible small steps',()=>{
 const scroll=(zoom,delta,unit)=>{
    const r={zoom}
    wheelZoom(r,delta,unit,800)
    return r.zoom
 }
 const one=scroll(1,48,0)
 assert.equal(one,scroll(1,3,1))
 assert.equal(scroll(1,1,2),scroll(1,180,0))
 assert.ok(Math.abs(scroll(one,-48,0)-1)<1e-12)
 assert.equal(scroll(2.86,48,0),2.86)
 assert.equal(scroll(.48,-48,0),.48)
})
test('Each workstation reverses zoom immediately and keeps the walking distance',()=>{
 for(const type of ['prep','pot','table','braise','crepe']){
   const c={active:{type},viewZoom:1}
   const r={zoom:.61,cooking:c}
   for(const direction of [-1,1]){
     zoomView(r,Math.exp(direction*8))
     const stop=c.viewZoom
     assert.ok(direction*(stop-1)>0)
     wheelZoom(r,-direction,0,800)
     assert.ok(direction*(c.viewZoom-stop)<0)
     assert.equal(r.zoom,.61)
   }
   c.active=null
   zoomView(r,2)
   assert.equal(r.zoom,1.22)
 }
})

test('Thumb movement resists jitter and sprint has a separate return threshold',()=>{
 assert.deepEqual(thumb(0,0),{x:0,z:0,sprint:false})
 assert.equal(thumb(42,0).sprint,false)
 assert.equal(thumb(55,0).sprint,true)
 assert.equal(thumb(50,0,true).sprint,true)
 assert.equal(thumb(45,0,true).sprint,false)
 assert.equal(thumb(0,-53).z,1)
 const {x,z}=thumb(73,-73)
 assert.ok(Math.abs(Math.hypot(x,z)-1)<1e-7)
 assert.ok(thumb(9,0).x<.18)
})
test('Gamepad edges, held triggers, radial motion, disconnect and browser privacy',()=>{
 const fake={index:1,connected:true,mapping:'standard',buttons:Array.from({length:16},()=>({pressed:false})),axes:[.009,.116,.04,.068]}
 const read=readPad(()=>[null,fake])
 assert.equal(read().active,false)
 fake.axes[1]=-1;fake.buttons[7].value=.98
 fake.buttons[0].pressed=true
 const p=read()
 assert.ok(p.sprint&&p.jump&&p.vault&&p.z>.99)
 assert.equal(read().jump,false)
 assert.equal(read().vault,true)
 fake.connected=false;assert.equal(read(),undefined)
 fake.connected=true;assert.equal(read().jump,true)
 fake.mapping='';assert.equal(read(),undefined)
 assert.equal(readPad(()=>{throw Error('disabled')})(),undefined)
 assert.deepEqual(axisPair(NaN,0),[0,0])
 const [x,y]=axisPair(.96,.96)
 assert.ok(Math.abs(Math.hypot(x,y)-1)<1e-7)
})
test('All pause buttons are reachable with two-column navigation',()=>{
 const seen=new Set([0])
 let n=0
 for(let i=0;i<8;i++){
   n=cursor(n,15,1,0)
   seen.add(n);seen.add(cursor(n,15,0,1))
 }
 assert.equal(seen.size,15)
 assert.equal(cursor(14,15,1,0),0)
 assert.equal(cursor(0,15,-1,0),14)
})
const map=createMap()
test('Frost height matches the surface query, including collars and bare sections',()=>{
 let banks=0,bare=0
 for(const b of map.colliders){
    const p=b.tube
    if(!p)continue
    for(let j=1;j<199;j++){
      const v=p.a+(p.b-p.a)*j/199
      for(const s of [-.743,-.41,0,.37,.684]){
        const a=p.c+p.r*s
        const [x,z]=p.along==='x'?[v,a]:[a,v]
        const q=pipeProfile(p,v,s,true)
        const y=roofY(b,x,z),axis=pipeHeight(p,v)
        assert.ok(y>=axis+q-1e-7)
        assert.ok(y>=axis+p.r*Math.sqrt(1-s*s)-1e-7)
        if(q>p.r+.03){banks++;assert.ok(Math.abs(y-q-axis)<1e-7)}
        if(q<p.r-.01)bare++
      }
    }
 }
 assert.ok(banks>5&&bare>80)
 assert.ok(spanY-trackAt(rails[1],spanZ).y>1.05)
})
test('A continuous held jump lands at the pass with different rates and key timing',()=>{
 for(const hz of [15,21,27,30,35,40,60,72,85,90,120,165,240])for(const wait of [0,.03,.13,.27,.45,.7,.87,.99,1.24]){
   const events=[]
   const r=new Explorer(map,type=>events.push(type))
   r.reset(home)
   for(let i=0;i<hz*10;i++){
      const start=Math.round(wait*hz)
      if(i===start)r.jump()
      r.step(1/hz,{z:1,vault:i>=start})
      if(r.room&&r.ground)break
   }
   assert.equal(r.surface,'prep','hz='+hz+' wait='+wait)
   assert.equal(r.room,'kitchen')
   assert.ok(Math.abs(r.pos.x)<.1&&r.pos.z>3.69&&r.pos.z<4.21)
   assert.equal(events.filter(x=>x==='catch').length,1)
 }
})
test('Holding jump leaves the direction under player control',()=>{
 const r=new Explorer(map)
 r.reset(home);r.jump()
 for(let i=0;i<90;i++)r.step(1/60,{x:i>40?1:0,z:i<=40?1:0,vault:true})
 assert.ok(r.pos.x>1.8&&r.pos.z>77)
 assert.equal(r.rope,null)
})

test('The two terraces meet the gallery, and the assisted hop clears the drain with a short arc',()=>{
 const ridge=map.colliders.find(b=>b.drift==='ridge')
 for(const [j,z] of [[4,passage.s],[3,passage.n]]){
    const b=map.block(0,j)
    assert.ok(Math.abs(z-(j===4?b.n:b.s))<1e-9)
    assert.ok(Math.abs(roofY(b,0,z)-roofY(ridge,0,z))<1e-9)
 }
 const pipe=pipes.find(p=>p.c===crossTube)
 assert.ok(pipe)
 for(const hz of [15,20,24,30,40,60,75,90,120,144,240]){
   const r=new Explorer(map)
   r.reset(home);r.jump()
   let first=0,land=0,high=0,clearance=0
   for(let i=1;i<3*hz;i++){
      const old={...r.pos}
      r.step(1/hz,{z:1,vault:true})
      const {pos:p,ground}=r
      if(p.z<60)break
      if(!first&&!ground)first=i/hz
      if(first&&!land&&ground)land=i/hz
      if(p.z<crossTube&&old.z>=crossTube){
         const t=(old.z-crossTube)/(old.z-p.z)
         clearance=old.y+(p.y-old.y)*t-supportOf(pipe,0,crossTube)
      }
      if(p.z>passage.n)high=Math.max(high,p.y-passageY(p.z))
   }
   assert.ok(first>=1.69&&first<=1.77&&land>=2.16&&land<=2.23)
   assert.ok(clearance>.08&&clearance<.103)
   assert.ok(high>.231&&high<.26)
 }
})


test('The east slope links the upper run to the terrace in both directions',()=>{
 const r=new Explorer(map),b=map.block(0,3)
 for(const hz of [30,60,90,120])for(const z of [54,56,59.26,60.55,62.79,65.17]){
    for(const direction of [1,-1]){
       const x=direction>0?1.061:3.816
       r.reset({x,z,y:roofY(b,x,z),yaw:0,pitch:0})
       let crossed=false
       for(let j=0;j<hz;j++){
          r.step(1/hz,{x:direction})
          assert.ok(r.ground&&!r.walling)
          assert.ok(Math.abs(r.pos.y-roofY(b,r.pos.x,z))<.00001)
          if(direction*r.pos.x>=(direction>0?3.667:-1.054)){crossed=true;break}
       }
       assert.ok(crossed)
    }
 }
})
