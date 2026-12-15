import test from 'node:test'
import assert from 'node:assert/strict'
import {Ray,Vector3,PerspectiveCamera} from 'three'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base} from '../src/paris/house/layout.js'
import {burners} from '../src/paris/cuisine/stations.js'
import {counterPointer,counterHit,cylinderDepth,looseDepth} from '../src/paris/cuisine/counterPointer.js'
const r=new Explorer(createMap(),()=>{}),h=r.interaction
const ray=(x,y,z,a=0,b=0,c=-1)=>new Ray(new Vector3(x,y,z),new Vector3(a,b,c).normalize())
const tick=n=>{for(let i=0;i<n;i++)r.step(1/60,{})}
function start(x,y,z){
 r.warp('kitchen')
 r.reset({x,y:base+y,z,facing:0,yaw:0,pitch:.05},true)
 tick(21)
}
const engine=(x,y,z)=>{
 const cam=new PerspectiveCamera(59,1.5,.01,62)
 cam.position.set(x+.064,base+y+.137,z+.341)
 cam.lookAt(x,base+y,z);cam.updateMatrixWorld()
 return {subject:()=>({cam})}
}
globalThis.innerWidth=1200;globalThis.innerHeight=800
const tap={button:0,clientX:600,clientY:400,pointerId:7,pointerType:'mouse',type:'pointerup'}
test('A shallow pan can be hit from above or on its wall',()=>{
 const at=r=>cylinderDepth(r,0,0,0,1,.25)
 assert.equal(at(ray(0,0,2)),1)
 assert.equal(at(ray(.4,3,0,0,-1,0)),2.75)
 assert.equal(at(ray(1.1,3,0,0,-1,0)),Infinity)
 assert.equal(at(ray(0,0,2,0,0,1)),Infinity)
 assert.equal(at(ray(0,-.26,2)),Infinity)
 assert.equal(at(ray(0,0,0)),0)
})
const second='cruet:-13260,9100,32590'
function wine(){
 start(-1.266,.91,3.488)
 return engine(-1.326,1.146,3.259)
}
test('Selecting the second wine bottle leaves the nearest keyboard prompt in place',()=>{
 const e=wine()
 const before=h.prompt,chosen=counterHit(r,e,tap)
 assert.equal(chosen.key,second)
 assert.equal(h.prompt,before);assert.notEqual(before.key,chosen.key)
 assert.ok(h.use(r,false,chosen));assert.equal(h.current.key,second)
 tick(96)
 const item=chosen.item,b=item.body
 assert.ok(b)
 const cork=b.quaternion.vmult(item.parts.at(-1)[1]).vadd(b.position)
 assert.ok(looseDepth(ray(cork.x,base+cork.y+.236,cork.z,0,-1,0),item)<.241)
 assert.equal(looseDepth(ray(cork.x+.51,base+cork.y+.236,cork.z,0,-1,0),item),Infinity)
})
test('An old tap cannot act on a different object or switch to a bite after moving',()=>{
 const e=wine(),chosen=counterHit(r,e,tap)
 start(-.175,.91,3.591)
 assert.equal(h.use(r,false,chosen),false)
 assert.equal(h.current,null)
 const fruit=counterHit(r,engine(-.29,.942,3.482),tap)
 assert.equal(fruit?.extra?.title.name,'Lemon')
 h.recent.set(fruit.extra.key,h.elapsed)
 assert.equal(h.use(r,true,fruit),false)
 assert.equal(h.current,null)
})
test('Tapping a pot hops in. Holding on the soup takes one sip, even when released late',()=>{
 const b=burners[0],e=engine(b.x,b.y,b.z)
 start(b.x,.918,b.z+.382)
 let n=0
 const hand=counterPointer(r,(alt,action)=>{assert.ok(h.use(r,alt,action));n++})
 assert.ok(hand.press(tap,e));assert.equal(hand.move({...tap,clientX:620}),false)
 hand.release(tap);assert.equal(n,0)
 assert.ok(hand.press(tap,e));hand.release();assert.equal(n,0)
 assert.ok(hand.press(tap,e));hand.input(.13);hand.release(tap)
 assert.equal(h.current.type,'pot')
 tick(65)
 assert.equal(r.broth.inside,b)
 assert.ok(hand.press(tap,e))
 hand.input(.36);assert.equal(n,1)
 hand.input(.05);assert.equal(n,2)
 assert.equal(h.current.crumb.kind,'broth')
 tick(136);hand.release(tap);assert.equal(n,2)
 assert.equal(h.current,null)
})
test('Chosen slice stays associated with the correct plate during a carry and throw',()=>{
 r.warp('kitchen');tick(12)
 const target=h.select(r,o=>o.key==='main-27'?1:-1)
 assert.equal(target.food,2)
 assert.ok(h.use(r,true,target))
 tick(79);assert.equal(h.provision.plate.index,27)
 const b=burners[0]
 r.reset({x:b.x,y:base+.918,z:b.z+.384,facing:0,yaw:0,pitch:.328},true)
 tick(12)
 const e=engine(b.x,b.y,b.z)
 const chosen=counterHit(r,e,tap)
 assert.equal(chosen?.type,'pitch')
 assert.ok(h.use(r,false,chosen))
 tick(90)
 assert.equal(r.cooking.pans[b.i].pieces.at(-1).food,2)
})
