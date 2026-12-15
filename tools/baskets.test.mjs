import test from 'node:test'
import assert from 'node:assert/strict'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base} from '../src/paris/house/layout.js'
import {reactions} from '../src/paris/cuisine/attention.js'
import {springAt,tipBasket,fruitLook} from '../src/paris/cuisine/basket.js'

const events=[],map=createMap(),r=new Explorer(map,(kind,detail)=>events.push([kind,detail]))
const h=r.interaction,d=h.dynamics
const all=[...d.baskets.values()].flat()
const tick=(seconds,input={},hz=60)=>{
 for(let i=0;i<Math.round(seconds*hz);i++)r.step(1/hz,input)
}
const visit=()=>{
 r.warp('kitchen');r.clock=0;events.length=0
 tick(64/60,{x:1});tick(20/60)
 assert.equal(h.prompt.kind,'basket')
 return h.prompt.roll.fruit
}
test('The first basket offers both a bite and a roll without two hits on the same fruit',()=>{
 const item=visit()
 assert.equal(h.prompt.label,'Roll out a tomato')
 assert.equal(h.prompt.extra.label,'Taste tomato')
 assert.equal(h.use(r,true),true);tick(2.1)
 assert.equal(events.filter(([type])=>type==='taste').length,1)
 assert.equal(h.prompt.roll.fruit,item)
 assert.ok(all.every(v=>v.stowed))
 assert.equal(h.use(r),true)
 for(let i=0;i<9;i++){tick(1/60);h.use(r)}
 assert.ok(item.stowed)
 tick(.116)
 assert.equal(events.filter(([type])=>type==='rollOut').length,1)
 assert.equal(all.filter(v=>!v.stowed).length,1)
 assert.equal(item.moves,1)
 assert.ok(item.body.velocity.x>1)
 tick(.107)
 assert.equal(item.body.collisionFilterMask,-1)
 assert.ok(item.b.top-base>1.116)
 assert.ok([...map.near(item.b.x,item.b.z)].includes(item.b))
})
test('When the fruit lands on the tiles the rat can taste it and roll it again',()=>{
 const item=visit()
 assert.ok(h.use(r));tick(8.167)
 const {x,z}=item.b
 assert.ok(Math.abs(item.b.y0-base)<.002)
 assert.equal(item.motion,0)
 assert.ok(item.shift>1)
 r.reset({x:x+.129,y:base,z,yaw:-1.57,pitch:.193},true)
 tick(.21)
 assert.equal(h.prompt.item,item)
 assert.equal(h.prompt.extra.label,'Taste tomato')
 assert.ok(h.use(r,true));tick(2.08)
 assert.equal(h.prompt.item,item)
 assert.ok(h.use(r));tick(.23)
 assert.equal(item.moves,2)
 assert.ok(item.b.x<x-.105)
})
test('Each basket lets go of four distinct tomatoes at different frame rates',()=>{
 r.warp('kitchen')
 const rates=[30,60,144]
 assert.equal(d.baskets.size,3)
 events.length=0
 for(const [key,items] of d.baskets){
    const b=map.colliders.find(v=>v.prop?.key===key)
    const hz=rates.shift()
    r.reset({x:b.x,y:b.top,z:b.z,yaw:0,facing:1.47,pitch:.31},true)
    tick(.38,{},hz)
    const batch=new Set()
    for(let i=0;i<4;i++){
       const {fruit,dx,dz}=h.prompt.roll
       assert.ok(items.includes(fruit)&&fruit.stowed)
       assert.ok(dx>.98&&Math.abs(dz)<.108)
       batch.add(fruit.spec.key)
       assert.ok(h.use(r))
       tick(.98,{},hz)
       assert.ok(fruit.moves>=1&&fruit.shift>.202)
       assert.equal(fruit.stowed,false)
       assert.equal(h.prompt.key,key)
    }
    assert.equal(batch.size,4)
    assert.equal(h.prompt.label,'Jostle basket')
    assert.ok(h.use(r));tick(1,{},hz)
    assert.ok(items.every(v=>Number.isFinite(v.b.top)&&v.b.y0>=base-.036))
 }
 assert.equal(events.filter(([type])=>type==='rollOut').length,12)
})
test('A dining room visit preserves a release and a fresh service restores the kitchen even in flight',()=>{
 const item=visit()
 h.use(r);tick(.33)
 assert.equal(item.stowed,false)
 r.warp('dining')
 tick(.9)
 assert.ok(item.shift>.418)
 assert.equal(item.stowed,false)
 for(const age of [.144,.244,.69,2.61]){
    visit()
    assert.ok(h.use(r));tick(age)
    r.warp('kitchen');tick(1.37)
    assert.ok(all.every(i=>i.stowed&&i.body===null&&!i.changed&&i.b.top<base))
    assert.equal(h.fixtures.events.size,0)
 }
})
test('The wicker settles and the camera follows the rolling fruit without reversing the viewing side',()=>{
 const item=visit()
 const roll=h.prompt.roll
 assert.ok(tipBasket(roll,springAt,.179).rz>.131)
 assert.equal(tipBasket(roll,1.425,.179).lift,0)
 h.use(r)
 for(let i=0;i<103;i++){
    tick(1/60)
    for(const portrait of [0,1]){
       const aim={angle:0,x:0,y:0,z:0,tilt:0,boom:1,extra:0}
       fruitLook(aim,r,{item,age:i/60,angle:1.61},portrait)
       assert.ok(Object.values(aim).every(Number.isFinite))
       assert.ok(Math.abs(aim.angle)<.29)
       assert.ok(aim.x>=0&&aim.x<.37)
       if(i===102)assert.equal(aim.boom,1)
    }
 }
})

test('The nearest cook follows the tomato and goes back to work',()=>{
 const item=visit()
 assert.ok(h.use(r))
 const cue=h.attention.rattle
 assert.equal(cue.track,item)
 tick(.34)
 const first=reactions(r)[1]
 tick(.482)
 const next=reactions(r)[1]
 assert.equal(next.kind,'rattle')
 assert.ok(next.gaze.x>first.gaze.x+.112)
 tick(2.48)
 assert.equal(reactions(r)[1],null)
})
