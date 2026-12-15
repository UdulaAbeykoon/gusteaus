import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer,inside} from '../src/paris/movement.js'
import {createMap,roofY} from '../src/paris/map.js'
import {apartment} from '../src/paris/roofplan.js'
const map=createMap(),b=map.attic.body
test('Walk up the window-side apartment from the street roof, through either dormer or between them',()=>{
 const block=map.block(0,-1)
 for(const rate of [24,30,60,75,120,144])for(const sprint of [false,true])for(const j of [-1,0,1]){
    const r=new Explorer(map)
    r.reset({x:b.x+j*b.w*.239,y:block.top,z:b.s+1.91,pitch:.06,yaw:0})
    let entered=false,crest=false
    for(let i=0;i<rate*3;i++){
      r.step(1/rate,{z:1,sprint})
      const {x,z,y}=r.pos
      if(inside(x,z,b)){
         entered=true
         assert.ok(y+.002>=roofY(b,x,z),'player went under the slates at '+[rate,sprint,j,i])
         if(y>=apartment.h-.001&&r.ground&&roofY(b,x,z)===apartment.h){crest=true;break}
      }
    }
    assert.ok(entered&&crest,'no transfer at '+[rate,sprint,j])
 }
})
test('A jump into the pitched part of a mansard lands on the slates',()=>{
 for(const h of [0,.1,.23,.82,1.54])for(const rate of [24,30,60,120,165]){
    const r=new Explorer(map)
    r.reset({x:b.x,y:b.top+h,z:b.s+.204,pitch:0,yaw:0})
    r.vel.z=-7;r.vel.y=1.73;r.ground=false
    let landed=false
    for(let i=0;i<rate*.44;i++){
       r.step(1/rate,{z:1,sprint:true})
       const {x,y,z}=r.pos
       if(!inside(x,z,b))continue
       assert.ok(y+.001>=roofY(b,x,z),'sweep failed '+[rate,h,i])
       if(r.ground)landed=true
    }
    assert.ok(landed)
 }
})
test('Movement along a steep roof respects stride speed in three dimensions',()=>{
 for(const rate of [30,60,120]){
    const r=new Explorer(map)
    const z=b.s-.029
    r.reset({x:b.x,y:roofY(b,b.x,z),z,pitch:0,yaw:0})
    for(let j=0;j<rate*.54;j++){
      const last={...r.pos}
      r.step(1/rate,{z:1})
      const {x,y,z}=r.pos
      assert.ok(Math.hypot(x-last.x,y-last.y,z-last.z)*rate<4.336)
      assert.ok(Math.abs(y-roofY(b,x,z))<1e-5)
    }
 }
})

