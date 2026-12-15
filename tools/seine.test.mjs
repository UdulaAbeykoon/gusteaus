import test from 'node:test'
import assert from 'node:assert/strict'
import {createMap,roofY,district} from '../src/paris/map.js'
import {seine,rampLength,rampLevel,rampStep,quays,crossings,flight} from '../src/paris/seine.js'
import {Explorer} from '../src/paris/movement.js'
import {followArm} from '../src/paris/camera.js'
import {PerspectiveCamera,Vector3} from 'three'
const map=createMap(),eq=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,a+' differs from '+b)
test('Seine banks have clear sightlines and solid stair surfaces',()=>{
 const {bridges,ramps,pylons}=map.banks
 assert.equal(bridges.length,3)
 assert.equal(ramps.length,20)
 assert.equal(pylons.length,4)
 assert.deepEqual([bridges[0].w,bridges[0].d],[40,160])
 for(const b of map.colliders){
    if(!b.berth&&['building','car','chimney','tree','sidewalk','lantern','hedge'].includes(b.kind))
       assert.ok(b.n>=seine.z+seine.bank||b.s<=seine.z-seine.bank,b.kind+' over river '+[b.x,b.z])
 }
 for(const b of map.banks.ramps){
    const {a,z,c,sign}=b
    const steps=map.near(c,z).find(t=>t.ramp&&t.x===c)
    assert.ok(steps)
    for(let k=1;k<=flight.n;k++){
       const [d,h]=rampStep(k)
       eq(roofY(steps,a+sign*d,z),h)
       eq(rampLevel(d),h)
    }
 }
})
test('Ascend and descend all 20 stairways on foot and at a sprint without climbing or falling',()=>{
 for(const hz of [30,60,120])for(const dir of [1,-1])for(const {a,sign,z} of map.banks.ramps)for(const sprint of [false,true]){
   const v=sign*dir,start=dir>0?a:a+sign*rampLength
   const r=new Explorer(map)
   r.reset({x:start-.68*v,y:dir>0?seine.quay:0,z,yaw:v*Math.PI*.5,pitch:.141})
   let end=false,air=0,wall=0
   for(let i=0;i<8*hz;i++){
      r.step(1/hz,{z:1,sprint})
      if(!r.ground)air++
      if(r.walling)wall++
      if((r.pos.x-start)*v>rampLength+.436){end=true;break}
   }
   const facts=JSON.stringify({a,z,hz,sprint,dir,air,wall,surface:r.surface,at:r.pos})
   assert.ok(end&&air===0&&wall===0&&r.surface==='quay',facts)
   eq(r.pos.y,dir>0?0:seine.quay)
 }
})
test('The upper deck, underpass and lower paths all have independently usable clearance',()=>{
 const r=new Explorer(map)
 r.reset(quays);r.step(1/60)
 assert.equal(r.surface,'bridge');assert.equal(district(quays.x,quays.z,quays.y),'Pont Alexandre III')
 const look=followArm(map)
 const cam=new PerspectiveCamera(50,1.6,.02,500)
 for(const sign of [-1,1])for(const {x,w} of crossings){
    const yaw=Math.PI*.5,z=seine.z+sign*58.157
    r.reset({x:x-w*.5-2,y:seine.quay,z,yaw,pitch:.12})
    assert.equal(r.room,'')
    for(let i=0;i<7*60;i++){
       r.step(1/60,{z:1,sprint:true})
       assert.equal(r.surface,'quay')
       assert.ok(r.ground)
       const target=new Vector3(r.pos.x,r.pos.y+.193,r.pos.z)
       const reach=look(cam,target,r,.153,.71,4,1/60,true)
       assert.ok(reach>=.38&&cam.position.y<seine.quay+1.486)
       if(r.pos.x>=x+w/2+2.7)break
    }
    assert.ok(r.pos.x>x+w/2+2.7)
 }
})
test('A swim returns to the nearest dry quay with the same camera orientation',()=>{
 const results=[]
 const r=new Explorer(map,type=>results.push(type))
 const x=109,z=seine.z+seine.half
 r.reset({x,y:seine.quay,z:z+3,yaw:0,pitch:.063})
 for(let i=0;i<136&&!results.includes('water');i++)r.step(1/60,{z:1})
 assert.ok(results.includes('water'))
 r.step(1/60)
 eq(r.pos.y,seine.quay);eq(r.pos.x,x);eq(r.yaw,0);eq(r.pitch,.063)
 assert.ok(r.pos.z>z+.4&&r.pos.z<z+.536)
})
import {berth,launch} from '../src/paris/seine.js'
import {gangway,tide,offsetAt} from '../src/paris/mooring.js'
test('Board and leave the moving launch without a hop or an invisible obstruction',()=>{
   for(const dir of [1,-1])for(const time of [0,1.23,2.87,4.42,5.567,8.893,11.019,18.76])for(const sprint of [false,true]){
      const r=new Explorer(map)
      r.clock=time
      const x=berth.x+gangway.x,z=dir>0?berth.z:-274.3
      r.reset({x,z,y:dir>0?berth.y:seine.quay,deck:dir>0,pitch:.112,yaw:dir>0?Math.PI:0})
      const surfaces=new Set()
      for(let i=0;i<164;i++){
         r.step(1/60,{z:1,sprint})
         surfaces.add(r.surface)
         assert.ok(!r.walling&&r.ground,'dir '+dir+' at '+r.pos.z+' landed on '+r.surface)
         if((r.pos.z-z)*dir>6.576)break
      }
      assert.deepEqual([...surfaces],dir>0?['deck','gangway','quay']:['quay','gangway','deck'])
   }
})
test('A passenger on the bow stays on the moving planks and can run through both doors',()=>{
   const r=new Explorer(map)
   r.clock=1.34
   r.warp('launch')
   for(let i=0;i<1200;i++){
      r.step(1/60)
      assert.ok(r.ground&&r.surface==='deck')
      eq(r.pos.y,berth.y+offsetAt(map.ship.float,r.pos.x,r.pos.z),.0001)
   }
   for(let i=0;i<294;i++){
      r.step(1/60,{z:1})
      assert.ok(r.ground&&r.surface==='deck')
   }
   assert.ok(r.pos.x>berth.x+10)
})

import {onLine,offLine,lineHeight} from '../src/paris/mooring.js'
test('The two braided moorings are traversable at every water level in either direction',()=>{
 const samples=[]
 for(const b of map.ship.lines)for(const s of [1,-1])for(const fps of [30,60,120])for(const dt of [0,1.72,2.671,4.22,17.578])for(const sprint of [true,false]){
    const r=new Explorer(map),out=s===1
    r.clock=dt;tide(dt,b.berth)
    r.reset({x:out?b.x:b.endX,y:lineHeight(b,out?0:1),z:out?b.z:b.endZ,yaw:Math.atan2(b.ux*s,-b.uz*s),pitch:.121})
    let on=false,distance=0
    for(let i=0;i<fps*4.43;i++){
       r.step(1/fps,{z:1,sprint})
       if(r.surface==='line'){
          on=true
          const {x,y,z}=r.pos
          eq(y,lineHeight(b,onLine(b,x,z)),.00001)
          assert.ok(Math.abs(offLine(b,x,z))<.002)
       }
       distance=onLine(b,r.pos.x,r.pos.z)*b.length
       const context=JSON.stringify([b.length,s,fps,sprint,dt,r.surface,distance])
       assert.ok(r.ground&&!r.walling,context)
       if(on&&r.surface===(out?'cleat':'bollard'))break
       assert.ok(!on||r.surface==='line',context)
    }
    assert.ok(out?distance>b.length-.237:distance<.244)
    samples.push(distance)
 }
 assert.equal(samples.length,120)
})
