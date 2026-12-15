import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base,work} from '../src/paris/house/layout.js'
import {rounds} from '../src/paris/cuisine/rondelles.js'
import {portions} from '../src/paris/cuisine/interaction.js'
import {burners} from '../src/paris/cuisine/stations.js'
import {worktopAt,toCounter,startRun,approachStep} from '../src/paris/cuisine/reachAcross.js'
import {counterPointer} from '../src/paris/cuisine/counterPointer.js'
const {hypot,abs}=Math
const r=new Explorer(createMap(),()=>{}),h=r.interaction,d=h.dynamics
const props=[...d.items.values()].filter(i=>i.spec.y>.89&&i.spec.z>2.75&&i.spec.z<4.25&&abs(i.spec.x)<1.68&&!i.stowed)
  .map(item=>({x:item.b.x,z:item.b.z,key:item.spec.key,item}))
const wine=props.find(o=>o.x===.806),cream=props.find(o=>o.x===.72)
const carrots=rounds.map(round=>({...round,round}))
function ready(x=0,z=3.505,yaw=.044){
 r.warp('kitchen')
 if(x||z!==3.505)r.reset({x,y:base+work.h,z,yaw,facing:yaw,pitch:.346},true)
 r.yaw=yaw
 for(let i=0;i<16;i++)r.step(1/60)
}
function run(target,rate,secondary=false){
 const walk=startRun(r,target,secondary)
 let done=false
 assert.ok(walk)
 for(let j=0;j<rate*3;j++){
    const {x,y,z}=r.pos
    const travel=approachStep(r,walk,1/rate,(e,t)=>{
       assert.equal(e,secondary)
       assert.ok(r.ground)
       assert.ok(h.use(r,e,t),target.key)
       done=true
    })
    if(!travel)break
    r.step(1/rate,travel)
    assert.ok(hypot(r.pos.x-x,r.pos.z-z)<1.85/rate+.001)
    assert.ok(abs(r.pos.y-y)<.107&&r.pos.y>=base+work.h-.001)
 }
 assert.ok(done,'Did not arrive at '+target.key)
 return walk.t
}
test('A click from the starting plate can reach the wine, every carrot cut and both kinds of sauce at different frame rates',()=>{
 for(const rate of [24,30,60,90,144]){
    for(const spot of [...props,...carrots]){
       ready(0,3.505,rate*.189)
       const current=h.prompt,target=toCounter(r,worktopAt(r),spot)
       assert.equal(target?.key,spot.key)
       assert.equal(h.prompt,current)
       const extra=!!target.extra&&rate!==60
       assert.ok(run(target,rate,extra)<1.94)
       assert.equal(h.current?.key,extra?target.extra.key:spot.key)
       if(spot===wine)assert.ok(h.current.push)
    }
 }
})
test('Walk around a bowl and over the bevel to any of twenty-eight precisely chosen slices',()=>{
 for(const [x,z] of [[1.019,3.817],[-.185,3.219],[.233,3.942]])for(const o of portions){
    if(o.side!=='main'||hypot(o.x-x,o.z-z)<.27)continue
    ready(x,z,-1.48)
    const target=toCounter(r,worktopAt(r),o)
    assert.equal(target?.key,o.key)
    run(target,60,o.index%2===0)
    assert.equal(h.current.index,o.index)
    assert.equal(!!h.current.collect,o.index%2===0)
 }
})
test('Counter taps stop at the edge of the worktop and never operate a moved bottle',()=>{
 ready()
 const top=worktopAt(r)
 assert.ok(!toCounter(r,top,{x:burners[0].x,z:burners[0].z,site:burners[0]}))
 const low=[...d.items.values()].find(q=>q.filling&&q.spec.y<.31)
 assert.ok(!toCounter(r,top,{...low.spec,item:low}))
 const goal=toCounter(r,top,wine)
 const walk=startRun(r,goal,false)
 const step=()=>approachStep(r,walk,1/60,()=>assert.fail('unexpected click'))
 r.step(1/60,step())
 d.nudge(wine.item,1,0,.42)
 for(let i=0;i<4;i++)r.step(1/60)
 assert.equal(step(),undefined)
 assert.equal(h.current,null)
 ready()
 const another=toCounter(r,worktopAt(r),wine)
 r.pos.x+=.2
 assert.equal(startRun(r,another,false),undefined)
})
test('Taking control, pausing and jumping all stop a walk. A long press runs the original alternate action once',()=>{
 globalThis.innerWidth=1200;globalThis.innerHeight=800
 const p={clientX:600,clientY:400,pointerId:4,pointerType:'mouse',button:0,type:'pointerup'}
 const cam=new PerspectiveCamera(59,1.5,.01,62)
 cam.position.set(cream.x+.052,base+1.353,cream.z+.17)
 cam.lookAt(cream.x,base+.945,cream.z);cam.updateMatrixWorld()
 const engine={subject:()=>({cam})},used=[]
 const hand=counterPointer(r,(alt,t)=>{used.push(t.key);assert.ok(h.use(r,alt,t))})
 for(const action of ['turn','pause','walk','jump','taste']){
    ready()
    assert.ok(hand.press(p,engine))
    assert.equal(hand.preview().key,cream.key)
    for(let i=0;i<130;i++){
       hand.input(1/60)
       if(i===26){
          if(action==='turn')r.yaw+=.13
          if(action==='pause')hand.release()
          if(action==='jump')r.jump()
       }
       const dir=hand.steer(1/60,action==='walk'&&i===26)
       r.step(1/60,dir)
       if(i===72)hand.release(p)
    }
    if(action!=='taste'){
       assert.equal(used.length,0)
       assert.equal(h.bites.length,0)
    }
 }
 assert.deepEqual(used,[cream.key])
 assert.ok(cream.item.filling.served>0)
 assert.equal(h.bites.length,1)
})
test('A neck balanced on the pastry board or hanging over the edge pours after coming to rest',()=>{
 for(const t of [.093,.279,.372,.558,1.767]){
    r.clock=t
    ready()
    run(toCounter(r,worktopAt(r),wine),60)
    for(let i=0;i<235;i++)r.step(1/60)
    assert.ok(wine.item.spill?.load>0)
    assert.equal(wine.item.spill.liquid,'wine')
    assert.ok(wine.item.stream.ended)
    assert.ok(!d.pouring.size)
 }
})
