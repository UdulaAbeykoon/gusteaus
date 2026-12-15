import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {visitChef,meeting} from '../src/paris/atlas/brigade.js'
import {specials} from '../src/paris/cuisine/tickets.js'
import {kitchen} from '../src/paris/house/layout.js'
const map=createMap(),r=new Explorer(map),{interaction:h,chef:q,cooking:c}=r
const tick=(s,input={},rate=60)=>{
 for(let i=0;i<Math.round(s*rate);i++)r.step(1/rate,input)
}
test('Portraits lead to normal reachable interactions and release the lens on the first step',()=>{
 for(const [name,type] of [['colette','lesson'],['skinner','chives'],['horst','pot']]){
    r.warp('kitchen')
    assert.ok(visitChef(r,name))
    assert.equal(h.prompt.type,type)
    tick(1.86)
    assert.equal(h.prompt.type,type)
    assert.equal(r.introduction.name,name)
    assert.equal(r.introduction.weight,1)
    assert.equal(r.ground,true)
    tick(.071,{x:-.3})
    assert.ok(r.introduction.weight<1)
    tick(.61)
    assert.equal(r.introduction,null)
    visitChef(r,name)
    r.manual=3;tick(.28)
    assert.equal(r.introduction,null)
    visitChef(r,name)
    r.warp('serviceCart')
    assert.equal(r.introduction,null)
 }
})
test('Leave a lesson mid-cut, play tug of war and return for the slice',()=>{
 for(const rate of [24,30,60,90,120,144]){
    r.warp('kitchen')
    c.tickets.pin=specials[3]
    visitChef(r,'colette')
    assert.equal(h.use(r),true)
    tick(2.48,{use:true},rate)
    assert.equal(h.mushrooms.cuts,1)
    assert.equal(h.mushrooms.weight,1)
    visitChef(r,'skinner')
    assert.equal(h.mushrooms.weight,0)
    assert.ok(h.mushrooms.active)
    tick(.29,{},rate)
    assert.equal(h.use(r),true)
    tick(.73,{},rate)
    assert.equal(h.balance.kind,'chives')
    assert.equal(r.introduction,null)
    visitChef(r,'horst')
    assert.equal(h.balance,null)
    tick(.13,{},rate)
    assert.equal(h.use(r),true)
    tick(3.594,{},rate)
    assert.equal(h.prompt.type,'paddle')
    visitChef(r,'colette')
    tick(.253,{},rate)
    assert.equal(h.mushrooms.ready,true)
    assert.equal(h.prompt.type,'taste')
    assert.equal(h.use(r,true),true)
    tick(1.3,{},rate)
    const piece=h.provision
    assert.match(piece.source,/^champignon-/)
    assert.equal(meeting(r,'linguini'),kitchen)
    assert.equal(visitChef(r,'linguini'),true)
    assert.equal(q.mode,'lift')
    tick(2.603,{},rate)
    assert.equal(q.mode,'cook')
    assert.equal(h.provision,piece)
    assert.equal(c.tickets.pin,specials[3])
 }
})
test('Returning to the chef follows his last position, including the dining room',()=>{
 for(const [x,z,a] of [[-10.48,0,1],[-14,.35,1],[-19.6,-.33,0],[-25,.16,.37],[-8.43,.03,-1]]){
    r.warp('kitchen')
    Object.assign(q,{x,z,a});q.place(q)
    visitChef(r,'colette')
    assert.ok(visitChef(r,'linguini'))
    assert.equal(q.mode,'lift')
    tick(2.68)
    assert.equal(q.mode,'cook')
    assert.equal(r.room,'dining')
    assert.ok(Math.hypot(q.x-x,q.z-z)<.02)
 }
})
test('A second visit during the climb or at a stove keeps the existing work',()=>{
 r.warp('kitchen')
 visitChef(r,'linguini')
 tick(.811)
 const age=q.age
 visitChef(r,'linguini')
 assert.equal(q.age,age)
 tick(2.33)
 assert.ok(c.open(r))
 tick(1.21)
 const active=c.active
 assert.equal(active.type,'prep')
 visitChef(r,'linguini')
 assert.equal(c.active,active)
 assert.equal(q.mode,'cook')
})

