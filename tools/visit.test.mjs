import test from 'node:test'
import assert from 'node:assert/strict'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {timing} from '../src/paris/cuisine/tandem.js'
import {readPad} from '../src/paris/controls.js'
import {chirrup,palmTime} from '../src/paris/cuisine/visit.js'

const events=[]
const map=createMap()
const game=new Explorer(map,(event,value)=>events.push([event,value]))
const {chef:q,cooking:k}=game
const rates=[24,30,48,60,72,90,120,144]
const tick=(hz,time,input={})=>{
 for(let i=0;i<Math.round(hz*time);i++)game.step(1/hz,input)
}
const count=name=>events.filter(([type])=>type===name).length
function start(){
 game.warp('kitchen');events.length=0
 assert.ok(q.board(game))
 assert.equal(q.mode,'lift')
}
test('A tap takes the original two leaps, and a carried dish keeps the shoulder route',()=>{
 for(const hz of rates){
    start()
    tick(hz,.178,{hat:true})
    tick(hz,2.338)
    assert.equal(q.mode,'cook')
    assert.equal(q.visit,null)
    assert.equal(events.filter(([t,v])=>t==='hat'&&v==='play').length,1)
    start()
    k.carry={title:'Soupe',type:'meal',pan:0,types:[2],spice:1}
    tick(hz,1.541,{hat:true})
    assert.equal(q.visit,null)
    assert.ok(timing(q).open>.94)
    tick(hz,1.37,{hat:true})
    assert.equal(q.mode,'cook')
    assert.equal(k.carry.title,'Soupe')
 }
})
test('Holding on the palm leaves the hat down, keeps service running and responds to separate calls',()=>{
 for(const hz of rates){
    start()
    tick(hz,1.95,{hat:true})
    assert.equal(q.age,palmTime)
    assert.equal(q.visit.weight,1)
    assert.equal(q.visit.support,1)
    assert.equal(timing(q).touch,0)
    assert.equal(timing(q).open,0)
    assert.equal(timing(q).cap,0)
    const when=game.clock
    assert.ok(chirrup(q,game))
    assert.equal(chirrup(q,game),false)
    tick(hz,.38,{hat:true,x:-1})
    assert.ok(q.visit.reply>.98)
    assert.ok(q.visit.look<-.913)
    tick(hz,6.38,{hat:true,x:1})
    assert.ok(game.clock-when>6.7)
    assert.ok(q.visit.look>.97)
    assert.ok(chirrup(q,game))
    assert.equal(count('chirp'),2)
    tick(hz,.67,{hat:true})
    assert.equal(q.age,palmTime)
    tick(hz,.32)
    assert.ok(!q.visit.hold)
    assert.equal(q.age,palmTime)
    assert.equal(chirrup(q,game),false)
    tick(hz,2.131)
    assert.equal(q.mode,'cook')
    assert.equal(q.visit,null)
    assert.ok(k.open(game))
    assert.ok(k.active)
 }
})
test('Lean in with either forward or sniff, withdraw, then release into exactly one climb',()=>{
 for(const hz of rates){
    start()
    tick(hz,1.947,{hat:true})
    tick(hz,.259,{hat:true,z:1})
    assert.ok(q.visit.brush>.26&&q.visit.brush<.71)
    assert.equal(count('touchNoses'),0)
    tick(hz,2.714,{hat:true,z:1})
    assert.equal(q.visit.brush,1)
    assert.equal(count('touchNoses'),1)
    tick(hz,.64,{hat:true})
    assert.equal(q.visit.brush,0)
    tick(hz,.75,{hat:true,sniff:true})
    assert.equal(q.visit.brush,1)
    assert.equal(count('touchNoses'),2)
    tick(hz,.17)
    assert.ok(q.visit.brush>0&&q.visit.brush<1)
    assert.equal(q.visit.support,1)
    tick(hz,2.947)
    assert.equal(q.mode,'cook')
    assert.equal(events.filter(([t,v])=>t==='hat'&&v==='play').length,1)
 }
})
test('Interrupted visits and early releases do not leave the next ride waiting',()=>{
 for(const hz of rates)for(const duration of [.481,.523,.641,.92,1.138,1.341,2.983]){
    start()
    tick(hz,duration,{hat:true,z:1})
    tick(hz,3.5)
    assert.equal(q.mode,'cook')
    assert.equal(q.visit,null)
    start()
    tick(hz,duration,{hat:true})
    game.warp('dining')
    assert.ok(!q.mounted&&!q.visit)
    assert.equal(chirrup(q,game),false)
    game.warp('kitchen')
    assert.ok(!q.mounted&&!q.visit)
 }
})
test('A held gamepad direction does not start a second climb',()=>{
 const pad={connected:true,index:0,axes:[0,0,0,0],mapping:'standard',buttons:Array.from({length:16},()=>({pressed:false}))}
 const read=readPad(()=>[pad])
 pad.buttons[12].pressed=true
 assert.equal(read().line,-1)
 const next=read()
 assert.equal(next.line,0)
 assert.ok(next.hat)
 pad.buttons[12].pressed=false
 assert.equal(read().hat,false)
})

