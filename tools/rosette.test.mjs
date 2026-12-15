import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {burners} from '../src/paris/cuisine/stations.js'
import {covers} from '../src/paris/cuisine/tableside.js'
import {Orders} from '../src/paris/cuisine/orders.js'
import {drawingPoint,brushUp,drawingRadius,drawingLimit} from '../src/paris/cuisine/rosette.js'
import {floatMarks} from '../src/paris/cuisine/dressage.js'
import {manualWork} from '../src/paris/cuisine/workMotion.js'
import {Vector3} from 'three'
const cues=[]
const map=createMap(),r=new Explorer(map,(type,detail)=>cues.push(type))
const {cooking:c,chef:q}=r
const rates=[24,30,60,90,120,144]
let hz=60
const tick=(t,input={})=>{for(let i=0;i<Math.round(t*hz);i++)r.step(1/hz,input)}
function ready(rate,index=1,spice=1){
 hz=rate
 r.warp('kitchen')
 q.board(r)
 tick(2.86)
 Object.assign(q,burners[index].stand)
 q.place(q);tick(.211)
 assert.ok(c.open(r))
 tick(.85)
 assert.equal(c.state,'stir')
 c.change(spice)
 tick(3.491,{use:true})
 assert.equal(c.progress,1)
 assert.equal(c.state,'stir')
 tick(.11)
 cues.length=0
}
function pipe(rate=60,index=1,spice=1){
 ready(rate,index,spice)
 tick(.526,{use:true});tick(2.721)
 assert.equal(c.state,'pipe')
 assert.equal(c.carry.spice,spice)
 assert.ok(!c.piping.art.dots.length)
 return c.piping
}
test('Pressing Finish still serves the regular garnish. Holding it again invites a handmade one',()=>{
 for(const hz of rates){
    ready(hz)
    tick(.192,{use:true});tick(2.902)
    assert.equal(c.state,'free')
    assert.ok(c.carry&&!c.carry.art)
    assert.deepEqual(cues.filter(x=>x==='plate'||x==='season'),['season','plate'])
    ready(hz)
    tick(3.583,{vault:true})
    assert.equal(c.state,'pipe')
    assert.equal(c.carry.art.dots.length,0)
    tick(.137);tick(.15,{vault:true});tick(1.161)
    assert.equal(c.state,'free')
    assert.ok(!c.carry.art)
    assert.equal(cues.filter(x=>x==='plate').length,1)
 }
})
test('Stick directions draw in the same frame at all five stoves and the chef keeps the dish on stepping away',()=>{
 for(const site of burners){
    const p=pipe(60,site.i,site.i%4)
    tick(.257,{x:1});tick(.37,{z:1});tick(.334,{x:-1})
    assert.ok(p.x<0&&p.z<-.03)
    const count=p.art.dots.length
    tick(.24)
    assert.ok(count>24&&p.art.dots.length===count)
    assert.equal(c.taste(r),true)
    assert.equal(p.art.dots.length,0)
    tick(.253,{x:-1});tick(.219,{z:-1});tick(.213)
    const act=manualWork(q,c,r.clock)
    assert.equal(act.tool.kind,'sauce')
    assert.ok(Math.abs(act.tool.pos.x-act.bowl.pos.x-p.x)<1e-6)
    assert.ok(Math.abs(act.tool.pos.z-act.bowl.pos.z-p.z)<1e-6)
    c.cancel()
    assert.equal(c.state,'free')
    assert.ok(c.plating&&!c.carry.art)
    assert.ok(!c.piping&&!c.custom)
 }
})
test('Joining sparse screen events by path length prevents gaps at low frame rates and phantom lines on a lifted finger',()=>{
 let prior
 for(const rate of rates){
    const p=pipe(rate)
    const segment=(a,b)=>{
       p.live=true
       for(const [i,[x,z]] of [a,b].entries())drawingPoint(p,x,z,!i)
       brushUp(p)
    }
    segment([-.064,0],[.065,.028])
    segment([-.057,.013],[.056,.011])
    tick(.973)
    assert.equal(p.queue.length,0)
    const dots=p.art.dots
    assert.ok(dots.length>142)
    assert.deepEqual([...new Set(dots.map(v=>v.line))],[1,2])
    for(const [i,v] of dots.entries()){
       if(i&&dots[i-1].line===v.line)
          assert.ok(Math.abs(Math.hypot(v.x-dots[i-1].x,v.z-dots[i-1].z)-.00163)<1e-6)
       if(prior)assert.ok(Math.hypot(v.x-prior[i].x,v.z-prior[i].z)<1e-6)
    }
    prior=dots
    c.open(r);tick(1.173)
    assert.equal(c.state,'free')
    assert.equal(c.carry.art,p.art)
 }
})
test('Fast scribbles stay inside the lip. A reset does not keep the last drawing or a pending stroke',()=>{
 const p=pipe()
 for(let i=0;i<450;i++)drawingPoint(p,i%2?1:-1,1,i===0)
 for(const v of p.queue)assert.ok(Math.hypot(v.x,v.z)<drawingRadius+.00001)
 assert.ok(p.queue.length<=362)
 tick(4.72)
 assert.equal(p.art.dots.length,drawingLimit)
 brushUp(p,true)
 assert.equal(p.queue.length,0)
 r.warp('kitchen')
 assert.ok(!c.piping&&!c.gesture&&!c.carry)
})
test('A quick tap on the bowl leaves a single dot and Finish keeps it even if the spoon is still travelling',()=>{
 const p=pipe()
 drawingPoint(p,.073,0,true)
 brushUp(p)
 c.open(r)
 tick(1.37)
 assert.deepEqual(c.carry.art.dots,[{x:.073,z:0,line:1}])
 assert.equal(cues.filter(x=>x==='plate').length,1)
})
test('A passing spoon moves nearby garnish, then releases it without changing the order',()=>{
 const path=[{x:.012,z:.008,line:1},{x:-.056,z:-.048,line:2}]
 const tip={x:0,z:0,y:.006}
 const marks=[]
 assert.equal(floatMarks(path,tip,marks),marks)
 assert.ok(marks[0].x>path[0].x&&marks[0].z>path[0].z&&marks[0].y>0)
 assert.ok(marks[0].y<.0012)
 assert.deepEqual(marks[1],{...path[1],y:0})
 assert.deepEqual(path[0],{x:.012,z:.008,line:1})
 for(const y of [.045,.096,.113])assert.equal(floatMarks(path,{...tip,y},marks),path)
 assert.equal(floatMarks(path,{...tip,x:.122,z:-.08},marks),path)
})
test('The guest sees the design upright after direct or waiter service. A second plate cannot overwrite the first one',()=>{
 const ledger=new Orders()
 for(const site of covers){
    const p=pipe()
    tick(.167,{x:.67,z:-.4});tick(.113)
    c.open(r);tick(1.31)
    const plate={...c.carry,at:ledger.queue.at(-1)?.end||0}
    const trip=ledger.send(plate,site)
    ledger.advance(trip.pickup+.111)
    assert.equal(ledger.hands.art,p.art)
    ledger.advance(trip.drop+.469)
    assert.equal(ledger.atSeat(site.guest).served.art,p.art)
    assert.equal(plate.turn,site.seat.a)
    Object.assign(q,site.stand);q.place(q);tick(.104)
    assert.ok(c.open(r))
    tick(c.paces+1.215)
    const last=manualWork(q,c,r.clock)
    if(last.bowl){
       const forward=new Vector3(0,0,1).applyQuaternion(last.bowl.q).applyAxisAngle(new Vector3(0,1,0),q.a)
       assert.ok(Math.abs(forward.x-site.seat.dx)+Math.abs(forward.z-site.seat.dz)<.013)
    }
    tick(.23)
    assert.equal(c.state,'thanks')
    assert.equal(c.last.turn,site.seat.a)
    assert.equal(c.last.art,p.art)
 }
 const distinct=new Set(covers.map(s=>ledger.atSeat(s.guest).served.art))
 assert.equal(distinct.size,covers.length)
})
