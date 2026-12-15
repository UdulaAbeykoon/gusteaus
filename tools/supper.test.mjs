import test from 'node:test'
import assert from 'node:assert/strict'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base} from '../src/paris/house/layout.js'
import {attention,respond} from '../src/paris/house/attention.js'
import {gesture} from '../src/paris/house/conversation.js'
import {dinnerPlaces} from '../src/paris/cuisine/tables.js'
import {mouthful} from '../src/paris/cuisine/mouthful.js'
import {brothColor} from '../src/paris/cuisine/stock.js'
import {Color} from 'three'
const {cos,sin,PI}=Math
const map=createMap(),r=new Explorer(map),h=r.interaction
const tick=(n,input={},hz=60)=>{
 for(let i=0;i<n;i++)r.step(1/hz,input)
}
function plate(d,u=-.086,v=-.062){
 const {a,dx,dz}=d.seat
 r.reset({x:d.x+dz*u+dx*v,z:d.z-dx*u+dz*v,y:base+.815,yaw:PI-a+.5,pitch:.32})
 tick(33)
}
test('Every individual morsel on the dining tables can be taken from the plate',()=>{
 const shapes=new Set(),keys=new Set()
 for(const d of dinnerPlaces)for(const point of d.parts){
    assert.ok(!keys.has(point.key))
    keys.add(point.key)
    let found=false
    for(let j=0;j<24&&!found;j++){
       const a=j*2.4,l=.063+.319*(j%4)*.059
       r.reset({x:point.x+l*sin(a),z:point.z+l*cos(a),y:base+.81,yaw:-a,pitch:.2})
       tick(16)
       found=h.prompt?.key===point.key
    }
    assert.ok(found,point.key)
    assert.equal(h.prompt.guest,d.guest)
    assert.ok(h.use(r))
    const {crumb,aisle}=h.current
    assert.ok(Number.isFinite(aisle.heading+aisle.eye+aisle.face))
    shapes.add(crumb.kind)
    const geo=mouthful(crumb)
    geo.computeBoundingSphere()
    assert.ok(geo.boundingSphere.radius>0&&geo.boundingSphere.radius<2)
    tick(21)
    assert.equal(h.bites.length,0)
    tick(36)
    assert.ok(h.current.tasted)
    assert.equal(h.bites[0].key,point.key)
    tick(71)
    assert.ok(h.current.look>.92)
    assert.ok(Number.isFinite(r.facing))
    tick(58)
    assert.equal(h.current,null)
    assert.ok(h.recent.has(point.key))
    assert.notEqual(h.prompt?.key,point.key)
 }
 assert.equal(dinnerPlaces.length,22)
 assert.equal(keys.size,50)
 assert.equal(shapes.size,7)
})
test('A guest looks down, startles at a missing raspberry and lowers their glass',()=>{
 const d=dinnerPlaces.find(g=>g.guest==='arnaud')
 plate(d)
 const see=attention(d.seat,base),guest=d.seat.guest
 const pose=()=>respond(gesture(r.clock,guest),see(r.clock,r.pos,h.current))
 assert.equal(h.prompt.crumb.kind,'berry')
 assert.ok(h.use(r))
 tick(9)
 assert.ok(pose().notice>.7)
 tick(20)
 assert.ok(pose().blink>.93)
 tick(68)
 const smile=pose()
 assert.ok(smile.rest>.95&&smile.smile>.62)
 tick(94)
 assert.equal(pose().rest,0)
 assert.equal(h.bites.length,1)
 tick(13*30+16,{},30)
 assert.equal(h.bites.length,0)
 assert.equal(h.prompt?.crumb?.kind,'berry')
})
test('Dining is interruptible with movement before the bite or after taking it',()=>{
 const d=dinnerPlaces.find(g=>g.guest==='celine')
 for(const hz of [24,30,48,60,72,90,120,144]){
    for(const eat of [false,true]){
       plate(d)
       assert.ok(h.use(r))
       tick(Math.floor(hz*(eat?.46:.35)),{},hz)
       tick(1,{x:1},hz)
       assert.equal(h.current,null)
       assert.equal(h.bites.length,Number(eat))
       assert.ok(r.speed>0)
    }
 }
})
test('Climb from the aisle to the menu, read both leaves, return to the table',()=>{
 r.warp('dining')
 tick(9,{z:1});tick(132,{x:1})
 r.jump();tick(33,{vault:true,x:1});tick(36)
 assert.equal(h.prompt?.reader,'iris')
 assert.ok(h.use(r))
 const start={...r.pos,yaw:r.yaw,pitch:r.pitch,zoom:r.zoom}
 tick(48)
 for(const x of [-1,1]){
    tick(20,{x})
    assert.equal(h.current.pan,x)
    assert.ok(Math.hypot(start.x-r.pos.x,start.z-r.pos.z)<.001)
 }
 r.yaw-=.117;r.pitch+=.126;r.zoom*=.72
 tick(1)
 assert.ok(h.current.zoom<.79&&h.current.pan<1)
 assert.equal(r.yaw,start.yaw)
 assert.equal(r.pitch,start.pitch)
 assert.equal(r.zoom,start.zoom)
 assert.ok(h.use(r))
 assert.equal(h.current,null)
 tick(13)
 assert.equal(h.prompt.type,'menu')
})
test('Both places at each menu lead to the printed copy. It closes on walking or jumping',()=>{
 const readers=new Set()
 for(const d of dinnerPlaces.filter(g=>g.reader)){
    plate(d)
    assert.ok(h.use(r))
    const id=h.current.reader
    assert.equal(id,d.reader)
    const chair=dinnerPlaces.find(g=>g.guest===id).seat
    readers.add(id)
    const see=attention(chair,base)
    tick(36)
    assert.equal(see(r.clock,r.pos,h.current).share,1)
    if(d.guest===id)r.jump()
    tick(3,{z:d.guest===id?0:1})
    assert.equal(h.current,null)
 }
 assert.deepEqual([...readers].sort(),['aline','business-woman','iris'])
})
test('A reserved place has no phantom food. Its taste matches the last served dish',()=>{
 const d=dinnerPlaces.find(d=>d.order)
 plate(d)
 assert.equal(h.prompt,null)
 const orders=r.cooking.orders
 const meal={type:'meal',title:'Soupe',types:[2,1],pan:4,spice:2}
 orders.served=meal;orders.arrival=3
 tick(4)
 assert.equal(h.prompt.title.name,'Soupe')
 assert.equal(h.prompt.crumb.color,brothColor(new Color(),meal).getHex())
 assert.ok(h.use(r));tick(186)
 assert.equal(h.bites.length,1)
 assert.equal(h.prompt,null)
 orders.served={type:'meal',title:'Ratatouille',types:[0,2,5],course:'confit',fan:[2,0,5]}
 orders.arrival=7
 tick(6)
 assert.equal(h.prompt.food,5)
 assert.equal(h.prompt.title.name,'Ratatouille')
 assert.ok(h.use(r));tick(32)
 assert.equal(orders.served.sampled,true)
})
