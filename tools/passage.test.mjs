import test from 'node:test'
import assert from 'node:assert/strict'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base,pass,columns,chandelierRing,tables,seats} from '../src/paris/house/layout.js'
import {nearest,navigate} from '../src/paris/cuisine/serviceFloor.js'
import {belowCrystals,throughDoors,clearColumns} from '../src/paris/cuisine/passage.js'
const map=createMap(),r=new Explorer(map),{chef:q,cooking:c}=r
const walk=(n,input={},hz=60)=>{for(let i=0;i<n;i++)r.step(1/hz,input)}
function fresh(){
 r.warp('kitchen');r.clock=0
 assert.ok(q.board(r))
 walk(170);assert.equal(q.mode,'cook')
}
function hall(){
 fresh()
 walk(58,{z:1})
 walk(482,{x:-1})
 walk(20)
 assert.equal(r.room,'dining')
}

test('The chef can cross the open doors in both directions and keeps the hat controls',()=>{
 hall()
 assert.ok(q.x< -14)
 assert.ok(q.toggleInside(r))
 walk(37)
 assert.equal(q.cutaway,1)
 assert.ok(q.board(r))
 walk(107)
 assert.equal(q.mode,'rat')
 assert.equal(r.room,'dining')
 assert.ok(r.ground&&q.near(r))
 assert.ok(map.near(q.x,q.z).some(b=>b.person==='linguini'))
 assert.ok(!map.near(-.4,2.45).some(b=>b.person==='linguini'))
 assert.ok(q.board(r))
 walk(170)
 walk(391,{x:1})
 assert.equal(r.room,'kitchen')
 assert.ok(q.x>pass+1)
 assert.equal(q.cutaway,0)
 assert.ok(!map.near(-15,0).some(b=>b.person==='linguini'))
})
test('Both rooms retain the same chef and a carried dish when the rat visits another counter',()=>{
 hall()
 const hold={type:'meal',title:'Potage du jour',types:[],pan:0,spice:1}
 c.carry=hold
 const x=q.x,z=q.z
 r.warp('windowSide')
 assert.equal(c.carry,hold)
 assert.ok(q.greet(r))
 assert.equal(q.x,x)
 assert.equal(q.z,z)
 assert.ok(q.near(r))
 assert.ok(q.board(r))
 walk(196)
 assert.equal(c.carry,hold)
 r.warp('kitchen')
 assert.equal(c.carry,null)
 assert.ok(q.x>pass)
})
test('Columns, seats, the lift and the door panels are solid at chef height',()=>{
 fresh()
 for(const [x,z,kind] of [...columns.map(c=>[c.x,c.z,'column']),[-9.81,5.11,'shaft'],[-9.11,1.192,'door'],[-14.29,1.905,'linen'],
       ...tables.flatMap(t=>seats(t).map(c=>[c.x,c.z,'seat']))]){
    const body=q.solids.find(b=>b.kind===kind&&nearest(x,z,b)<=0)
    assert.ok(body,kind+' '+x+' '+z)
 }
 const p={x:-7,z:2.01}
 for(let i=0;i<130;i++)navigate(p,q.solids,p.x-.023,p.z)
 assert.ok(p.x>pass)
 for(const z of [-.668,-.191,0,.272,.691]){
    p.x=-7;p.z=z
    for(let i=0;i<138;i++)navigate(p,q.solids,p.x-.023,p.z)
    assert.ok(p.x<pass-1.71,p.x)
 }
 assert.ok(chandelierRing-1.168>2.51)
})
test('The doorway camera keeps its free bearing before and after the crossing',()=>{
 for(const side of [-1,1]){
    const lens=throughDoors()
    for(let i=0;i<=260;i++){
       const x=pass-.64+side*(i*.042-5.56)
       const z=.619*side,view=lens({x,z,vx:side},0,.233,2.731,0,1)
       if(i===0||i===260)assert.ok(!view)
       if(Math.abs(x-(pass-.64))>.893)continue
       const {yaw,pitch,length}=view
       const y=base+1.472
       const rise=belowCrystals({x,y,z},yaw,pitch,length)
       const d=clearColumns({x,y,z},yaw,rise,length)
       assert.ok(Math.abs(z+Math.cos(yaw)*d*Math.cos(rise))<.781)
       assert.ok(y+Math.sin(rise)*d<base+2.493)
    }
 }
})

test('A lateral step can round the end of a hot range without crossing the enamel',()=>{
 for(const hz of [24,60,144]){
    fresh()
    walk(Math.round(73/60*hz),{z:1},hz)
    const obstacles=q.solids.filter(b=>b.kind==='range'&&b.w>2.1)
    for(let k=0;k<6*hz;k++){
       r.step(1/hz,{x:-1})
       for(const b of obstacles)assert.ok(nearest(q.x,q.z,b)>.2859)
    }
    assert.equal(r.room,'dining')
    fresh()
    walk(Math.round(1.7*hz),{z:1},hz)
    walk(3*hz,{x:-1},hz)
    assert.ok(q.x>-.49&&q.x<0)
 }
})
