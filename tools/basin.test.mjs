import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {base} from '../src/paris/house/layout.js'
import {handles} from '../src/paris/cuisine/fixtures.js'
import {tapBall,turnStart} from '../src/paris/cuisine/basin.js'

const cues=[],r=new Explorer(createMap(),(name,detail)=>cues.push({name,detail}))
const h=r.interaction,taps=h.fixtures.interactive
const rates=[24,30,48,60,72,90,120,144]
let hz=60
function tick(t,input={}){
 for(let i=0;i<Math.round(hz*t);i++)r.step(1/hz,input)
}
function start(site,rate){
 hz=rate
 r.reset({x:site.x,y:base+.939,z:-6.177,facing:0,yaw:0,pitch:.19})
 r.clock=0;cues.length=0
 tick(.163)
 assert.equal(h.prompt?.key,site.key)
 assert.equal(h.prompt?.extra,undefined)
 assert.ok(h.use(r))
 assert.ok(h.current?.tap)
 return taps.get(site.key)
}
function lather(site,rate){
 const q=start(site,rate)
 tick(1.1)
 assert.equal(h.prompt?.extra.button,'Wash')
 assert.equal(q.f,1)
 assert.ok(h.use(r,true))
 tick(.971)
 assert.equal(h.current?.type,'lather')
 assert.equal(h.fixtures.washing,site.sink)
 assert.equal(h.prompt?.button,'Blow')
 assert.ok(h.suds.soap.has(site.sink))
 assert.ok(r.broth.wetness>.96)
 return q
}
test('The handles turn after the rat reaches the porcelain and can be left alone by jumping',()=>{
 for(const site of handles)for(const rate of rates){
    const q=start(site,rate)
    tick(turnStart-.073)
    assert.equal(q.open,false)
    assert.equal(q.f,0)
    assert.equal(cues.filter(e=>e.name==='tap').length,0)
    if(rate===60){
       r.jump();tick(.094)
       assert.equal(q.open,false)
       assert.ok(!h.current)
       continue
    }
    tick(.218)
    const p=tapBall(site,q.f)
    assert.ok(q.open&&q.f>0&&q.f<1)
    assert.ok(Math.hypot(r.pos.x-p.x,r.pos.z-p.z)<.112)
    tick(.56)
    assert.equal(q.f,1)
    assert.equal(h.prompt.key,site.key)
    assert.ok(h.use(r))
    tick(1)
    assert.equal(q.f,0)
    assert.equal(h.prompt.extra,undefined)
    assert.deepEqual(cues.filter(e=>e.name==='tap').map(e=>e.detail),[true,false])
 }
})
test('A held breath makes one steerable bubble. Letting it go leaves the tap running',()=>{
 for(const rate of rates)for(const side of [-1,1]){
    const site=handles[2]
    const q=lather(site,rate)
    assert.ok(h.use(r))
    tick(.617,{x:side,use:true})
    const start=h.current.bubble
    assert.ok(start>.022&&start<.057)
    tick(.602,{x:side,use:true})
    const large=h.current.bubble
    assert.ok(large>start+.03)
    tick(.052,{x:side})
    assert.equal(h.current.bubble,0)
    const released=h.suds.bubbles.filter(b=>b.k>.056)
    assert.equal(released.length,1)
    const b=released[0]
    assert.equal(b.k,large)
    assert.equal(Math.sign(b.vx),side)
    const y=b.y
    tick(.236)
    assert.ok(b.y>y+.017)
    assert.equal(cues.filter(c=>c.name==='bubbles').length,1)
    h.use(r,true);tick(.543)
    assert.ok(!h.current&&!h.fixtures.washing)
    assert.equal(q.open,true)
    assert.equal(h.prompt?.key,site.key)
    assert.ok(h.use(r));tick(1)
    assert.ok(!q.open)
    tick(8.81)
    assert.equal(h.suds.bubbles.length,0)
    assert.equal(h.suds.soap.size,0)
 }
})
test('A quick tap, a popped bubble and a step off the grate are independent gestures',()=>{
 for(const site of handles){
    lather(site,60)
    assert.ok(h.use(r))
    tick(.565)
    const small=h.suds.bubbles.find(b=>b.k>.019)
    assert.ok(small&&small.k<.041)
    tick(.445)
    assert.ok(h.use(r))
    tick(1.581,{use:true})
    assert.ok(h.current.burst>.3)
    assert.equal(h.current.bubble,0)
    assert.equal(cues.filter(e=>e.name==='pop'&&e.detail>.09).length,1)
    tick(.047,{z:-1})
    assert.ok(!h.current)
    r.warp('kitchen')
    assert.equal(h.suds.bubbles.length,0)
    assert.equal(h.suds.soap.size,0)
    assert.ok(!h.fixtures.washing)
 }
})

