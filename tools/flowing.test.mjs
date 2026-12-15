import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {burners,topBatches,slices} from '../src/paris/cuisine/stations.js'
import {catchSpoon,moveSpoon} from '../src/paris/cuisine/kitchenHands.js'
import {manualWork} from '../src/paris/cuisine/workMotion.js'
import {tossSlice} from '../src/paris/cuisine/provisions.js'
const r=new Explorer(createMap())
const {chef,cooking:c,broth}=r
const {sin,cos,hypot,abs,ceil}=Math
function tick(n,input={},fps=60){
 for(let j=0;j<n;j++)r.step(1/fps,input)
}
function kettle(i=1){
 r.warp('kitchen')
 chef.board(r);tick(176)
 Object.assign(chef,burners[i].stand);chef.place(chef)
 tick(11);c.open(r);tick(48)
 assert.equal(c.state,'stir')
 return broth.pans[i]
}
function pour(types){
 c.current.types=types
 c.current.touch=r.clock
 tick(12)
}
function angular(flow){
 return flow.all.reduce((a,p)=>a+(p.z*p.vx-p.x*p.vz)/Math.max(.001,p.x*p.x+p.z*p.z),0)/flow.all.length
}
test('The moving spoon touches the stock where the hand puts it, even on a stroke straight across the pan',()=>{
 for(const {i,radius:R} of burners){
    const q=kettle(i),a=chef.a
    const g=catchSpoon(c,0,.599*R)
    tick(32)
    const before=q.paddle.d
    moveSpoon(c,0,.242*R)
    let peak=0
    for(let j=0;j<25;j++){
       tick(1)
       const pos=manualWork(chef,c,0).tool.pos
       const dx=chef.x+cos(a)*pos.x+sin(a)*pos.z-c.active.x
       const dz=chef.z+cos(a)*pos.z-sin(a)*pos.x-c.active.z
       assert.ok(hypot(dx-q.paddle.x,dz-q.paddle.z)<1e-6)
       peak=Math.max(peak,q.paddle.motion)
    }
    assert.ok(peak>.62&&q.paddle.d<before*.5)
    assert.equal(c.progress,0)
    assert.ok(q.waves.height.some(h=>abs(h)>.00001))
    g.done=true
    tick(20)
    assert.equal(c.gesture,null)
 }
})
test('A full bowl shows each type of round and preserves the previous direction briefly after reversing',()=>{
 const q=kettle()
 pour([0,1,2])
 const {flow}=q
 assert.equal(flow.cuts.length,topBatches*slices)
 assert.deepEqual(flow.cuts.map(s=>s.source),[2,1,0].flatMap(i=>Array(slices).fill(i)))
 tick(84,{z:1})
 assert.ok(angular(flow)>2)
 assert.ok(flow.cuts.some(p=>abs(p.tumble)>.03))
 tick(2,{z:-1})
 assert.ok(angular(flow)>1)
 tick(92,{z:-1})
 assert.ok(angular(flow)<-2)
 tick(14)
 const p=flow.cuts[0],x=p.x,z=p.z
 tick(8)
 assert.ok(hypot(p.x-x,p.z-z)>.002)
 tick(186)
 assert.ok(abs(angular(flow))<.4)
 assert.equal(c.progress,1)
 assert.ok(c.taste(r))
 tick(9)
 assert.ok(!q.paddle,'tasting lifts the wooden spoon')
})
test('Even three batches of aubergine and six extra pieces stay inside the small copper pan at different frame rates',()=>{
 for(const fps of [8,24,60,144]){
    const q=kettle(),R=c.active.radius
    pour([2,2,2])
    for(let j=0;j<6;j++)c.current.pieces.push({at:r.clock,phase:1.2,rad:.533,food:j})
    tick(ceil(.51*fps),{},fps)
    let roll=0,submersion=0
    for(let j=0;j<4*fps;j++){
       tick(1,{z:cos(j*2.62/fps)},fps)
       const {flow,paddle:s}=q
       assert.equal(flow.all.length,24)
       for(let i=0;i<flow.all.length;i++){
          const p=flow.all[i]
          assert.ok(Number.isFinite(p.y+p.heading+p.spin))
          assert.ok(hypot(p.x,p.z)+p.size<R)
          assert.ok(hypot(p.x-s.x,p.z-s.z)>p.size+.006)
          assert.ok(p.y>=-.031&&p.y<=0&&abs(p.turn)<.74)
          for(let k=0;k<i;k++){
             const b=flow.all[k]
             assert.ok(hypot(b.x-p.x,b.z-p.z)>.012)
          }
          roll=Math.max(roll,p.turn)
          submersion=Math.max(submersion,-p.y)
       }
    }
    assert.ok(roll>.026&&submersion>.002)
 }
})
test('Each added slice joins the moving stock without resetting its neighbours, and a fresh service clears the pot',()=>{
 const q=kettle(4)
 pour([3,1])
 let first=q.flow.cuts[3],prev
 for(let i=0;i<8;i++){
    r.interaction.provision=i===6?{food:6,cap:3}:{food:i%6}
    tossSlice(r,c.active,true)
    tick(42)
    const {pieces,cuts}=q.flow
    assert.equal(pieces.length,Math.min(6,i+1))
    assert.equal(cuts[3],first)
    if(i)assert.equal(pieces.at(-2),prev)
    assert.equal(pieces.at(-1).source,c.current.pieces.at(-1))
    assert.equal(pieces.at(-1).source.food,i===6?6:i%6)
    prev=pieces.at(-1)
 }
 assert.equal(c.current.pieces.at(-2).cap,3)
 r.warp('kitchen')
 assert.ok(broth.pans.every(x=>!x.paddle&&!x.flow))
 assert.ok(c.pans.every(p=>!p.pieces.length&&!p.types.length))
})

