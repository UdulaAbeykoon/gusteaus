import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {base,work} from '../src/paris/house/layout.js'
import {canScoop,heightOf,pourAt} from '../src/paris/cuisine/ramekins.js'
import {fillSurface} from '../src/paris/cuisine/coulis.js'
const {sin,cos,hypot,abs,PI}=Math
const events=[],r=new Explorer(createMap(),(type,info)=>events.push({type,info}))
const h=r.interaction,d=h.dynamics
const bowls=[...d.items.values()].filter(i=>i.filling)
const cream=bowls.find(i=>i.spec.x===.72),red=bowls.find(i=>i.spec.x===-.856)
const small=bowls.find(i=>i.spec.x===-.681)
const near=(a,b)=>assert.ok(abs(a-b)<.0000001,a+' vs '+b)
function balance(i){
 const {filling:f,stream:s}=i
 let mass=f.volume+f.served
 if(s){
    for(const p of s.pools)mass+=p.load
    for(const p of s.drops)mass+=p.flow
 }
 near(mass,1)
 assert.ok(f.volume>=0&&f.volume<=1)
}
let hz=60
function tick(sec,input={},watch){
 for(let i=0;i<Math.round(sec*hz);i++){
    r.step(1/hz,input)
    if(watch)balance(watch)
 }
}
function atCup(i,a=0){
 const s=i.spec
 hz=60
 r.warp('kitchen')
 r.reset({x:s.x-.178*sin(a),y:base+s.y,z:s.z+.178*cos(a),yaw:a,pitch:.243,facing:a},true)
 tick(.267)
 events.length=0
 return h.select(r,t=>t.key===s.key?0:-1)
}
test('All sixteen bowls have their own fill, working rims and a solid stance on the shelf or counter',()=>{
 assert.equal(bowls.length,16)
 assert.equal(bowls.filter(i=>i.filling.kind==='cream').length,2)
 assert.equal(new Set(bowls.map(i=>i.filling)).size,16)
 for(const i of bowls){
    const choice=atCup(i)
    assert.equal(choice.item,i)
    assert.ok(canScoop(i))
    assert.equal(choice.extra.crumb.kind,i.filling.kind)
    assert.ok(h.use(r,false,choice))
    assert.ok(h.current.push)
    tick(2.6,{},i)
    assert.equal(i.moves,1)
    assert.ok(i.filling.volume<1)
    assert.equal(i.filling.served,0)
    for(const p of i.stream.pools)assert.equal(p.liquid,i.filling.kind)
 }
})
test('From the starting plate walk right, dip, taste and rock the cream with a conserved pour at six frame rates',()=>{
 for(hz of [24,30,60,90,120,144]){
    r.warp('kitchen')
    tick(.3);tick(.5,{x:1});tick(.317)
    assert.equal(h.prompt.item,cream)
    assert.ok(h.use(r,true))
    tick(.3)
    near(cream.filling.volume,1)
    assert.equal(h.residue.cream,0)
    tick(.2)
    assert.equal(h.bites.length,1)
    assert.ok(cream.filling.bite)
    assert.ok(hypot(cream.filling.x,cream.filling.z)>.004)
    tick(1.619)
    assert.equal(h.residue.coulis,0)
    assert.ok(h.residue.cream>.94)
    assert.ok(!cream.filling.bite&&!cream.stream)
    near(cream.filling.served,.031*(.081/cream.r)**3)
    balance(cream)
    assert.ok(h.use(r))
    assert.ok(h.current.push)
    tick(.39)
    assert.ok(!cream.stream)
    tick(.24,{},cream)
    assert.ok(cream.stream.drops.length>0)
    assert.ok(cream.filling.volume<.957)
    const q=pourAt(cream,d)
    assert.ok(Number.isFinite(q.x+q.y+q.z))
    tick(2.5,{},cream)
    assert.ok(cream.filling.volume>.79&&cream.filling.volume<.85)
    assert.equal(cream.stream.drops.length,0)
    assert.ok(cream.stream.ended&&!d.active)
    assert.equal(d.pouring.size+d.rocking.size,0)
    assert.ok(events.some(e=>e.type==='splash'))
 }
})
test('Red and white smudges and matching pawprints persist until a wash or a fresh service',()=>{
 for(const i of [cream,red]){
    const mark=i===cream?'cream':'coulis'
    assert.ok(h.use(r,true,atCup(i,PI)))
    tick(1.111)
    near(h.residue[mark],1)
    tick(1.8)
    assert.ok(h.residue[mark]>.85&&h.residue[mark]<.99)
    const clean={...r,interaction:{...h,fixtures:{...h.fixtures,washing:true}}}
    for(let k=0;k<28;k++)h.residue.advance(clean,1/60)
    assert.equal(h.residue[mark],0)
    assert.ok(h.use(r,false,atCup(i,PI)))
    tick(2.5)
    const s=i.spill
    r.reset({x:s.x,y:base+s.y,z:s.z,yaw:PI/2,pitch:.78,facing:PI/2},true)
    tick(.35);tick(.717,{z:1})
    assert.ok(h.residue.traces.length)
    assert.ok(h.residue.traces.every(o=>o.kind===i.filling.kind))
    r.warp('kitchen')
    assert.equal(h.residue.traces.length,0)
    assert.equal(d.puddles.length,0)
 }
})
test('The free surface moves with the bowl, depresses locally under a paw, and stays inside the lip',()=>{
 const target=atCup(red)
 const {x,y,z}=red.spec,site={x,y,z,r:red.r}
 const sample=()=>{
    const points=[]
    fillSurface({setXYZ:(i,X,Y,Z)=>points.push([X,Y,Z])},0,site,red)
    assert.ok(points.every(([u,v,w])=>hypot(u-x,w-z)<site.r&&v>y&&v<y+.877*site.r))
    return points
 }
 const fresh=sample()
 near(fresh[0][1],y+.86*red.r*heightOf(red.filling))
 assert.ok(h.use(r,true,target))
 tick(25/60)
 const dipped=sample()
 assert.ok(dipped.some((p,i)=>p[1]<fresh[i][1]-.005))
 tick(2)
 assert.ok(!red.filling.bite)
 assert.ok(sample()[0][1]<fresh[0][1])
})
test('A spill on the counter edge splits between worktop and floor. A hard shove empties the smallest bowl',()=>{
 atCup(cream,PI);d.init()
 cream.body.position.z=work.z+work.d/2-cream.r
 cream.body.aabbNeedsUpdate=true;d.sync(cream)
 assert.ok(d.nudge(cream,0,1,1.09,true,.759*cream.h+.002))
 tick(2.9,{},cream)
 assert.ok(cream.stream.pools.some(p=>p.y===0&&p.load>0))
 assert.ok(cream.stream.pools.some(p=>abs(p.y-work.h)<.001&&p.load>0))
 atCup(small)
 assert.ok(d.nudge(small,0,-1,1.35,true,.759*small.h+.002))
 tick(2.5,{},small)
 near(small.filling.volume,0)
 assert.ok(!canScoop(small))
 assert.ok(small.stream.ended)
})
test('Backing away before the dip and resetting mid-pour leave no stale drops or tastes',()=>{
 assert.ok(h.use(r,true,atCup(red)))
 tick(.23);tick(.1,{x:1})
 assert.ok(!h.current&&!red.filling.bite)
 near(red.filling.volume,1)
 assert.equal(h.bites.length,0)
 assert.ok(h.use(r,false,atCup(red)))
 tick(.62)
 assert.ok(d.pouring.size&&d.rocking.size)
 r.warp('kitchen')
 assert.ok(!red.stream&&!red.spill&&!d.pouring.size&&!d.rocking.size&&!d.puddles.length)
 tick(.64)
 for(const i of bowls){
    near(i.filling.volume,1)
    assert.equal(i.filling.x+i.filling.z+i.filling.served,0)
 }
})
