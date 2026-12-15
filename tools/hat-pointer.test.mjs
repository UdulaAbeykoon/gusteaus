import test from 'node:test'
import assert from 'node:assert/strict'
import {Ray,Vector3,Matrix4,PerspectiveCamera} from 'three'
import {hatPointer,inToque} from '../src/paris/cuisine/hatPointer.js'
import {hatBand,hatCrown} from '../src/paris/cast/toque.js'
const ray=(x,h,z=510,dx=0,dy=0,dz=-1)=>new Ray(new Vector3(x,h+hatBand,z),new Vector3(dx,dy,dz).normalize())
test('The crown, band and open lining respond to the pointer from either side',()=>{
 for(const y of [2,85,hatCrown-4]){
    assert.ok(inToque(ray(-61,y)))
    assert.ok(inToque(ray(71,y,-400,0,0,1)))
    assert.equal(inToque(ray(113,y)),false)
 }
 assert.equal(inToque(ray(0,-51)),false)
 assert.equal(inToque(ray(0,hatCrown+33)),false)
 assert.ok(inToque(ray(0,411,0,0,-1,0)))
 assert.equal(inToque(ray(0,411,0,0,1,0)),false)
 assert.equal(inToque(ray(89,74)),false)
 assert.ok(inToque(ray(89,74),19))
 assert.equal(inToque(ray(0,72,510,0,0,1)),false)
})
const event=(x=0,id=6)=>({button:0,clientX:innerWidth/2+x,clientY:innerHeight/2,pointerId:id,pointerType:'mouse',type:'pointerup'})
function setup(){
 globalThis.innerWidth=1000;globalThis.innerHeight=700
 const cam=new PerspectiveCamera(53,10/7,.1,100)
 cam.position.set(4,13.117,5)
 cam.updateMatrixWorld()
 const root={matrixWorld:new Matrix4().makeScale(.001,.001,.001).setPosition(4,12.8,4),visible:true}
 const engine={crew:{linguini:{face:{hat:{root}}}},subject:()=>({cam})}
 const chef={mode:'rat',near:()=>true,look:0,toggleInside(){this.inside=!this.inside}}
 const r={chef,ground:true,interaction:{},broth:{},cooking:{tickets:{}}}
 let calls=0
 const h=hatPointer(r,()=>{calls++;chef.mode='lift'})
 const start=()=>h.press(event(),engine)
 return {h,chef,r,start,calls:()=>calls}
}
test('A short tap boards once. A swipe or interrupted tap yields to the camera',()=>{
 const {h,start,calls,r}=setup()
 assert.ok(start());assert.equal(h.move(event(11)),false)
 h.release(event());assert.equal(calls(),0)
 assert.ok(start());h.release();assert.equal(calls(),0)
 assert.ok(start());r.ground=false;h.release(event());assert.equal(calls(),0)
 r.ground=true
 assert.ok(start());h.input(.13);h.release(event());h.release(event())
 assert.equal(calls(),1)
})
test('A long press stays in the palm, then peeks in control without toggling the view',()=>{
 const {h,start,calls,chef,r}=setup()
 assert.ok(start());h.input(.11);assert.equal(calls(),0)
 assert.equal(h.input(.12),'palm');assert.equal(h.input(.3),'palm')
 h.release(event());assert.equal(calls(),1);assert.equal(h.input(.1),undefined)
 Object.assign(chef,{mounted:true,inControl:true,mode:'cook'})
 assert.ok(start());h.release(event());assert.ok(chef.inside)
 assert.ok(start());assert.equal(h.input(.23),'peek')
 h.release(event());assert.ok(chef.inside)
 assert.ok(start());h.release(event());assert.ok(!chef.inside)
 r.cooking.tickets.open=true;assert.equal(start(),false)
 r.cooking.tickets.open=false;r.cooking.active=true;assert.equal(start(),false)
})
