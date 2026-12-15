import test from 'node:test'
import assert from 'node:assert/strict'
import {layout,stops,playerPin,pageFor,breadcrumb} from '../src/paris/atlas/plan.js'
import {kitchen} from '../src/paris/house/layout.js'
import {edge,north} from '../src/paris/geography.js'
import {readPad} from '../src/paris/controls.js'

const sizes=[[262,348],[313,461],[366,402],[412,380],[493,608],[504,483],[505,680]]
test('Every named stop is reachable on its own plate and the leaders stay apart',()=>{
 for(const [w,h] of sizes)for(const [id,[point]] of Object.entries(stops)){
    const plan=layout(w,h,pageFor(id),point,id)
    const pin=plan.pins.find(q=>q.id===id)
    assert.ok(pin,id)
    assert.ok(playerPin(plan).at,id)
    for(const q of plan.pins){
       const [x,z]=plan.world(q.x,q.y),p=stops[q.id][0]
       assert.ok(Math.hypot(p.x-x,p.z-z)<1e-9)
       for(const a of plan.pins)if(a!==q&&a.side===q.side)assert.ok(Math.abs(a.cy-q.cy)>=37.999)
       assert.ok(q.cy>=20&&q.cy<=h-20)
    }
 }
})
test('Compass and camera ray agree on every map and all street positions fit',()=>{
 for(const [w,h] of sizes)for(let x=-edge;x<=edge;x+=55){
   for(let z=north;z<=edge;z+=53){
     const yaw=(x*.13+z*.17)%6.283
     for(const page of [0,1,2]){
       const args=page===0?{...kitchen,yaw}:{x,z,yaw}
       const plan=layout(w,h,page,args),q=playerPin(plan)
       assert.ok(q.at)
       const [a,b]=plan.project(args.x+Math.sin(yaw),args.z-Math.cos(yaw))
       assert.ok(Math.hypot(q.x+plan.scale*Math.sin(q.angle)-a,q.y-plan.scale*Math.cos(q.angle)-b)<1e-7)
     }
   }
 }
 const off=playerPin(layout(402,573,0,stops.summit[0]))
 assert.ok(!off.at&&off.x>=11&&off.y>=11&&off.x<=391&&off.y<=562)
})
test('The walk trace stays bounded and breaks at fast travel and water recovery',()=>{
 const path=breadcrumb()
 const p={x:1,y:1,z:1}
 path.visit(p);p.z+=.04;path.visit(p)
 assert.equal(path.pts.length,1);assert.equal(path.pts[0].z,1)
 path.cut();path.visit(p);assert.equal(path.pts[1].segment,1)
 path.visit({...p,x:25});assert.equal(path.pts[2].segment,2)
 for(let i=0;i<3000;i++)path.visit({...p,x:25+i*.011})
 assert.ok(path.pts.length>100&&path.pts.length<120)
 for(let i=0;i<3000;i++)path.visit({...p,x:58+i})
 assert.ok(path.pts.length<=640)
})
test('Shoulder buttons turn one page per press, including while walking into pause',()=>{
 const b=Array.from({length:16},()=>({pressed:false}))
 const read=readPad(()=>[{index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:b}])
 b[4].pressed=true;assert.equal(read().flip,-1);assert.equal(read().flip,0)
 assert.ok(read().walk)
 b[4].pressed=false;b[5].pressed=true;assert.equal(read().flip,1);assert.equal(read().flip,0)
})
