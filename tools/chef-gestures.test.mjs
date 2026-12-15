import test from 'node:test'
import assert from 'node:assert/strict'
import {Ray,Vector3} from 'three'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {visitChef} from '../src/paris/atlas/brigade.js'
import {chefHit} from '../src/paris/cuisine/chefGestures.js'
import {base,chefs,fungus,pastry} from '../src/paris/house/layout.js'
import {chives,maple,warmer} from '../src/paris/house/mise.js'
import {capX,capZ} from '../src/paris/cuisine/champignons.js'
import {ladleMotion,pinMotion,potSeat} from '../src/paris/cuisine/utensils.js'
const r=new Explorer(createMap()),h=r.interaction
const tick=(n,input={})=>{for(let i=0;i<n;i++)r.step(1/60,input)}
const look=(x,y,z)=>chefHit(r,new Ray(new Vector3(x,y+.647,z),new Vector3(0,-1,0)))
const hit=({x,y,z})=>look(x,y,z)
const use=secondary=>assert.ok(h.use(r,secondary))
test('Colette’s board cues the active lesson and leaves the prepared caps available to taste',()=>{
 r.warp('kitchen')
 visitChef(r,'colette')
 const centre=()=>look(capX,base+fungus.y,capZ)
 const edge=()=>look(fungus.x-.138,base+fungus.y,fungus.z)
 assert.equal(centre(),'mushroom')
 assert.equal(edge(),undefined)
 use()
 tick(31)
 assert.equal(edge(),'slice')
 tick(352,{use:true})
 assert.ok(h.mushrooms.ready)
 assert.equal(centre(),undefined)
})
test('Both ends of the moving chives can be pulled until the stem breaks',()=>{
 r.warp('kitchen')
 visitChef(r,'skinner')
 const y=base+maple.h+warmer.h+.022
 assert.equal(look(chives.x-.127,y,chives.z+.064),'chives')
 assert.equal(look(chives.x-.273,y,chives.z-.148),undefined)
 use()
 tick(49)
 const ride=h.balance
 for(let i=0;i<60;i++){
    tick(1,{x:Math.sin(i*.184),use:true})
    const m=ride.motion
    for(const w of [0,.239,.639,.942])assert.equal(hit(m.centre.clone().lerp(m.hand,w)),'pull')
 }
 tick(61,{use:true})
 assert.ok(ride.won>0)
 assert.equal(hit(ride.motion.hand),undefined)
})
test('The offer follows the bowl and the handle, then returns to free look',()=>{
 r.warp('kitchen')
 visitChef(r,'horst')
 tick(7);use();tick(54)
 const spoon=()=>ladleMotion(r.clock,r.broth.pans[potSeat].swim)
 assert.equal(hit(spoon().seat),undefined)
 use();tick(51)
 assert.equal(h.ladleView,1)
 const probe=(motion,tag)=>{
    const {here:pt,shaft:s}=motion
    assert.equal(hit(motion.seat),tag)
    for(const t of [.01,.106,.217,.319,.386])
       assert.equal(look(chefs.elder.x-pt.x-s.x*t,base+pt.y+s.y*t,chefs.elder.z-pt.z-s.z*t),tag)
 }
 probe(spoon(),'ladle')
 use()
 for(let i=0;i<183;i++){
    tick(1,{x:Math.cos(i*.061),z:Math.sin(i*.175)})
    probe(h.balance.motion,'spoon')
 }
 assert.equal(h.ladleView,0)
 use(true)
 assert.ok(h.current.fromLadle)
 assert.equal(hit(h.balance.motion.seat),undefined)
 tick(124);use();tick(2)
 assert.equal(hit(h.balance.motion.seat),undefined)
})
test('The timber can be selected by its ends at every phase of the roll',()=>{
 r.reset({x:pastry.x,y:base+.91,z:pastry.z+.258,yaw:-.338,pitch:.358})
 tick(12)
 for(const tag of ['pin','roll']){
    if(tag==='roll')use(true)
    for(let i=0;i<180;i++){
       tick(1,tag==='pin'?{}:{x:Math.cos(i*.173),z:Math.sin(i*.109)})
       const m=h.balance?.motion||pinMotion(r.clock,r.clock-h.fixtures.flour)
       for(const u of [-.201,-.134,0,.114,.204]){
          assert.equal(look(pastry.x+u*Math.cos(m.yaw),base+m.y,m.z-u*Math.sin(m.yaw)),tag)
       }
       assert.equal(look(pastry.x+.328,base+m.y,m.z),undefined)
    }
 }
})
