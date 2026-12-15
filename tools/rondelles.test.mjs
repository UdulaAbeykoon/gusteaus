import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Quaternion} from 'three'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {base,work} from '../src/paris/house/layout.js'
import {board} from '../src/paris/house/mise.js'
import {rounds,liftCarrot} from '../src/paris/cuisine/rondelles.js'
import {ingredients} from '../src/paris/cuisine/stock.js'
import {burners,flavours,slices} from '../src/paris/cuisine/stations.js'
const {abs,hypot,PI,sin,cos}=Math
const cues=[],r=new Explorer(createMap(),(name,data)=>cues.push({name,data}))
const {interaction:h,cooking:c,chef}=r
const floor=work.h+board.h
const near=(a,b)=>assert.ok(abs(a-b)<.000001,a+' vs '+b)
const aim=round=>h.select(r,o=>o.round===round?0:-1)
function tick(seconds,input={},hz=60){
 for(let i=0;i<Math.round(seconds*hz);i++)r.step(1/hz,input)
}
function start(x=.362,z=3.456,facing=0){
 r.reset({x,y:base+floor,z,yaw:facing,facing,pitch:.549})
 tick(.233)
 cues.length=0
}
test('All seven cuts retain their thickness and start from their own pose on the board',()=>{
 assert.equal(rounds.length,7)
 assert.equal(new Set(rounds.map(r=>r.key)).size,7)
 for(const q of rounds){
    const {x,y,z,pose,width,thickness,r,food}=q
    const up=new Vector3(1,0,0).applyQuaternion(pose).y
    near(y-r*Math.sqrt(1-up*up)-.5*thickness*abs(up),floor+.00003)
    near(width*flavours[food].length/slices,thickness)
    const p=new Vector3(),a=new Quaternion()
    liftCarrot(q,.412,p,a)
    near(p.x,x);near(p.y,base+y);near(p.z,z);near(Math.abs(pose.dot(a)),1)
 }
})
test('Tapping across the row plants the feet on the board without reaching through a tomato',()=>{
 for(const cut of rounds)for(let i=0;i<16;i++)for(const d of [.023,.119,.224]){
    const angle=i*PI/8
    start(cut.x-d*sin(angle),cut.z+d*cos(angle),angle)
    const target=aim(cut)
    assert.equal(target?.key,cut.key)
    assert.ok(h.use(r,false,target))
    const {step}=h.current
    near(step.y,base+floor)
    near(hypot(step.x-cut.x,step.z-cut.z),cut.reach)
    assert.ok(!step.stance.solid?.prop?.free)
 }
})
test('A missed pickup leaves the carrot on the board. Each cut returns on its own timer',()=>{
 start()
 const first=aim(rounds[3])
 assert.ok(h.use(r,true,first))
 tick(.18);tick(.092,{x:1})
 assert.ok(!h.current&&!h.provision)
 assert.equal(h.recent.size,0)
 tick(.3)
 for(const cut of rounds){
    const choice=aim(cut)
    assert.equal(choice.round,cut)
    assert.ok(h.use(r,false,choice))
    tick(1.972)
    assert.ok(!aim(cut))
    assert.equal(h.use(r,false,choice),false)
 }
 assert.equal(h.recent.size,7)
 assert.deepEqual(cues.filter(c=>c.name==='taste').map(c=>c.data.name),Array(7).fill('Carrot'))
 tick(3.15)
 assert.ok(aim(rounds[0]))
 assert.ok(!aim(rounds[6]))
 tick(13.8)
 assert.equal(h.recent.size,0)
})
test('Eat the slice in the mouth without removing a second one from the row',()=>{
 for(const cut of rounds){
    start()
    assert.ok(h.use(r,true,aim(cut)))
    tick(1.3)
    assert.equal(h.provision.round,cut)
    assert.equal(h.prompt.fromMouth,true)
    assert.ok(h.use(r))
    tick(2)
    assert.ok(!h.provision)
    assert.equal(h.bites.length,1)
    assert.ok(!aim(cut))
    assert.equal(cues.filter(c=>c.name==='taste').length,1)
 }
})
test('Walk up, taste one, bring a different slice under the hat and use it to cook carrot velouté',()=>{
 for(const hz of [24,30,60,90,144]){
    const move=(t,input)=>tick(t,input,hz)
    r.warp('kitchen');move(.25)
    move(.2,{x:1,z:1});move(.33)
    assert.equal(h.prompt?.round,rounds[6])
    assert.ok(h.use(r))
    move(2.08)
    assert.equal(h.prompt?.round,rounds[5])
    assert.ok(h.use(r,true))
    move(1.316)
    assert.equal(h.provision?.round,rounds[5])
    assert.ok(chef.board(r))
    move(3)
    move(.95,{x:-1,z:1});move(.417,{z:1});move(.35)
    assert.ok(c.open(r))
    move(1.27)
    assert.equal(h.flight.round,rounds[5])
    assert.ok(h.flight.fromHat)
    move(5.15,{use:true})
    const pot=c.pans[burners[1].i]
    assert.deepEqual(ingredients(pot),[3])
    assert.equal(pot.pieces[0].round,rounds[5])
    assert.ok(!h.flight&&!h.provision)
    assert.equal(c.progress,1)
    move(.11)
    assert.ok(c.open(r))
    move(3.07)
    assert.equal(c.carry.title,'Carrot velouté')
    assert.deepEqual(c.carry.types,[3])
 }
})
