import test from 'node:test'
import assert from 'node:assert/strict'
import {Color,Vector3} from 'three'
import {Explorer} from '../src/paris/movement.js'
import {createMap} from '../src/paris/map.js'
import {fungus,base,chefs} from '../src/paris/house/layout.js'
import {agaric,portions,planes,centre} from '../src/paris/cuisine/agaric.js'
import {capX,capZ,visitor,positionPiece,serviceSpot} from '../src/paris/cuisine/champignons.js'
import {mushroom,dishName,burners,boardFoods} from '../src/paris/cuisine/stations.js'
import {ingredients,brothColor} from '../src/paris/cuisine/stock.js'
import {flavoursOf} from '../src/paris/house/aftertaste.js'
const events=[],map=createMap()
const r=new Explorer(map,(kind,detail)=>events.push({kind,detail}))
const {interaction:h,cooking:c,chef}=r,m=h.mushrooms
const tick=(seconds,input={},hz=60)=>{
 for(let i=0;i<Math.round(seconds*hz);i++)r.step(1/hz,input)
}
const steps=()=>map.colliders.filter(b=>b.person==='baker')
const bounds=()=>steps().map(({x,z,l,r,n,s,y0,top})=>[x,z,l,r,n,s,y0,top])
const home=bounds()
const close=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,a+' differs from '+b)
function begin(plate=false){
 r.warp('kitchen')
 if(plate){
    tick(83/60,{x:1});tick(.32)
    assert.equal(h.prompt.kind,'plate')
    assert.equal(h.prompt.extra.type,'lesson')
 }else{
    tick(75/60,{x:1,z:.26});tick(.21)
    assert.equal(h.prompt.type,'lesson')
 }
 events.length=0
 assert.ok(h.use(r,plate))
}
test('A real cut through the cap, skirt and stem leaves five matching profiles',()=>{
 assert.equal(portions,5)
 assert.equal(boardFoods,6)
 let previous
 for(let i=0;i<portions;i++){
    const g=agaric(i,i+1)
    const v=g.attributes.position,point=new Vector3()
    const right=new Set(),left=new Set()
    close(g.boundingBox.min.x+centre(i),planes[i]*.001)
    close(g.boundingBox.max.x+centre(i),planes[i+1]*.001)
    for(let k=0;k<v.count;k++){
       point.fromBufferAttribute(v,k)
       assert.ok(Number.isFinite(point.length()))
       if(g.attributes.pith.getX(k)!==-2)continue
       const edge=point.x>0?right:left
       edge.add(point.y.toFixed(6)+' '+(Math.round(point.z*1e6)))
    }
    if(i>0)assert.deepEqual(left,previous)
    if(i<4)assert.ok(right.size>21)
    previous=right
 }
 assert.equal(previous.size,0)
})
test('Calling from the plates parks the pin. Four signals make five servings at every simulated refresh rate',()=>{
 for(const hz of [24,30,48,60,90,120,144]){
    begin(hz%3===0)
    tick(2.223,{},hz)
    assert.equal(m.cuts,0)
    assert.equal(m.position.settle,1)
    assert.equal(m.position.hand,1)
    assert.equal(h.prompt.type,'sliceSignal')
    assert.equal(chef.greet(r),false)
    assert.deepEqual(r.pos,visitor)
    assert.equal(steps().length,home.length)
    for(const [i,b] of steps().entries()){
       close(b.x-home[i][0],fungus.x-.048-chefs.baker.x)
       assert.equal(map.near(b.x,b.z).filter(a=>a===b).length,1)
    }
    for(let i=0;i<4;i++){
       assert.equal(h.use(r),true)
       tick(.644,{},hz)
       assert.equal(m.cuts,i+1)
       if(i<3)assert.equal(m.position.edge,planes[i+2]*.001)
    }
    tick(3.2,{},hz)
    assert.equal(m.active,false)
    assert.equal(m.offered,true)
    assert.deepEqual(events.filter(a=>a.kind==='cut').map(a=>a.detail),[1,2,3,4])
    assert.deepEqual(bounds(),home)
    assert.equal(h.prompt.food,mushroom)
    for(let i=0;i<portions;i++){
       const p=positionPiece(m,i),q=serviceSpot(i)
       close(p.x,q.x);close(p.z,q.z)
       close(Math.abs(p.a),Math.PI/2)
    }
 }
})
test('Taking the last slice allows another round. An interrupted reach leaves the bite and the slot intact',()=>{
 begin()
 tick(7,{use:true})
 assert.equal(m.ready,true)
 assert.ok(h.use(r,true))
 tick(.249)
 tick(.079,{x:-.23})
 assert.ok(!h.provision)
 assert.equal(m.taken,0)
 tick(.344)
 const seen=new Set()
 for(let i=0;i<5;i++){
    assert.equal(h.prompt?.type,'taste')
    assert.equal(h.prompt?.food,mushroom)
    seen.add(h.prompt.cap)
    assert.ok(h.use(r))
    tick(1.994)
    assert.ok(!h.current)
 }
 assert.equal(seen.size,5)
 assert.equal(h.prompt.type,'lesson')
 assert.ok(h.use(r))
 tick(7,{use:true})
 assert.equal(h.prompt?.extra?.collect,true)
 assert.equal(m.taken,0)
 assert.equal(m.round,2)
})
test('Leaving, jumping and visiting the dining room let Colette finish. A fresh service restores the whole button mushroom',()=>{
 for(const stop of ['leave','jump','dining','walk']){
    begin(true)
    tick(2.126)
    h.use(r)
    tick(.62)
    if(stop==='leave')h.use(r,true)
    if(stop==='jump')r.jump()
    if(stop==='dining')r.warp('dining')
    tick(.144,{x:stop==='walk'?1:0})
    assert.ok(!h.current)
    tick(5.117)
    assert.ok(m.ready&&!m.active&&!m.offered)
    assert.deepEqual(bounds(),home)
 }
 begin()
 tick(1.768)
 assert.notDeepEqual(bounds(),home)
 r.warp('kitchen')
 assert.ok(!m.ready&&!m.active&&!m.offered)
 assert.deepEqual(bounds(),home)
 assert.equal(m.taken,0)
 assert.equal(m.position,null)
 close(positionPiece(m,1).x,capX+centre(1))
 close(positionPiece(m,1).z,capZ)
})
test('A single piece in Linguini’s hat can become mushroom soup, with the same colour at the table',()=>{
 begin(true)
 tick(6,{use:true})
 assert.ok(h.use(r,true))
 tick(1.414)
 const {cap}=h.provision
 tick(1,{x:-1})
 tick(.23)
 assert.equal(chef.near(r),true)
 assert.ok(chef.board(r))
 tick(3.07)
 Object.assign(chef,burners[1].stand);chef.place(chef)
 assert.ok(c.open(r))
 tick(6.2,{use:true})
 const pot=c.pans[1]
 assert.deepEqual(ingredients(pot),[mushroom])
 assert.equal(pot.pieces[0].cap,cap)
 assert.equal(c.progress,1)
 tick(.15)
 assert.ok(c.open(r));tick(2.84)
 assert.equal(c.carry.title,'Velouté de champignons')
 assert.equal(dishName([1,mushroom]),'Velouté forestier')
 assert.deepEqual(c.carry.types,[mushroom])
 assert.equal(brothColor(new Color(),pot).getHex(),brothColor(new Color(),c.carry).getHex())
 assert.ok(flavoursOf(c.carry).rich>.6)
})

