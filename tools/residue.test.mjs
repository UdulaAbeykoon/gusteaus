import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {base} from '../src/paris/house/layout.js'
import {atSpill,poolSize,maxTraces} from '../src/paris/cuisine/residue.js'

const map=createMap(),r=new Explorer(map),h=r.interaction,marks=h.residue
let hz=60
const tick=(n,input={})=>{for(let i=0;i<Math.round(n*hz/60);i++)r.step(1/hz,input)}
function start(x,y,z,yaw,keep=false){
 r.reset({x,y:base+y,z,yaw,pitch:.136},keep)
 tick(17)
}
function dusty(){
 start(1.316,.91,3.226,.412)
 assert.equal(h.prompt.type,'flour')
 assert.ok(h.use(r));tick(72)
 assert.ok(marks.dust>.914)
 assert.ok(marks.feet.every(f=>f.kind==='flour'))
}
test('The red tracks on the prep counter start at the broken outline of the spill and fade',()=>{
 for(hz of [24,30,48,60,72,90,120,144]){
    start(-.961,.91,3.39,-1.31)
    assert.equal(h.prompt.type,'nudge')
    h.use(r);tick(165)
    const bottle=h.dynamics.puddles[0]
    assert.equal(bottle.spill.liquid,'wine')
    const s=poolSize(bottle,h.dynamics,r.clock)
    assert.ok(atSpill(s.x,s.y,s.z,s))
    assert.ok(!atSpill(s.x,s.y+.15,s.z,s))
    assert.ok(!atSpill(s.x+.27,s.y,s.z,s))
    assert.equal(marks.wine,0)
    tick(39,{z:1});tick(22)
    assert.ok(marks.wine>.81)
    tick(51,{z:-1});tick(8)
    assert.ok(marks.traces.length>=3&&marks.traces.length<=maxTraces)
    for(const p of marks.traces){
       assert.equal(p.kind,'wine')
       assert.ok(p.alpha>.08&&p.alpha<=1)
       assert.ok(Math.abs(p.y-base-.911)<.002)
       assert.ok(Number.isFinite(p.a+p.x+p.z))
    }
    tick(19*60)
    assert.equal(marks.traces.length,0)
    assert.equal(marks.wine,0)
 }
 hz=60
})
test('A flour cloud leaves powder on individual pads until the rat uses the towel',()=>{
 dusty()
 tick(16,{z:-1});tick(30)
 assert.equal(h.prompt.kind,'towel')
 assert.ok(marks.traces.some(f=>f.fore)&&marks.traces.some(f=>!f.fore))
 assert.ok(h.use(r))
 tick(31)
 assert.ok(marks.wipe&&marks.dust>0&&marks.dust<.46)
 tick(76)
 assert.ok(marks.feet.every(f=>!f.kind&&!f.load))
 assert.equal(marks.dust,0)
 assert.equal(marks.wipe,0)
 const list=marks.traces.slice()
 assert.ok(list.length>1)
 r.warp('dining')
 assert.deepEqual(marks.traces,list)
 r.warp('kitchen')
 assert.equal(marks.traces.length,0)
 assert.equal(h.dynamics.puddles.length,0)
})
test('Wash flour away at the running tap. Water leaves short lived prints',()=>{
 dusty()
 start(1.279,.939,-6.134,.13,true)
 assert.equal(h.prompt.type,'tap')
 assert.ok(h.use(r));tick(51)
 start(1.396,.939,-6.285,-1.17,true)
 tick(36)
 assert.ok(marks.bath>.7)
 assert.equal(marks.dust,0)
 assert.ok(marks.feet.every(f=>f.kind==='water'))
 tick(45,{x:-1})
 assert.ok(marks.traces.some(f=>f.kind==='water'))
 assert.equal(marks.bath,0)
 tick(12*60)
 assert.ok(!marks.traces.some(f=>f.kind==='water'))
})
