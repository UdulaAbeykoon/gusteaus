import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {pairing,ingredient,rememberBite,memory,playAccord} from '../src/paris/cuisine/accords.js'
import {flavours} from '../src/paris/cuisine/stations.js'

const map=createMap(),cues=[]
const r=new Explorer(map,(type,detail)=>cues.push({type,detail}))
const h=r.interaction
const heard=type=>cues.filter(c=>c.type===type).map(c=>c.detail.name)
const rates=[24,30,60,90,120,144]
let hz=60
function tick(seconds,input={}){
 for(let i=0;i<Math.round(seconds*hz);i++)r.step(1/hz,input)
}
function start(rate=60){
 hz=rate
 r.warp('kitchen')
 tick(.113)
 cues.length=0
 assert.equal(h.prompt.label,'Taste tomato')
}
test('Finishing a step can overlap a bite but a new direction or jump still cancels',()=>{
 for(const rate of rates){
    for(const how of ['release','hold','reverse','fresh','jump']){
       start(rate)
       if(how!=='fresh')r.step(1/hz,{x:-1})
       assert.ok(h.use(r))
       if(how==='jump')r.jump()
       r.step(1/hz,{x:how==='reverse'?1:-1})
       if(how==='release'||how==='hold'){
          assert.equal(h.current?.type,'taste')
          tick(.25,how==='hold'?{x:-1}:{})
          assert.equal(h.current?.type,how==='hold'?undefined:'taste')
       }else assert.equal(h.current,null)
    }
 }
})
test('Each of the 21 pairs has one description, two possible orders and two instrumental voices',()=>{
 const set=new Set()
 for(const first of flavours.keys())for(const last of flavours.keys()){
    const both=first!==last
    const notes=[]
    playAccord({first,last,both},(...v)=>notes.push(v))
    assert.equal(notes.length,both?6:3)
    let end=0
    for(const [i,[hz,gain,duration,spectrum,delay,pan,pitch]] of notes.entries()){
       assert.ok([hz,gain,duration,...spectrum,delay,pitch].every(x=>Number.isFinite(x)&&x>0))
       assert.ok(Math.abs(pan)<1)
       assert.ok(hz*Math.max(...spectrum)<14000)
       assert.equal(pan<0,both&&i<3)
       assert.ok(delay>end)
       end=delay
    }
    if(!both){assert.equal(pairing(first,last),undefined);continue}
    const s=pairing(first,last)
    assert.ok(s.length>20)
    assert.equal(pairing(last,first),s)
    set.add(s)
 }
 assert.equal(set.size,21)
})
test('At the first plate each swallowed bite pairs with its immediate predecessor',()=>{
 for(const rate of rates){
    start(rate)
    for(const [id,other] of [[1,1],[0,1],[2,0]]){
       assert.ok(h.use(r))
       tick(1.33)
       const n=h.current.notes
       assert.equal(n.id,id)
       assert.equal(n.other,other)
       assert.equal(n.heard,id!==other)
       assert.ok(n.heard?n.glow>.94:!n.glow)
       tick(.77)
       assert.ok(!h.current)
    }
    assert.deepEqual(heard('taste'),['Tomato','Courgette','Aubergine'])
    assert.deepEqual(heard('accord'),['Tomato & courgette','Courgette & aubergine'])
 }
})
test('Hold on the third chew, release, jump and walk away at every supported rate',()=>{
 for(const rate of rates)for(const exit of ['release','jump','walk','finish']){
    start(rate)
    assert.ok(h.use(r))
    tick(exit==='release'?1.272:.244)
    tick(exit==='release'?.763:1.798,{sniff:true})
    const c=h.current
    assert.ok(c.notes.held>.47&&c.notes.held<.67)
    assert.ok(c.notes.glow>.97&&c.notes.holding)
    assert.ok(Math.abs(c.t-1.462)<.002)
    if(exit==='release')tick(.549)
    if(exit==='jump'){r.jump();tick(.097,{sniff:true})}
    if(exit==='walk')tick(.199,{x:1,sniff:true})
    if(exit==='finish')tick(2.783,{sniff:true})
    assert.ok(!h.current)
    assert.deepEqual(heard('taste'),['Tomato'])
    assert.deepEqual(heard('accord'),['Tomato'])
 }
})
test('Picking up a slice and cancelling a reach cannot trigger the effect',()=>{
 start();h.use(r);tick(.245,{sniff:true})
 h.interrupt();tick(.68)
 assert.equal(h.lastTaste,null)
 assert.equal(heard('taste').length+heard('accord').length,0)
 start();h.use(r,true);tick(1.52,{sniff:true})
 assert.equal(h.lastTaste,null)
 assert.ok(h.provision&&!h.current)
 assert.equal(heard('taste').length+heard('accord').length,0)
 assert.ok(h.use(r));tick(1.17)
 assert.equal(h.current.notes.id,1)
 assert.ok(!h.current.notes.both&&!h.provision)
})
test('Fresh service, waiting, repeats and unrelated food clear or replace taste memories',()=>{
 start();h.use(r);tick(2)
 assert.equal(h.lastTaste.food,1)
 start()
 assert.equal(h.lastTaste,null)
 h.use(r);tick(memory+.36)
 assert.ok(h.use(r));tick(1.255)
 const c=h.current
 assert.equal(c.notes.both,false)
 rememberBite(r,c,{})
 assert.equal(c.notes.both,false)
 rememberBite(r,{type:'taste',crumb:{shape:'lemon'},food:1},{})
 assert.equal(h.lastTaste,null)
 assert.deepEqual(heard('accord'),[])
 assert.equal(memory,12)
})
test('Both vegetable plates, loose cuts, carrot slices, mushrooms and the board share ingredient IDs',()=>{
 const cut={type:'taste',food:0}
 for(const source of [{round:{}},{cap:0},{fromMouth:true},{key:'block'},{side:'main'},{side:'cart'},{crumb:{shape:'cut'}}]){
    assert.equal(ingredient({...cut,...source}),0)
    for(const exception of [{collect:true},{course:{}},{site:{}},{seat:{}},{type:'menu'},{food:99}]){
       assert.equal(ingredient({...cut,...source,...exception}),undefined)
    }
 }
})
