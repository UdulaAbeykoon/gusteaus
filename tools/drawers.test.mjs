import test from 'node:test'
import assert from 'node:assert/strict'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base} from '../src/paris/house/layout.js'
import {drawers} from '../src/paris/cuisine/fixtures.js'
import {flavourRack,local,here} from '../src/paris/cuisine/drawerUse.js'

const events=[]
const r=new Explorer(createMap(),(type,payload)=>events.push({type,payload}))
const h=r.interaction
const rates=[24,30,48,60,72,90,120,144]
function advance(frames,input={},hz=60){
 for(let n=0;n<Math.round(frames*hz/60);n++)r.step(1/hz,input)
}
// Reach every handle from the tile or counter, open, then jump in or
// back off the edge. Do not put the character in the drawer by hand.
function enter(s,hz=60){
 const {x,z,u,v}=s
 const lower=s.row<0,d=lower?.37:.029
 r.reset({x:x+d*u,z:z+d*v,y:base+(lower?0:.959),yaw:Math.atan2(-u,v),pitch:.12})
 advance(21,{},hz)
 assert.equal(h.prompt?.key,s.key)
 assert.ok(h.use(r))
 const q=h.fixtures.interactive.get(s.key)
 advance(58,{},hz)
 assert.ok(q.open)
 if(lower)r.jump()
 advance(lower?22:6,lower?{z:1,vault:true}:{z:-1},hz)
 advance(46,{},hz)
 assert.equal(r.supportBlock?.appliance,s.key)
 assert.equal(r.ground,true)
 assert.equal(h.prompt?.extra?.type,['spring','taste','nap'][s.contents])
 return q
}
test('Both rows can be reached and the secondary action matches the drawer contents',()=>{
 assert.equal(new Set(drawers.map(s=>s.key)).size,120)
 for(const hz of rates)for(const s of drawers)enter(s,hz)
})
test('All the spring spoons send the rat to a surface on the worktop',()=>{
 for(const s of drawers.filter(s=>s.contents===0)){
    for(const hz of rates){
       enter(s,hz)
       events.length=0
       assert.ok(h.use(r,true))
       advance(111,{},hz)
       assert.deepEqual(events.filter(e=>e.type==='twang').length,1)
       assert.equal(r.ground,true)
       assert.ok(r.pos.y>base+.9)
       assert.equal(h.current,null)
       assert.ok(!h.drawerView)
    }
 }
})
test('Taste from either row of jars, facing in from the opposite row',()=>{
 for(const s of drawers.filter(s=>s.contents===1)){
    enter(s)
    // Keep the positions of the real jars even in the narrowest drawers.
    for(const jar of flavourRack){
       const sign=jar.i>=4?-1:1
       const p=here(s,jar.x,.058,jar.z+sign*.121)
       const a=Math.atan2(-sign*s.u,sign*s.v)
       r.reset({...p,y:p.y+base,yaw:a,pitch:.2,facing:a},true)
       advance(19)
       assert.equal(h.prompt?.extra?.jar,jar)
       events.length=0
       assert.ok(h.use(r,true))
       advance(65)
       assert.ok(h.current.tasted)
       assert.ok(events.some(e=>e.type==='taste'&&e.payload.name===jar.name))
       advance(59)
       assert.equal(h.current,null)
    }
 }
})
test('The linen lifts and dries the rat. Peek, drift back off, then wake and close the drawer',()=>{
 for(const s of drawers.filter(s=>s.contents===2)){
    const q=enter(s)
    r.broth.wetness=1
    Object.assign(h.residue,{dust:1,wine:1,oil:1})
    assert.ok(h.use(r,true))
    advance(134)
    assert.equal(h.current.type,'nap')
    assert.equal(h.current.sleep,1)
    assert.equal(h.current.fold,1)
    assert.ok(Math.abs(local(s,r.pos).x-h.current.side*.127)<1e-6)
    assert.equal(r.broth.wetness+h.residue.dust+h.residue.wine+h.residue.oil,0)
    advance(35,{sniff:true})
    assert.ok(!h.current.sleep&&r.stand>.52)
    advance(62)
    assert.equal(h.current.sleep,1)
    assert.ok(h.use(r))
    advance(39)
    assert.equal(h.current,null)
    assert.equal(r.supportBlock,q.b)
    assert.ok(h.use(r))
    advance(90)
    assert.ok(!q.open&&q.f===0)
 }
})
test('Movement or jumping can interrupt a nap even as the towel unfolds',()=>{
 for(const n of [1,24,76,601]){
    for(const jump of [true,false]){
       enter(drawers[12])
       assert.ok(h.use(r,true))
       advance(n)
       if(jump)r.jump()
       advance(37,jump?{}:{x:1})
       assert.ok(!h.current)
       if(jump)assert.ok(!r.ground&&r.vel.y>0)
       else assert.ok(r.speed>.08)
    }
 }
})

