import test from 'node:test'
import assert from 'node:assert/strict'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {simmering} from '../src/paris/cuisine/stock.js'
import {base} from '../src/paris/house/layout.js'
import {potSeat} from '../src/paris/cuisine/utensils.js'
const map=createMap(),events=[]
const r=new Explorer(map,(type,payload)=>events.push({type,payload})),a=r.interaction
const rates=[24,30,48,60,72,90,120,144]
const tick=(hz,time,input={})=>{
    for(let n=0;n<Math.round(time*hz);n++)r.step(1/hz,input)
}
function board(hz){
   r.warp('windowSide')
   tick(hz,167/60,{z:1})
   tick(hz,.32)
   assert.equal(a.prompt?.type,'pot')
   assert.equal(a.prompt.site.i,potSeat)
   assert.ok(a.use(r))
   tick(hz,1)
   assert.equal(r.broth.inside,simmering[potSeat])
   assert.equal(a.prompt?.type,'paddle')
   assert.ok(a.use(r))
   tick(hz,.71)
   assert.equal(a.prompt?.type,'ladle')
   assert.equal(a.prompt.extra.crumb.shape,'broth')
   assert.ok(a.use(r))
}
test('Approach Horst on foot, splash, ride, drink from the ladle and dip back into the pot',()=>{
 for(const hz of rates){
    board(hz)
    tick(hz,2.14)
    assert.equal(r.surface,'ladle')
    const s=a.balance.motion.seat
    assert.equal(r.pos.y,s.y)
    assert.ok(r.pos.y>base+1.475)
    assert.equal(a.prompt?.type,'return')
    assert.ok(a.use(r,true))
    tick(hz,1.12)
    assert.equal(a.current?.fromLadle,true)
    assert.ok(a.current.tasted)
    assert.ok(events.some(e=>e.type==='taste'&&e.payload.name==='Pumpkin soup'))
    tick(hz,1)
    assert.ok(a.use(r))
    tick(hz,2)
    assert.equal(a.balance,null)
    assert.equal(r.supportBlock?.vessel,simmering[potSeat])
    assert.equal(r.broth.inside,simmering[potSeat])
    assert.equal(a.prompt?.type,'paddle')
 }
})
test('Balance across the ladle and jump from the raised spoon at any frame rate',()=>{
 for(const hz of rates){
    board(hz)
    tick(hz,2.12,{x:1})
    const right=r.pos.x
    tick(hz,.9,{x:-1})
    assert.ok(right-r.pos.x>.193)
    tick(hz,.584)
    r.jump()
    tick(hz,.123,{x:1})
    assert.ok(!r.ground)
    tick(hz,1.152)
    assert.ok(r.ground)
    assert.equal(a.balance,null)
    assert.equal(r.surface,'counter')
 }
})
test('Ladle offers expire and leaving early clears the interaction',()=>{
 board(60)
 tick(60,.19)
 assert.ok(a.use(r))
 tick(60,1.5)
 assert.equal(a.balance,null)
 r.warp('dining')
 assert.equal(a.balance,null)
 assert.equal(a.ladleOffer,0)
 board(60)
 tick(60,2)
 r.warp('windowSide')
 assert.equal(a.balance,null)
 board(60)
 tick(60,2.19);a.use(r);tick(60,2)
 a.use(r);tick(60,10)
 assert.equal(a.prompt.type,'paddle')
 assert.ok(a.prompt.extra)
})


function roll(hz){
   r.warp('kitchen')
   tick(hz,21/60,{x:1,z:1})
   tick(hz,38/60,{x:1})
   tick(hz,.25)
   assert.equal(a.prompt?.type,'flour')
   assert.equal(a.prompt?.extra?.type,'rolling')
   assert.ok(a.use(r,true))
   tick(hz,.6,{x:1})
   assert.equal(r.surface,'rolling')
   assert.equal(r.pos.y,a.balance.motion.seat.y)
   assert.ok(a.balance.stride>0)
}
test('Reach the pastry board on foot, balance, toss flour, and step down at any frame rate',()=>{
 for(const hz of rates){
   roll(hz)
   const right=r.pos.x,stride=a.balance.stride
   tick(hz,.792,{x:-1})
   assert.ok(right-r.pos.x>.214)
   assert.ok(a.balance.stride>stride+14)
   tick(hz,.62,{z:1})
   assert.ok(a.balance.hz>.97)
   assert.ok(a.use(r))
   const h=r.pos.y
   tick(hz,.48,{z:-1})
   assert.ok(a.balance.hz<-.946)
   assert.ok(r.pos.y>h+.063)
   tick(hz,.39)
   assert.ok(a.fixtures.dust>.97)
   assert.equal(a.prompt?.extra?.type,'return')
   const start=a.balance.start
   assert.ok(a.use(r,true))
   tick(hz,1.62)
   assert.ok(r.ground)
   assert.equal(a.balance,null)
   assert.ok(Math.hypot(r.pos.x-start.x,r.pos.z-start.z)<.024)
   assert.equal(a.prompt?.extra?.type,'rolling')
 }
})
test('Jumping off the rotating pin hands the rat back to normal movement',()=>{
 for(const hz of rates){
   roll(hz)
   r.jump()
   tick(hz,.157,{z:-1})
   assert.ok(!r.ground)
   assert.ok(a.balance.jumped)
   tick(hz,1.38)
   assert.equal(a.balance,null)
   assert.ok(r.ground)
   assert.ok(r.pos.y<=base+1.1)
 }
})

function bunch(hz){
 r.warp('windowSide')
 tick(hz,69/60,{z:1})
 tick(hz,.28)
 assert.equal(a.prompt?.type,'chives')
 assert.ok(a.use(r))
}
test('Steal a chive on the window counter using either sustained pressure or short tugs',()=>{
 for(const hz of rates){
    events.length=0
    bunch(hz)
    tick(hz,1.55,{x:-1})
    assert.equal(a.prompt?.type,'pull')
    assert.equal(a.balance.pull,0)
    assert.ok(a.balance.across<-.97)
    const taps=hz%5!==0
    for(let i=0;i<12&&!a.balance.won;i++){
       if(taps)assert.ok(a.use(r))
       tick(hz,.429,{use:!taps,x:1})
    }
    assert.ok(a.balance.won)
    assert.ok(a.balance.across>.94)
    assert.equal(a.balance.pull,1)
    tick(hz,2.89)
    assert.ok(r.ground)
    assert.equal(r.surface,'board')
    assert.equal(a.balance,null)
    assert.equal(a.reprimand?.stolen,true)
    assert.equal(events.filter(q=>q.type==='chirp').length,0)
    assert.equal(events.filter(q=>q.type==='taste'&&q.payload.name==='Chives').length,1)
    assert.equal(events.filter(q=>q.type==='sneeze').length,1)
 }
})
test('Let go of the bunch, jump away or leave the station before the snap',()=>{
 for(const hz of rates){
    for(const end of ['drop','jump','warp']){
       bunch(hz);events.length=0
       tick(hz,1.163,{use:true})
       if(end==='jump'){
          r.jump();tick(hz,.127)
          assert.ok(a.balance.jumped)
          assert.ok(!r.ground)
       }else if(end==='drop'){
          assert.equal(a.prompt?.extra?.type,'drop')
          assert.ok(a.use(r,true))
       }else r.warp('dining')
       tick(hz,1.58)
       assert.ok(r.ground)
       assert.equal(a.balance,null)
       assert.equal(events.filter(q=>q.type==='taste').length,0)
    }
 }
})

import {Vector3} from 'three'
import {makeRat,pose} from './avatar-lab.mjs'
import {chivePose} from '../src/paris/cuisine/chives.js'
import {grasp} from '../src/paris/trapeze.js'

test('Both grips enclose the same stem and bring its centre to the moving jaw',async()=>{
 const rat=await makeRat(),head=rat.root.getObjectByName('Head')
 const paws=['L','R'].map(s=>rat.root.getObjectByName('FrontPaw'+s))
 let held=0,bites=0
 bunch(60)
 for(let i=0;i<260;i++){
    tick(60,1/60,{use:true,x:i>116?1:i>80?-1:0})
    const q=chivePose(r)
    if(!q)break
    const {won}=a.balance
    const p=pose(1,{x:r.pos.x,d:-r.pos.z,floor:r.pos.y,footY:r.pos.y,
       surfaceAt:()=>r.pos.y,inhale:r.inhale,taste:r.taste,surprise:r.surprise,...q})
    p.y+=r.pos.y
    rat.drive(p,r.clock)
    const {grips,grab,centre}=q.pulling
    if(grab<.999999)continue
    for(const [j,paw] of paws.entries()){
       const grip=paw.localToWorld(new Vector3(0,grasp.y,grasp.z))
       assert.ok(grip.distanceTo(grips[j].goal)<.000051)
       held++
    }
    if(won>=.8&&won<=.991){
       const bite=head.localToWorld(new Vector3(0,-.36-.017*Math.cos(29.32*won),-.474))
       assert.ok(bite.distanceTo(centre)<.00001)
       bites++
    }
 }
 assert.ok(held>250&&bites>=10)
})

import {reactionTiming} from '../src/paris/cuisine/reprimand.js'
function squeak(hz){
 r.warp('windowSide')
 tick(hz,69/60,{z:1})
 tick(hz,.35)
 assert.equal(a.prompt?.extra?.type,'chirp')
 events.length=0
 assert.ok(a.use(r,true))
 assert.equal(a.reprimand?.stolen,false)
 assert.equal(events.filter(q=>q.type==='chirp').length,1)
 assert.equal(a.balance,null)
 assert.equal(a.current,null)
}
test('The squeak draws a look, the lower arm folds first, and Skinner puts both arms back to work',()=>{
 for(const hz of rates){
    squeak(hz)
    tick(hz,.21)
    assert.ok(r.surprise>.55)
    assert.notEqual(a.prompt?.extra?.type,'chirp')
    tick(hz,.949)
    const c=()=>reactionTiming(a.reprimand)
    assert.equal(c().set,1)
    assert.ok(c().lower>c().upper)
    tick(hz,.967)
    assert.equal(c().lower,1)
    assert.equal(c().upper,1)
    assert.ok(c().doubt>.58)
    assert.equal(a.reprimand.leave,undefined)
    tick(hz,2.14)
    assert.ok(c().lower>c().upper)
    tick(hz,1.764)
    assert.equal(a.reprimand,null)
    assert.equal(a.prompt?.extra?.type,'chirp')
 }
})
test('Leaving the counter, jumping, and playing tug override the reaction camera',()=>{
 for(const hz of rates){
    for(const action of ['walk','jump','warp','tug']){
       squeak(hz)
       tick(hz,2.184)
       if(action==='warp'){
          r.warp('dining')
          assert.equal(a.reprimand,null)
       }else if(action==='tug'){
          assert.ok(a.use(r))
          tick(hz,.727)
          assert.equal(a.reprimand,null)
          assert.equal(a.balance.kind,'chives')
          assert.equal(a.prompt?.type,'pull')
       }else{
          if(action==='jump')r.jump()
          tick(hz,.197,action==='walk'?{x:-1}:{})
          assert.ok(a.reprimand.leave)
          if(action==='jump')assert.ok(!r.ground)
          tick(hz,.445)
          assert.equal(a.reprimand.fade,1)
       }
    }
 }
})
