import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer} from '../src/paris/movement.js'
import {createMap,roofY} from '../src/paris/map.js'
import {court,glasshouse,lips,inCourt,deck} from '../src/paris/cour.js'
import {returnBay as bay,bayTop} from '../src/paris/roofplan.js'
const city=createMap()
const rates=[24,30,60,75,120,144]
const at=(x,y,z)=>{
 const r=new Explorer(city)
 r.reset({x,y,z,pitch:0,yaw:0})
 return r
}
test('The open court and the four supporting roof sections meet at complete courses',()=>{
 const {l,r,n,s,columns,rows,level}=deck
 const xStep=(r-l)/columns,zStep=(s-n)/rows
 for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
    const x=l+(i+.5)*xStep,z=n+(j+.5)*zStep
    const present=!inCourt(x,z)
    const covering=lips.filter(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)
    assert.equal(covering.length,Number(present))
    const slab=city.near(x,z).find(e=>e.drift==='home'&&e.l<x&&e.r>x&&e.n<z&&e.s>z)
    assert.equal(!!slab,present)
    if(slab)assert.ok(roofY(slab,x,z)>=level)
 }
 for(const z of [court.n,court.s])assert.ok(Math.abs((z-n)/zStep-Math.round((z-n)/zStep))<1e-6)
 for(const x of [court.l,court.r])assert.ok(Math.abs((x-l)/xStep-Math.round((x-l)/xStep))<1e-6)
})
test('Cross the drain, land on the sloping glass and regain the opposite terrace',()=>{
 for(const hz of rates){
    const r=at(0,23,78.86),states=new Set()
    for(let i=0;i<2*hz;i++){
       r.step(1/hz,{x:1})
       states.add(r.walling?'climb':r.ground?r.surface:'flight')
       assert.ok(r.pos.y>court.floor-.007)
       if(r.ground&&r.surface==='skylight'){
          assert.ok(Math.abs(r.pos.y-roofY(r.supportBlock,r.pos.x,r.pos.z))<.0001)
          assert.ok(r.pos.y<=glasshouse.top+glasshouse.rise+.001)
       }
    }
    assert.deepEqual([...states],['building','drain','flight','skylight','climb'])
    assert.ok(r.ground&&r.pos.x>court.r&&r.pos.y>=deck.level)
 }
})
test('Every side of the courtyard can be climbed from the paving',()=>{
 for(const hz of rates)for(const [x,z,dx,dz,t] of [
    [1.07,78.122,-1,0,2.51],[4.66,78.122,1,0,2.51],[2.767,75.934,0,1,4.57],[2.767,81.681,0,-1,2.27]
 ]){
    const r=at(x,court.floor,z)
    for(let i=0;i<t*hz;i++)r.step(1/hz,{x:dx,z:dz,walk:true})
    assert.ok(r.pos.y>=deck.level-.003,'Trapped at '+x+' '+z+' at '+hz+' Hz')
 }
})
test('The sloping eave matches the gutter and the lantern bracket releases the climber',()=>{
 const wall=city.colliders.find(b=>b.kind==='home-wall'&&b.rake)
 for(let i=0;i<100;i++){
    const x=bay.x+(i/100-.5)*bay.w
    assert.ok(Math.abs(roofY(wall,x,bay.z)-bayTop(x))<1e-9)
 }
 for(const hz of [30,60,120])for(let j=0;j<116;j++){
    const x=-1.6+j*.013,r=at(x,23,76.91)
    for(let i=0;i<hz*2.3&&r.pos.z>74.82;i++)r.step(1/hz,{z:1})
    assert.ok(r.pos.z<=74.82,'Blocked below the lamp at x='+x+' at '+hz+' Hz')
 }
})
