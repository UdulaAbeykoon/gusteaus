import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {portraits} from '../src/paris/cast/portraits.js'
import {portrait} from '../src/paris/cast/portrait.js'
import {sightline,vitality} from '../src/paris/cast/fixation.js'

test('Both eyes converge as the other actor moves closer',()=>{
 for(const a of portraits){
    const {eye:[x,y]}=a
    const centre=new Vector3(0,y,810)
    const p=sightline(a,centre)
    centre.z=247
    const near=sightline(a,centre)
    assert.ok(near.focus>p.focus)
    assert.ok(near.x===0&&near.y===0)
    const side=sightline(a,centre.clone().add(new Vector3(93,-86,0)))
    const other=sightline(a,centre.clone().add(new Vector3(-93,-86,0)))
    assert.ok(side.x>0&&side.y<0)
    assert.ok(Math.abs(side.x+other.x)<1e-9)
    assert.ok(Math.abs(side.focus-other.focus)<1e-9)
 }
})

test('All four eyes have a rounded centre with matching lid topology, even in motion',()=>{
 const n=new Vector3(),v=new Vector3(),a=new Vector3(),b=new Vector3()
 for(const [k,design] of portraits.entries()){
    const face=portrait({light:m=>m},k,k===0?.88:.737)
    const eye=face.root.getObjectByName('Regard')
    const lid=face.root.getObjectByName('Paupières')
    const [X,Y,W]=design.eye
    const p=eye.geometry.attributes.position
    const normal=eye.geometry.attributes.normal
    let nearest=Infinity
    for(let i=0;i<p.count;i++){
       const d=Math.hypot(p.getX(i)-X,p.getY(i)-Y)/W
       if(d<nearest){nearest=d;n.fromBufferAttribute(normal,i)}
    }
    assert.ok(nearest<.081)
    assert.ok(n.z>(k<2?.93:.87),design.name+' optical axis')
    for(let i=0;i<210;i++){
       const t=i/60,body=Math.sin(t*17)
       const pose={x:Math.sin(4*t)*.47,y:.389*Math.cos(t*3),blink:Math.max(0,body)**11,
          joy:.5+.5*Math.cos(t*5),surprise:.5+.5*Math.sin(t*5),squint:.298*Math.abs(body)}
       face.emote(t,pose)
       face.follow(v.set(137*Math.sin(t*4),133+168*Math.cos(t),361+176*Math.sin(t*2)),Math.abs(Math.sin(t*7)))
       const w=eye.morphTargetInfluences
       assert.ok(w.every(Number.isFinite)&&w.every(x=>x>=-1e-8&&x<=1))
       assert.ok(w.reduce((a,b)=>a+b,0)<=1+1e-9)
       assert.deepEqual(w,lid.morphTargetInfluences)
       assert.ok(face.gaze.value.lengthSq()<.84)
       const j=Math.floor(p.count*.231)
       eye.getVertexPosition(j,a)
       face.emote(t,pose)
       face.follow(v,Math.abs(Math.sin(t*7)))
       eye.getVertexPosition(j,b)
       assert.ok(b.distanceTo(a)<1e-8)
    }
 }
})


import {passenger} from '../src/paris/cast/performance.js'

test('The gasp relaxes the dimples and moves the chin with the lower lip',()=>{
 for(const i of [0,1,2,3]){
   const {root,emote}=portrait({light:m=>m},i,.66)
   const jaw=root.getObjectByName('Visage'),mouth=root.getObjectByName('Bouche')
   const brows=root.getObjectByName('Sourcils'),hair=root.getObjectByName('Favoris')
   const chin=new Vector3(),after=new Vector3()
   jaw.getVertexPosition(0,chin)
   emote(0,{gasp:1,joy:1,talk:.67,quirk:1})
   jaw.getVertexPosition(0,after)
   assert.ok(after.y<chin.y-3)
   assert.ok(brows.morphTargetInfluences[1]>brows.morphTargetInfluences[0])
   for(let k=0;k<300;k++){
      const t=k/60
      const q={age:t%2.5,mode:t<2.5?'lift':'lower'}
      const v=passenger(q,1)
      const laugh=.5+.5*Math.sin(t*9)
      emote(t,{joy:laugh,study:1-laugh,talk:.5+.5*Math.sin(t*13),surprise:1-laugh,...v})
      const w=jaw.morphTargetInfluences
      assert.deepEqual(w,mouth.morphTargetInfluences)
      assert.ok(w.reduce((x,y)=>x+y,0)<1.00001)
      if(i===2)assert.deepEqual(w,hair.morphTargetInfluences)
   }
   for(const item of [mouth,jaw,brows,root.getObjectByName('Paupières')]){
      for(const attr of item.geometry.morphAttributes.normal){
         assert.ok(attr.array.every(Number.isFinite))
      }
   }
 }
})

