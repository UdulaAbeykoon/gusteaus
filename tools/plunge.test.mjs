import test from 'node:test'
import assert from 'node:assert/strict'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base} from '../src/paris/house/layout.js'
import {deep,canDive} from '../src/paris/cuisine/plunge.js'
import {simmering} from '../src/paris/cuisine/stock.js'

const events=[]
const r=new Explorer(createMap(),(type,payload)=>events.push({type,payload}))
const {broth:b,interaction:h}=r
const deepPots=simmering.filter(deep)
const rates=[24,30,48,60,72,90,120,144]
let hz=60
function step(sec,input={}){
 for(let n=0;n<Math.round(sec*hz);n++)r.step(1/hz,input)
}
function float(s){
 r.reset({x:s.x,y:base+s.y+.168,z:s.z,yaw:.12,pitch:.27,facing:3.51})
 r.ground=false
 step(1)
 assert.equal(b.inside,s)
 assert.ok(canDive(r))
}
function dive(s){
 float(s)
 step(1.48,{sniff:true})
 assert.equal(b.dive.p,1)
 assert.equal(b.dive.site,s)
 assert.equal(h.prompt.type,'spin')
}
test('Swim and turn below the two deep stockpots and return to the same surface',()=>{
 assert.deepEqual(deepPots.map(s=>s.i),[0,4])
 for(const rate of rates)for(const s of deepPots){
    hz=rate;dive(s)
    const d=b.dive
    assert.ok(h.use(r))
    assert.ok(!h.use(r))
    let spread=0
    for(let n=0;n<4*hz;n++){
       const a=2.74*n/hz
       r.step(1/hz,{x:Math.cos(a),z:Math.sin(a),sprint:true})
       const rad=Math.hypot(d.x,d.z)
       assert.ok(rad<.067)
       spread=Math.max(spread,rad)
       assert.ok(r.pos.y>base+s.rim-s.height+.035)
       assert.ok(r.pos.y<base+s.y-.123)
       assert.equal(r.supportBlock.vessel,s)
       assert.equal(b.inside,s)
    }
    assert.ok(spread>.061)
    assert.ok(d.spin>1)
    step(1.12,{sniff:true})
    assert.equal(b.dive,null)
    assert.equal(b.inside,s)
    assert.equal(h.prompt?.type,'paddle')
    assert.ok(h.use(r,true))
    step(1)
    assert.ok(h.current.tasted)
 }
})
test('Retrieve individual ingredients in both pots. A bite removes that particular piece',()=>{
 const seen=new Set()
 for(const s of deepPots){
    hz=60;dive(s)
    step(.27)
    const ids=new Set()
    for(let j=0;j<9;j++){
       const a=(j+.46)*Math.PI*2/9
       step(.4,{x:Math.sin(a),z:Math.cos(a)})
       for(let k=0;k<110&&!h.prompt?.extra;k++)step(1/60,{x:Math.sin(a+.077*k),z:Math.cos(a+.077*k)})
       assert.ok(h.prompt?.extra)
       const {food}=h.prompt.extra
       assert.ok(!h.recent.has(food.key))
       seen.add(food.id);ids.add(food.key)
       events.length=0
       assert.ok(h.use(r,true))
       assert.equal(b.dive.snack.f,food)
       step(1.62)
       assert.equal(b.dive.snack,null)
       assert.equal(events.filter(e=>e.type==='taste').length,1)
       assert.ok(h.recent.has(food.key))
    }
    assert.ok(ids.size>=8)
 }
 assert.equal(seen.size,6)
})
test('Jump at any point in the dive, including with a slice in both paws',()=>{
 for(const rate of rates)for(const time of [.05,.532,1.176]){
    hz=rate;float(deepPots[1])
    step(time,{sniff:true})
    if(time>1)assert.ok(h.use(r,true))
    r.jump()
    let left=0
    while(b.dive&&left++<2*hz)r.step(1/hz,{})
    step(.121)
    assert.equal(b.dive,null)
    assert.equal(b.inside,null)
    assert.ok(!r.ground&&r.vel.y>0)
 }
})
test('Changing rooms clears the underwater controls and keeps the pot contents',()=>{
 hz=60
 dive(deepPots[0]);r.cooking.pans[0].types.push(4)
 h.use(r,true)
 step(.5)
 r.warp('dining')
 step(.33)
 assert.equal(r.room,'dining')
 assert.equal(b.dive,null)
 assert.ok(!canDive(r))
 assert.deepEqual(r.cooking.pans[0].types,[4])
})

