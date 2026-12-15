import test from 'node:test'
import assert from 'node:assert/strict'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base} from '../src/paris/house/layout.js'
import {atStation,passBell,griddles} from '../src/paris/cuisine/stations.js'
import {promptFor} from '../src/paris/cuisine/guidance.js'
import {trajectory,recipes,windTime,flightTime,burnTime,flambé} from '../src/paris/cuisine/crepes.js'
import {panStroke} from '../src/paris/cuisine/crepeMotion.js'
import {crepeShape} from '../src/paris/cuisine/crepeShape.js'
import {manualWork} from '../src/paris/cuisine/workMotion.js'
import {mouthful} from '../src/paris/cuisine/mouthful.js'
import {dinnerPlaces} from '../src/paris/cuisine/tables.js'
import {drop,pace} from '../src/paris/cuisine/orders.js'
const r=new Explorer(createMap())
const {chef:q,cooking:c,interaction:h}=r
const rates=[24,30,48,60,72,90,120,144]
let hz=60
function time(d,input={}){
 for(let i=0;i<Math.round(hz*d);i++)r.step(1/hz,input)
}
const walk=(frames,x,z)=>time(frames/60,{x,z})
const press=()=>assert.equal(c.open(r),true)
function next(state,max=4,input={}){
 for(let i=0;i<hz*max&&c.state!==state;i++){
    time(1/hz,input)
    if(!c.griddle)continue
    const act=manualWork(q,c,r.clock)
    for(const p of [act.left?.hand,act.right?.hand,act.point,act.skillet?.flying]){
       if(p)assert.ok(p.toArray().every(Number.isFinite))
    }
 }
 assert.equal(c.state,state)
}
function takePan(n=0){
 r.warp('kitchen');assert.ok(q.board(r));time(2.95)
 walk(146,0,1);walk(n?94:67,n?1:-1,0);time(.25)
 assert.equal(atStation(q),griddles[n])
 assert.equal(promptFor(c,griddles[n]),'Make a crêpe')
 press();next('batter')
 assert.equal(c.griddle,c.skillets[n])
}
const prepare=()=>{
 time(.1)
 next('readyFlip',4,{use:true})
 assert.equal(c.griddle.mix,1);assert.equal(c.griddle.brown,1)
 time(.26)
 press();next('toss')
}
function leaveStove(n=0){
 walk(n?230:73,-1,0)
 walk(113,0,-1)
 walk(92,-1,0)
 time(.219);walk(25,0,-1);time(.226)
 assert.equal(atStation(q),passBell)
 press();next('serve');next('free')
 assert.equal(c.carry,null)
 assert.equal(c.orders.counter,c.last)
 assert.equal(c.count,1)
 assert.equal(promptFor(c,passBell),'Follow the crêpe')
 press();assert.ok(c.following)
 time(pace*drop+.204)
 assert.equal(c.orders.served,c.last)
 assert.equal(c.orders.hands,null)
}
for(const [index,rate] of rates.entries()){
 test(`Both crêpières, all sauces and catches from the prep counter at ${rate} Hz`,()=>{
    hz=rate
    const side=index%2,choice=index%3,style=['clean','caught','rim','guided'][index%4]
    takePan(side)
    if(choice)time(.18,{x:choice===1?1:-1})
    assert.equal(c.flavour,choice)
    prepare()
    const direction=side?1:-1
    if(style==='clean'){
       time(windTime+.612*flightTime)
       press()
    }
    next('settle',2,style==='guided'?{x:direction}:style==='caught'?{use:true}:{})
    assert.equal(c.griddle.catch,style==='guided'?'caught':style==='caught'?'clean':style)
    if(style==='rim'){
       next('rim');press()
       next('rescue');assert.equal(c.griddle.rim,true)
    }
    next('filling')
    assert.equal(c.griddle.rim,false)
    press()
    next('fold');next('glaze')
    assert.ok(c.griddle.folded)
    if(!choice){
       next('flambe')
       time(.561,{x:-1})
       assert.ok(flambé(c.age)>.6&&panStroke(c).aim<-.7)
       time(.56,{x:1})
       assert.ok(panStroke(c).aim>.66)
    }
    next('finishCrepe');next('free')
    assert.equal(c.carry.title,recipes[choice].name)
    assert.equal(c.skillets[side].dish,null)
    leaveStove(side)
    assert.equal(c.orders.served.flavour,choice)
 })
}
test('Release, downward catch and shake follow the same sheet without a sideways jump',()=>{
 hz=60
 for(const side of [-1,1]){
    const hot={brown:1,mix:1,side}
    for(const when of [.13,.57,.94,.999]){
       const aim=-side
       const tossed={caught:true,when,aim}
       const toss=age=>panStroke({age,state:'toss',griddle:hot,tossed})
       const release=toss(windTime-1e-7),up=toss(windTime)
       assert.ok(release.pos.distanceTo(up.pos)<.0021)
       const end=toss(windTime+flightTime)
       const settle=panStroke({age:0,state:'settle',griddle:{...hot,turned:true},tossed})
       assert.ok(end.pos.distanceTo(settle.pos)<1e-5)
       assert.ok(Math.abs(end.flying.x-settle.pos.x-side*settle.slide)<1e-5)
    }
    assert.ok(trajectory(.5,side).y>.5)
    assert.ok(trajectory(.61,side).velocity<0)
    assert.equal(flambé(burnTime),0)
 }
})


test('Backing away, leaving the hat and coming back preserve exactly one portion',()=>{
 hz=60;takePan()
 time(.883,{use:true})
 const pan=c.griddle,portion=pan.dish,partial=pan.mix
 assert.ok(partial>0&&partial<1)
 c.cancel();time(.26)
 assert.equal(pan.mix,partial)
 press();next('ladleful')
 assert.ok(Math.abs(c.griddle.mix-partial)<.02)
 next('readyFlip',5,{use:true});time(.3)
 press();next('toss');time(.762)
 assert.equal(q.board(r),true)
 time(1.8)
 assert.equal(q.mode,'rat')
 assert.equal(c.carry,null)
 assert.equal(pan.dish,portion)
 assert.ok(q.board(r));time(2.96)
 assert.ok(q.inControl)
 press();next('readyFlip')
 press();next('toss');next('rim',2.211)
 c.cancel();time(.19);press();next('rim')
 press();next('filling')
 assert.ok(c.change(1));press();next('glaze')
 c.cancel();time(.2)
 assert.equal(c.carry,null)
 press();next('filling');press()
 next('finishCrepe');next('free')
 assert.equal(c.carry.title,recipes[1].name)
 assert.equal(c.skillets.filter(s=>s.dish).length,0)
 assert.equal(c.orders.queue.length,0)
 assert.ok(!c.open(r))
})
test('The rat tastes the plain crêpe at the range and a dressed serving at the table',()=>{
 hz=60
 takePan(1)
 time(3.912,{use:true});time(.119)
 const pan=c.griddle,site=c.active
 q.board(r);time(1.911)
 r.reset({x:site.x-.102,z:site.z-.044,y:base+site.y+.046,yaw:.5,pitch:.21},true)
 time(.364)
 assert.equal(h.prompt?.title.name,'Crêpe nature')
 assert.ok(h.use(r));time(1.047)
 assert.equal(pan.dish.sampled,true)
 assert.ok(h.current.crumb)
 for(let i=0;i<3;i++){
    takePan(0);assert.ok(c.change(i))
    prepare()
    next('filling',3,{use:true});time(.215)
    press();next('fold');next('free',9)
    leaveStove(0)
    r.warp('dining')
    const d=dinnerPlaces.find(p=>p.order)
    r.reset({x:d.x+.019,y:base+.873,z:d.z+.083,yaw:0,pitch:.14},true)
    time(.21)
    assert.equal(h.prompt?.title?.name,recipes[i].name)
    assert.equal(h.prompt?.title?.flavour,recipes[i].flavour)
    assert.ok(h.use(r))
    assert.equal(h.current.crumb.shape,'crepe')
    assert.equal(h.current.crumb.color,recipes[i].sauce)
    const piece=mouthful(h.current.crumb)
    assert.ok(piece.attributes.normal.array.every(Number.isFinite))
    time(.97)
    assert.equal(c.last.sampled,true)
 }
})
test('A single closed sheet survives the flight and both rounded folds',()=>{
 const {g,form}=crepeShape(46)
 const P=g.attributes.position
 const sides=new Map()
 const edges=g.index.array
 for(let i=0;i<edges.length;i+=3){
    for(let j=0;j<3;j++){
       const a=edges[i+j],b=edges[i+(j+1)%3]
       const name=Math.min(a,b)+'/'+Math.max(a,b)
       sides.set(name,(sides.get(name)||0)+(b>a?1:-1))
    }
 }
 assert.ok([...sides.values()].every(d=>d===0))
 for(let j=0;j<=70;j++){
    const flip=Math.min(1,j/20),fold=Math.max(0,(j-20)/50)
    form({fold,flip,air:Math.sin(flip*Math.PI)})
    assert.ok(P.array.every(Number.isFinite))
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    assert.ok(g.boundingSphere.radius<.216)
    if(fold>0)assert.ok(g.boundingBox.min.y>-.00194)
 }
 const {max,min}=g.boundingBox
 assert.ok(max.x-min.x<.149&&max.z-min.z<.149)
 assert.ok(max.y>.019&&max.y<.031)
})

