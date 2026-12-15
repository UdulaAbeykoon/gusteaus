import assert from 'node:assert/strict'
import test from 'node:test'
import {Vector3,Group} from 'three'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base} from '../src/paris/house/layout.js'
import {burners,block,garnish} from '../src/paris/cuisine/stations.js'
import {manualWork} from '../src/paris/cuisine/workMotion.js'
import {followLip} from '../src/paris/cuisine/gouter.js'
import {tastingTime} from '../src/paris/cuisine/degustation.js'

const events=[],r=new Explorer(createMap(),(type,value)=>events.push([type,value]))
const q=r.chef,c=r.cooking
function frames(n,input={},rate=60){while(n--)r.step(1/rate,input)}
function cook(site=1,food=[1]){
 r.warp('kitchen')
 q.board(r);frames(187)
 const stove=burners[site]
 Object.assign(q,stove.stand)
 q.place(q);r.pos.x=q.x;r.pos.z=q.z
 assert.ok(c.open(r));frames(32);frames(56,{use:true})
 frames(11)
 assert.equal(c.state,'stir')
 c.current.types.push(...food)
 events.length=0
 return c.current
}
test('Only the stirring action offers a sample',()=>{
 r.warp('kitchen');assert.equal(c.taste(r),false)
 q.board(r);frames(174)
 assert.equal(c.taste(r),false)
 assert.ok(c.open(r))
 assert.equal(c.active,block)
 assert.equal(c.taste(r),false)
 const pot=cook()
 assert.ok(c.taste(r))
 assert.equal(c.taste(r),false)
 assert.equal(c.tickets.read(r),false)
 frames(37)
 assert.equal(c.current,pot)
 assert.equal(c.count,0)
 assert.ok(q.board(r))
 assert.equal(c.sample,null)
 assert.equal(c.active,null)
 assert.deepEqual(pot.types,[1])
})
test('A spoonful previews each garnish on each stove without changing the soup',()=>{
 for(const rate of [30,60,144])for(let i=0;i<burners.length;i++){
    const pot=cook(i,[1,2])
    pot.pieces.push({food:6})
    const {stir,served}=pot
    for(let j=0;j<4;j++){
       c.spice=j
       assert.ok(c.taste(r))
       const sample=c.sample
       assert.equal(sample.garnish,garnish[j])
       assert.match(sample.description,/mushroom/)
       assert.equal(c.change(1),false)
       frames(rate,{x:1},rate)
       frames(Math.ceil((tastingTime-1)*rate)+1,{},rate)
       assert.equal(sample.turn,1)
       assert.equal(c.state,'stir')
       assert.equal(c.spice,j)
       assert.equal(c.carry,null)
       assert.equal(pot.stir,stir)
       assert.equal(pot.served,served)
       assert.equal(pot.seasoning,null)
       assert.deepEqual(pot.types,[1,2])
       assert.equal(pot.pieces.length,1)
       assert.deepEqual(events.filter(([type])=>type==='sample').map(([,cue])=>cue),
          ['dip','lift','pinch','blow','sip','swallow',sample,'replace'])
       events.length=0
    }
 }
})
test('The base broth and a pinned preference use the actual contents of the pot',()=>{
 const pot=cook(1,[])
 assert.ok(c.taste(r))
 assert.equal(c.sample.name,'Tomato soup')
 assert.ok(c.sample.description.includes('Tomato'))
 frames(333);c.cancel()
 assert.ok(c.tickets.read(r));c.tickets.close(r,true)
 assert.ok(c.open(r));frames(30)
 c.spice=1
 assert.ok(c.taste(r))
 assert.equal(c.sample.exact,false)
 frames(333)
 pot.types.push(1)
 assert.ok(c.taste(r))
 assert.equal(c.sample.exact,true)
 assert.match(c.sample.description,/Mathilde/)
 frames(333)
 assert.ok(c.change(1))
 assert.ok(c.taste(r))
 assert.equal(c.sample.exact,false)
 assert.match(c.sample.description,/pepper/)
})
test('A held stir never plates a dish by accident after tasting or leaving early',()=>{
 const pot=cook()
 frames(247,{use:true});assert.equal(c.progress,1)
 assert.ok(c.taste(r));frames(369,{use:true})
 assert.equal(c.state,'stir')
 frames(3)
 assert.ok(c.taste(r));frames(71)
 assert.ok(c.open(r));frames(45,{use:true})
 assert.equal(c.state,'stir')
 assert.equal(c.sample,null)
 frames(8)
 assert.ok(c.change(1))
 assert.ok(c.open(r));frames(195)
 assert.equal(pot.served,1)
 assert.equal(c.carry.spice,1)
 assert.deepEqual(c.carry.types,[1])
 assert.equal(c.taste(r),false)
})
test('Tasting may be interrupted at any point or restarted from the same spot',()=>{
 for(const offset of [1,49,81,122,157,185,257,310]){
    const pot=cook()
    const start=pot.stir
    assert.ok(c.taste(r));frames(offset);frames(2,{dive:true})
    assert.equal(c.active,null);assert.equal(c.sample,null)
    assert.equal(c.carry,null);assert.equal(pot.stir,start)
    assert.ok(c.open(r));frames(31)
    assert.ok(c.taste(r))
    r.warp('kitchen')
    assert.equal(c.sample,null)
    assert.equal(c.current,null)
 }
})
test('The hand stays on the spoon and the wrist turns continuously at every stirring angle',()=>{
 cook();c.taste(r)
 const face={root:new Group(),lipPoint:v=>v.set(0,.015,.093)}
 face.root.position.set(0,base+1.54,.218)
 for(let i=0;i<96;i++){
    c.angle=i*Math.PI/48
    let last=null
    for(let j=0;j<=325;j+=2){
       if(j>44&&j<274)continue
       const t=j/60
       c.age=c.sample.time=t
       const pose=manualWork(q,c,t)
       followLip(pose,face)
       const handle=new Vector3(0,.333,0).applyQuaternion(pose.tool.q).add(pose.tool.pos)
       assert.ok(pose.right.hand.distanceTo(handle)<1e-9)
       if(last&&j!==274)assert.ok(last.angleTo(pose.right.along)<.413,'Turn at '+i+', '+j)
       last=pose.right.along
    }
 }
})
