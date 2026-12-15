import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makePorter} from './porter-rig.mjs'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base,seats,tables} from '../src/paris/house/layout.js'
import {atBeat,routeAt,serviceStep,serviceCycle} from '../src/paris/house/promenade.js'
import {aisle} from '../src/paris/house/aisle.js'
import {attention,presentation} from '../src/paris/house/attention.js'

const man=await makePorter()
function world(){
 const map=createMap(),r=new Explorer(map),server=aisle(man,map)
 map.house.crossing=server.advance;map.house.clearLane=server.clear
 map.house.serviceFrame=()=>man.frame
 const start=(q,x,z,h=0,yaw=-Math.PI/2)=>{
    r.clock=atBeat(q);r.reset({x,y:base+h,z,yaw,pitch:-.29});server.advance(r)
 }
 return {r,start}
}
const tickRates=[24,60,90,144]
test('service loop has continuous positions, grounded soles and no teleport on the last step',()=>{
 for(let q=0;q<=86;q+=.0625){
    const t=atBeat(q),a=serviceStep(t),b=serviceStep(t+serviceCycle)
    // The chest sway stays on the live clock even during the two
    // stationary turns. Compare the path and the foot marks directly.
    const A=routeAt(a.q),B=routeAt(b.q)
    assert.ok(Math.hypot(A.x-B.x,A.z-B.z)<1e-9)
    assert.ok(a.feet.every((f,i)=>Math.hypot(f.x-b.feet[i].x,f.z-b.feet[i].z)<1e-9))
    assert.ok(Math.min(a.feet[0].air,a.feet[1].air)<1e-6)
    assert.ok(Math.abs(a.yaw-b.yaw)<1e-8)
    const next=serviceStep(t+.002)
    for(const [j,k] of a.feet.entries()){
       const u=next.feet[j]
       assert.ok(Math.hypot(u.x-k.x,u.z-k.z)<.011)
    }
 }
})
test('a stationary rat is seen, the waiter pauses in double support, then continues past',()=>{
 const {r,start}=world()
 for(const rate of tickRates){
   start(6,-11,-.324)
   for(let i=0;i<rate*2;i++)r.step(1/rate,{})
   const stopped=man.frame
   assert.ok(stopped.waiting&&stopped.notice>.91)
   assert.equal(stopped.pace,0)
   assert.ok(stopped.feet.every(f=>f.air<1e-6))
   for(let i=0;i<rate*2;i++)r.step(1/rate,{})
   assert.equal(man.frame.q,stopped.q)
   assert.deepEqual([r.pos.x,r.pos.y,r.pos.z],[-11,base,-.324])
   for(let i=0;i<rate*2.8;i++)r.step(1/rate,i<rate*.51?{x:1}:{})
   assert.ok(!man.frame.waiting&&man.frame.x<r.pos.x-.7)
 }
})
test('the two guests follow the plate and still notice a visitor at either place setting',()=>{
 const frame=man.place(atBeat(36))
 for(const seat of seats(tables[12]).filter(c=>c.guest)){
    const see=attention(seat,base)
    const map=p=>({...presentation(seat,see(p.t,p),frame)})
    const dish=map({t:1,x:-11,y:base,z:0})
    assert.ok(dish.focus>.75&&dish.eyes>.91)
    assert.ok(Math.sign(dish.yaw)===(seat.guest.chair===1?1:-1))
    const guest=map({t:2,x:seat.x-seat.dx*.61,y:base+.9,z:seat.z-seat.dz*.61})
    assert.ok(guest.eyes>.94&&Math.abs(guest.yaw)<.096&&guest.pitch>.31)
 }
})
for(const [name,q,duration] of [['salver',36,4],['cloche',40.41,41]]){
 test('chair jump, '+name+' contact through service, safe departure into the aisle',()=>{
   const {r,start}=world()
   const {x,z}=seats(tables[12])[0]
   for(const rate of tickRates){
      start(q,x,z,.469,Math.PI/2)
      r.jump()
      let far=-22
      for(let i=0;i<rate*duration;i++){
         r.step(1/rate,i<Math.round(rate*.4)?{z:1}:{})
         if(i<rate*.59)continue
         const b=r.supportBlock
         assert.ok(r.ground&&b?.kind===name,'left '+name+' at '+i+'/'+rate)
         assert.ok(Math.abs(r.pos.y-b.heightAt(r.pos.x,r.pos.z))<.0001)
         far=Math.max(far,r.pos.x)
      }
      if(name==='cloche')assert.ok(far>-6.4&&r.pos.x< -21.1)
      assert.ok(man.frame.waiting)
      assert.equal(man.frame.lid,Number(name==='salver'))
      r.jump()
      for(let i=0;i<rate*1.2;i++)r.step(1/rate,{x:1})
      assert.ok(r.ground&&r.surface==='tile'&&!man.frame.waiting)
   }
 })
}

test('Only the uncovered tray offers a taste while the player is aboard',()=>{
 const {r,start}=world(),{x,z}=seats(tables[12])[0]
 for(const rate of [24,30,48,60,72,90,120,144]){
   for(const q of [36,40.41]){
      start(q,x,z,.469,Math.PI/2)
      r.jump()
      for(let i=0;i<rate*.86;i++)r.step(1/rate,i<Math.round(rate*.4)?{z:1}:{})
      const open=q===36
      const act=r.interaction
      assert.equal(r.surface,open?'salver':'cloche')
      assert.equal(!!act.prompt,open)
      assert.equal(act.use(r),open)
      if(!open)continue
      assert.equal(act.current.key,'entremets')
      for(let i=0;i<rate*2;i++){
         r.step(1/rate,{})
         assert.equal(r.surface,'salver')
         if(act.current?.t<.51){
            const cake=act.current.pastry
            assert.ok(Math.abs(cake.top-base-.017-act.current.y)<.00001)
         }
      }
      assert.equal(act.bites.length,1)
      assert.equal(act.prompt,null)
      r.jump()
      for(let i=0;i<rate*1.2;i++)r.step(1/rate,{x:1})
      assert.ok(r.ground&&r.surface==='tile')
   }
 }
})
