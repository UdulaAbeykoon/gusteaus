import test from 'node:test'
import assert from 'node:assert/strict'
import {deflect} from '../src/paris/cuisine/seasoning.js'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {base} from '../src/paris/house/layout.js'
const cues=[]
const map=createMap(),r=new Explorer(map,(type,detail)=>cues.push({type,detail}))
const h=r.interaction,d=h.dynamics
const {sin,cos,hypot,PI,abs}=Math
let hz=60
function tick(n,input={}){
 for(let k=0;k<n;k++)r.step(1/hz,input)
}
const seasoners=()=>[...d.items.values()].filter(o=>o.spec.kind==='pepper')
function start(x,y,z,a,rate=60){
 hz=rate
 r.warp('kitchen')
 r.reset({x,y:base+y,z,facing:a,yaw:a,pitch:.124},true)
 r.clock=0;cues.length=0
 tick(16)
 return h.prompt
}
function aim(a=0,i=0,k=.16,rate=60){
 const {spec:s}=seasoners()[i]
 return start(s.x-k*sin(a),s.y,s.z+k*cos(a),a,rate)
}

const seconds=(t,input)=>tick(Math.round(t*hz),input)
function topple(i=2,a=0,rate=60){
 const p=aim(a,i,.16,rate)
 assert.equal(p?.item,seasoners()[i])
 assert.ok(h.use(r))
 assert.ok(h.current?.push?.mill)
 seconds(2.5)
 return p.item.season
}
function settled(s){
 assert.equal(s.load,s.grains.filter(p=>!p.taken).length)
 assert.ok(!d.shaking.has(s))
 for(const p of s.grains){
    for(const n of ['x','y','z','vx','vy','vz','at','turn','rad','level'])assert.ok(Number.isFinite(p[n]))
    assert.ok(!p.active&&p.rest>p.at)
    assert.ok(abs(p.level-d.below(p.x,p.level+.002,p.z,s.item))<.003)
    assert.ok(abs(p.level+p.rad*.686-p.y)<.0001)
 }
}
test('Jump to cancel before the push. Reset clears grains even during the fall',()=>{
 aim(0,2)
 assert.ok(h.use(r))
 seconds(.31);r.jump();seconds(.41)
 assert.equal(d.seasoning.length,0)
 assert.equal(seasoners()[2].moves,0)
 aim(0,2)
 h.use(r);seconds(.813)
 assert.ok(d.shaking.size>0&&d.seasoning[0].grains.length>0)
 r.warp('kitchen')
 assert.equal(d.shaking.size,0)
 assert.equal(d.seasoning.length,0)
 assert.ok(seasoners().every(o=>!o.season))
})
test('The salt cap can scatter onto both the worktop and floor. A prompt never crosses levels',()=>{
 const s=topple(4)
 assert.equal(s.load,504)
 settled(s)
 assert.ok(s.sites.some(p=>p.y>.88))
 assert.ok(s.sites.some(p=>p.y<.01))
 for(const site of s.sites){
    for(const y of [0,.91]){
       r.pos.x=site.x;r.pos.z=site.z;r.pos.y=base+y
       const pick=h.scan(r)
       if(pick?.season===s)assert.ok(abs(pick.y-y)<.01)
    }
 }
})
test('Both ingredients lose a pinch with Q. Only pepper causes a second scatter',()=>{
 for(const i of [2,3]){
    const salt=i===3,s=topple(i,salt?PI:0)
    if(salt){tick(5,{z:1});tick(18)}
    assert.equal(h.prompt?.season,s)
    assert.match(h.prompt.extra.label,salt?/sel/:/pepper/)
    const count=s.load
    assert.ok(h.use(r,true))
    seconds(.69)
    assert.equal(s.load,count-19)
    seconds(2.23)
    settled(s)
    assert.equal(s.pass,salt?0:1)
    assert.equal(cues.filter(e=>e.type==='sneeze').length,salt?0:1)
 }
})
test('A steered sneeze passes through three phases and blows left or right consistently',()=>{
 for(const rate of [24,60,90,144])for(const x of [-1,1]){
    const s=topple(2,0,rate)
    assert.equal(s.load,411)
    const {x:cx,season}=h.prompt
    assert.equal(season,s)
    assert.ok(h.use(r))
    seconds(.98,{x})
    assert.ok(h.current.react.rear>.83)
    assert.equal(s.pass,0)
    seconds(.286,{x})
    assert.ok(d.shaking.has(s))
    seconds(.061)
    assert.ok(s.grains.some(p=>p.active&&p.y>p.level+.023))
    seconds(1.91)
    assert.equal(s.pass,1)
    settled(s)
    assert.ok(x*s.grains.reduce((sum,p)=>sum+p.x-cx,0)/s.load>.073)
    assert.equal(cues.filter(e=>e.type==='sneeze').length,1)
 }
})
test('Salt can be blown off the edge. A step away before the breath leaves it undisturbed',()=>{
 const s=topple(3,PI)
 tick(5,{z:1});tick(16)
 assert.equal(h.prompt?.type,'puff')
 assert.ok(h.use(r));tick(19);tick(1,{z:-.5});tick(16)
 assert.equal(h.current,null)
 assert.equal(s.pass,0)
 if(!h.prompt?.season){tick(1,{z:1});tick(12)}
 assert.ok(h.use(r))
 tick(172)
 settled(s)
 assert.equal(s.pass,1)
 assert.ok(s.grains.some(p=>p.level<.1))
 assert.equal(cues.filter(e=>e.type==='sneeze').length,0)
})
test('Grains reflect off the exposed burr of a fallen pepper mill',()=>{
 const s=topple()
 const {item}=s,{spec}=item
 const world=d.transform(item,spec.x,spec.y+.0004,spec.z)
 const u=item.body.quaternion.vmult({x:0,y:1,z:0})
 const p={x:world.x,y:world.y,z:world.z,rad:.002,spring:.312,vx:u.x,vy:u.y,vz:u.z}
 assert.ok(deflect(p,item))
 assert.ok(p.vx*u.x+p.vy*u.y+p.vz*u.z<-.25)
 assert.ok(hypot(p.x-world.x,p.z-world.z)>.003)
})
