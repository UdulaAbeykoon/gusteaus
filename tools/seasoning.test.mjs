// A provision is one physical slice. It may be in the mouth, airborne,
// or in one of the pots. Test the transitions at the actual input edges.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Color} from 'three'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {base} from '../src/paris/house/layout.js'
import {simmering,brothColor,ingredients} from '../src/paris/cuisine/stock.js'
import {burners,block,passBell,atStation,flavours,boardFoods,ready} from '../src/paris/cuisine/stations.js'
import {arcAt,hatRelease,ratRelease} from '../src/paris/cuisine/provisions.js'

const record=[],r=new Explorer(createMap(),(event,name)=>record.push([event,name]))
const {chef:q,cooking:c,broth,interaction:h}=r
const rates=[24,30,48,60,72,90,120,144]
const tint=dish=>brothColor(new Color(),dish).getHex()
let hz=60
function tick(seconds,input={}){
 for(let i=0;i<Math.round(seconds*hz);i++)r.step(1/hz,input)
}
function collect(){
 r.warp('kitchen')
 tick(.119);record.length=0
 assert.ok(h.prompt.extra.collect)
 assert.ok(h.use(r,true))
 tick(1.184)
 assert.equal(h.provision.food,1)
 assert.equal(h.provision.plate.side,'main')
 assert.equal(h.bites.length,1)
 assert.ok(h.bites[0].removed)
}
function aboard(){
 collect()
 assert.ok(q.board(r))
 tick(2.86)
 assert.equal(q.inControl,true)
 assert.equal(h.provision.food,1)
}
function atPot(p){
 const b=broth.pots.get(p)
 r.reset({x:p.x,y:b.top,z:p.z+.868*p.radius,yaw:0,pitch:.31,facing:0},true)
 tick(.111)
 assert.equal(h.prompt.type,'pitch')
 assert.equal(h.prompt.site,p)
 assert.ok(h.prompt.extra.fromMouth)
 assert.ok(h.use(r))
}
function firstStove(){
 tick(.946,{x:-1,z:1})
 tick(.417,{z:1})
 tick(.303)
 assert.equal(atStation(q),burners[1])
 assert.ok(c.open(r))
}
test('Take exactly one slice, jump with it, then eat it without taking another bite from the plate',()=>{
 for(hz of rates){
    collect()
    const piece=h.provision
    assert.equal(h.flight,null)
    r.jump();tick(.121)
    assert.equal(r.ground,false)
    assert.equal(h.provision,piece)
    tick(.842)
    assert.equal(r.ground,true)
    assert.ok(h.prompt.fromMouth)
    assert.ok(h.use(r))
    tick(.67)
    assert.equal(h.provision,piece)
    tick(1.312)
    assert.equal(h.provision,null)
    assert.equal(h.bites.length,1)
    assert.equal(record.filter(([k])=>k==='taste').length,1)
    assert.equal(record.filter(([k])=>k==='carry').length,1)
 }
})
test('Board servings cycle all six vegetables, one at a time',()=>{
 hz=60
 r.warp('kitchen')
 r.reset({x:block.x,y:base+block.y,z:block.z+.04,yaw:0,pitch:.27,facing:0},true)
 const tasted=[]
 for(let i=0;i<boardFoods;i++){
    tick(.14)
    assert.equal(h.prompt.key,'block')
    assert.equal(h.prompt.food,i)
    assert.equal(h.prompt.extra.food,i)
    assert.ok(h.use(r));tick(.285)
    assert.equal(c.selection,i)
    tick(1.742)
    tasted.push(h.bites.at(-1).food)
    assert.equal(c.selection,(i+1)%boardFoods)
 }
 assert.equal(c.selection,0)
 assert.deepEqual(tasted,[0,1,2,3,4,5])
 assert.equal(h.provision,null)
 assert.equal(h.prompt.extra.collect,true)
 assert.ok(h.use(r,true))
 tick(1.28)
 assert.equal(h.provision.food,0)
 assert.equal(c.selection,1)
})
test('Every soup accepts one piece and keeps its own colour, contents and splash, including covered shelf pots',()=>{
 hz=60
 for(const site of simmering){
    collect()
    const pot=c.pans[site.i],flow=broth.pans[site.i]
    const others=c.pans.map(tint)
    atPot(site)
    tick(ratRelease+.079)
    const f=h.flight
    assert.ok(f&&!f.fromHat)
    assert.equal(h.provision,null)
    assert.equal(f.site,site)
    const end=arcAt(f,f.source,f.duration)
    assert.ok(Math.abs(end.y-base-site.y)<1e-6)
    assert.ok(Math.hypot(end.x-site.x,end.z-site.z)<site.radius)
    tick(f.duration+.211)
    if(site.cover)assert.ok(flow.lid>.5)
    assert.equal(h.flight,null)
    assert.ok(flow.splash>pot.pieces[0].at-.02)
    assert.deepEqual(ingredients(pot),[1])
    assert.equal(tint(pot),tint({types:[1],batches:0,pan:site.i}))
    assert.ok(pot.pieces[0].rad<1)
    for(const other of c.pans)if(other!==pot){
       assert.equal(tint(other),others[other.id])
       assert.deepEqual(ingredients(other),[])
    }
    assert.equal(record.filter(([e])=>e==='added').length,1)
 }
})
test('Breaking away before or after a launch never duplicates or loses the slice',()=>{
 for(hz of [24,60,144])for(const after of [false,true]){
    collect()
    atPot(burners[0])
    tick(ratRelease+(after?.087:-.13))
    assert.equal(!!h.flight,after)
    r.jump();tick(.11)
    assert.equal(h.current,null)
    tick(1.227)
    assert.equal(h.flight,null)
    assert.equal(!!h.provision,!after)
    assert.deepEqual(ingredients(c.pans[0]),after?[1]:[])
    assert.equal(record.filter(([e])=>e==='flick').length,Number(after))
    r.warp('kitchen')
    assert.equal(h.provision,null)
    assert.ok(c.pans.every(p=>!p.pieces.length))
 }
})
test('A plate tomato climbs under the toque, lands in a real pot and arrives in a served bowl at eight frame rates',()=>{
 for(hz of rates){
    aboard()
    firstStove()
    tick(ready+hatRelease-.122)
    assert.equal(c.state,'offer')
    assert.equal(h.provision.food,1)
    tick(.231)
    assert.ok(h.flight?.fromHat)
    assert.ok(h.flight.source.y>base+1.89)
    assert.equal(h.provision,null)
    tick(1.39)
    assert.equal(c.state,'stir')
    assert.equal(h.flight,null)
    assert.deepEqual(ingredients(c.current),[1])
    tick(2.934,{use:true})
    assert.equal(c.progress,1)
    tick(.129,{x:1})
    assert.equal(c.spice,1)
    assert.ok(c.open(r));tick(3.11)
    assert.equal(c.carry.type,'meal')
    assert.deepEqual(c.carry.types,[1])
    assert.equal(c.carry.batches,0)
    assert.equal(c.carry.spice,1)
    assert.match(c.carry.title,/Tomato/i)
    assert.equal(tint(c.carry),tint(c.pans[1]))
    tick(.464,{z:-1});tick(2.92,{x:-1});tick(.15);tick(.572,{z:-1});tick(.225)
    assert.equal(atStation(q),passBell)
    assert.ok(c.open(r));tick(2.04)
    assert.equal(c.count,1)
    assert.equal(c.orders.counter,c.last)
    assert.deepEqual(c.last.types,[1])
    assert.equal(record.filter(([e])=>e==='added').length,1)
    assert.equal(record.filter(([e])=>e==='serve').length,1)
 }
})
test('The hat addition and chopped vegetables survive cancellation independently of each other',()=>{
 hz=60
 for(const phase of ['before','flight','pour','tipped']){
    aboard()
    assert.ok(c.open(r));tick(.611)
    tick(3.72,{use:true});tick(.231)
    assert.deepEqual(c.carry.types,[0])
    assert.equal(h.provision.food,1)
    firstStove()
    const when={before:ready+hatRelease-.19,flight:ready+hatRelease+.068,pour:ready+1.917,tipped:ready+2.593}
    tick(when[phase]);tick(.099,{dive:true});tick(1.098)
    assert.equal(c.active,null)
    const before=phase==='before',tipped=phase==='tipped'
    assert.equal(!!h.provision,before)
    assert.equal(h.flight,null)
    assert.equal(!!c.carry,!tipped)
    const pot=c.pans[1]
    assert.deepEqual(pot.types,tipped?[0]:[])
    assert.deepEqual(pot.pieces.map(p=>p.food),before?[]:[1])
    assert.ok(c.open(r));tick(4.58)
    assert.equal(c.state,'stir')
    assert.deepEqual(ingredients(c.current),[0,1])
    assert.equal(c.carry,null)
    assert.equal(h.provision,null)
    assert.equal(record.filter(([e])=>e==='flick').length,1)
    assert.equal(record.filter(([e])=>e==='pour').length,1)
 }
})
test('A lid opening under the rat preserves the wind-up. A real jump before release still cancels it',()=>{
 for(hz of [24,60,144])for(const site of simmering.filter(p=>p.cover)){
    const lid=broth.pots.get(site)
    for(const offset of [0,.53,.877]){
       collect()
       r.reset({x:site.x,y:lid.top,z:site.z+site.radius*offset,yaw:0,pitch:.267,facing:0},true)
       tick(.117)
       assert.equal(h.prompt.site,site)
       assert.ok(h.use(r))
       assert.equal(h.current.onLid,true)
       tick(1.688)
       assert.deepEqual(ingredients(c.pans[site.i]),[1])
       assert.equal(h.provision,null)
    }
    collect();atPot(site)
    tick(.084);r.jump();tick(.793)
    assert.equal(h.current,null)
    assert.equal(h.provision.food,1)
    assert.deepEqual(ingredients(c.pans[site.i]),[])
 }
})
