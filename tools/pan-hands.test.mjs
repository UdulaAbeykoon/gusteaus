import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {casseroles,griddles} from '../src/paris/cuisine/stations.js'
import {manualWork} from '../src/paris/cuisine/workMotion.js'
import {relativeTo} from '../src/paris/cuisine/serviceFloor.js'
import {canTouchPan,startPan,movePan,releasePan} from '../src/paris/cuisine/panHands.js'
import {each,strokes,arrange,layers} from '../src/paris/cuisine/ratatouille.js'
const calls=[]
const r=new Explorer(createMap(),(name,detail)=>calls.push({name,detail}))
const {chef:q,cooking:c}=r
const order=[6,1,4,3,0,5,2]
const defaults=order.slice().sort()
const rates=[15,24,60,144]
let hz=60
globalThis.innerWidth=1012;globalThis.innerHeight=766
const tick=(n,input={})=>{for(let j=0;j<n;j++)r.step(1/hz,input)}
const wait=t=>tick(Math.ceil(hz*t))
const start=site=>{
 r.warp('kitchen');q.board(r);wait(2.93)
 Object.assign(q,site.stand);q.place(q)
 if(site.type==='braise')c.carry={type:'ingredients',types:[0,1,2]}
 wait(.21)
 assert.ok(c.open(r))
 wait(.866)
 assert.ok(canTouchPan(c))
 calls.length=0
}
function pick(part,index){
 const x=673,y=492,point={part,index,aim:{x:405,y:276}}
 const gesture=c.gesture=startPan(c,point,x,y)
 return {x,y,point,gesture}
}
const release=(drag,up=true,moved=true)=>releasePan(r,drag.gesture,up,moved)
function move(d,dx,dy){movePan(r,d,{clientX:d.x+dx,clientY:d.y+dy},dx,dy)}
const slide=(d,u)=>move(d,-268*u,-216*u)
test('A miss sweeps back into the exact spot in the prep bowl without losing, placing or duplicating a round',()=>{
 for(hz of rates){
    start(casseroles[0])
    for(let i=0;i<strokes;i++){
       const start=layers(c)
       const d=pick('bowl',i)
       wait(.15);slide(d,.419);wait(.371)
       assert.equal(c.state,'lay')
       assert.equal(c.slots[0],i)
       assert.ok(c.age>.192&&c.age<.285)
       assert.equal(c.fan.length,0)
       release(d)
       assert.equal(canTouchPan(c),false)
       wait(.34)
       assert.deepEqual(c.slots,defaults)
       assert.deepEqual(start,layers(c))
       assert.equal(c.state,'fan')
       assert.equal(c.gesture,null)
    }
    // The pointer may also be lost while the spoon is over the pan.
    const lost=pick('bowl',5)
    slide(lost,1);wait(.58);release(lost,false)
    wait(.51)
    assert.deepEqual(c.slots,defaults)
    assert.equal(c.fan.length,0)
    assert.equal(calls.filter(a=>a.name==='layer').length,0)
 }
})
test('Each stack stays supported by the spoon until release. Unpicked stacks keep their positions and the dish keeps the chosen sequence',()=>{
 for(const site of casseroles)for(hz of rates){
    start(site)
    const expected=[]
    for(const [j,slot] of order.entries()){
       const d=pick('bowl',c.slots.indexOf(slot))
       const {x,z}=relativeTo(q,site)
       wait(.18)
       assert.equal(c.slots[j],slot)
       for(const u of [0,.25,.5,.75,1,.57,.338,1]){
          slide(d,u)
          wait(.288)
          const {tool,stroke}=manualWork(q,c,r.clock)
          const pile=new Vector3(x,site.y,z).add(stroke.centre).add(stroke.carry)
          assert.ok(pile.distanceTo(tool.pos)<.003)
          assert.equal(stroke.spread,0)
          assert.equal(c.fan.length,each*j)
          assert.equal(calls.filter(a=>a.name==='layer').length,j)
       }
       release(d)
       wait(.59)
       expected.push(...arrange(c.produce,slot,c.lead))
       assert.deepEqual(c.fan,expected)
    }
    assert.equal(c.state,'baste')
    assert.deepEqual(c.braising.dish.fan,expected)
    assert.deepEqual(c.slots,order)
    assert.deepEqual(calls.filter(a=>a.name==='layer').map(a=>a.detail),defaults)
 }
})
test('Tapping, swiping and holding a shallow pan have independent effects. Keeping a finger down cannot plate a meal',()=>{
 for(hz of rates){
    start(casseroles[1])
    const swipe=pick('pan')
    move(swipe,111,2)
    wait(.354)
    release(swipe)
    assert.equal(c.state,'fan')
    assert.equal(c.lead,1)
    release(pick('pan'),true,false)
    wait(.91)
    assert.equal(c.fan.length,4)
    const hold=pick('pan')
    wait(8.41)
    assert.equal(c.progress,1)
    assert.equal(c.state,'baste')
    release(hold)
    wait(.346)
    assert.equal(c.state,'baste')
    const spice=pick('pan')
    move(spice,-111,-8);release(spice)
    assert.equal(c.spice,3)
    release(pick('pan'),true,false)
    wait(3)
    assert.equal(c.carry?.spice,3)
    assert.equal(c.carry?.fan.length,28)
 }
})
test('Pour, flick, catch and tilt the crêpière with separate gestures on both ranges',()=>{
 for(const site of griddles)for(hz of rates){
    start(site)
    pick('handle');wait(4.385)
    assert.equal(c.state,'readyFlip')
    assert.equal(c.gesture,null)
    wait(.551)
    const flick=pick('pan')
    move(flick,-3,-88)
    release(flick)
    wait(.9)
    assert.equal(c.state,'toss')
    release(pick('cake'),true,false)
    wait(1.497)
    assert.equal(c.state,'filling')
    assert.equal(c.griddle.catch,'clean')
    release(pick('pan'),true,false)
    wait(4.19)
    assert.equal(c.state,'flambe')
    const fire=pick('handle')
    for(const side of [-1,1]){
       move(fire,side*109,17)
       wait(.31)
       assert.ok(c.tip*side>.563)
    }
    release(fire)
    wait(3.7)
    assert.equal(c.carry.title,'Crêpe Suzette')
    assert.equal(c.carry.catch,'clean')
    assert.equal(c.gesture,null)
 }
})
