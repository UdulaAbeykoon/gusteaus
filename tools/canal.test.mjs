import test from 'node:test'
import assert from 'node:assert/strict'
import {createMap,roofY,district,river} from '../src/paris/map.js'
import {tread,steps,treadEdge,crown,going} from '../src/paris/canal.js'
import {Explorer} from '../src/paris/movement.js'
import {followArm} from '../src/paris/camera.js'
import {PerspectiveCamera,Vector3} from 'three'
const map=createMap()
test('Canal Saint-Martin has six walkways, two road bridges and two pivot spans',()=>{
 assert.equal(map.bridges.filter(q=>q.canal==='foot').length,6)
 assert.equal(map.bridges.filter(q=>q.canal==='stone').length,2)
 assert.equal(map.bridges.filter(q=>q.canal==='pivot').length,2)
 assert.equal(district(-10,river,crown),'Canal Saint-Martin')
 for(let j=0;j<steps;j++){
   const z=.5*(treadEdge(j)+treadEdge(j+1))
   assert.equal(tread(z),crown/steps*(j+1))
   assert.ok(treadEdge(j)-treadEdge(j+1)>.331)
 }
})
test('Run all ten canal crossings in both directions at 30, 60 and 120 Hz',()=>{
 const cam=new PerspectiveCamera(54,1.5,.02,200),target=new Vector3()
 let cases=0
 for(const b of map.bridges)for(const s of [-1,1])for(const fps of [30,60,120])for(const pace of ['walk','run','sprint']){
    const length=b.d*.5+.36,start=river+s*length
    const r=new Explorer(map),look=followArm(map)
    const y=r.support(b.x,.063,start).floor
    r.reset({x:b.x,y,z:start,yaw:s>0?0:Math.PI,pitch:.084})
    let top=0
    for(let i=0;i<fps*(pace==='walk'?71:12);i++){
       r.step(1/fps,{z:1,sprint:pace==='sprint',walk:pace==='walk'})
       const p=r.pos
       top=Math.max(top,p.y)
       assert.ok(r.ground&&!r.walling&&r.surface!=='car',JSON.stringify([b.x,i,p.z,p.y,r.surface,r.ground,r.walling]))
       if(fps===60){
          target.set(p.x,p.y+.146,p.z)
          const distance=look(cam,target,r,.076,.639,5,1/fps,false)
          assert.ok(distance>.137)
       }
       if((river-p.z)*s>length)break
    }
    assert.ok((river-r.pos.z)*s>length,[b.x,r.pos.z])
    assert.ok(Math.abs(top-roofY(b,b.x,b.z))<.005)
    cases++
 }
 assert.equal(cases,180)
})
