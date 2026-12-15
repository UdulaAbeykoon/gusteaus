import test from 'node:test'
import assert from 'node:assert/strict'
import {Color} from 'three'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base,chefs} from '../src/paris/house/layout.js'
import {firstTaste,gesture} from '../src/paris/house/conversation.js'
import {tableside} from '../src/paris/house/reservations.js'
import {atStation,block,burners,casseroles,flavours,boardFoods,garnish,passBell,slices} from '../src/paris/cuisine/stations.js'
import {ingredients,each,strokes,layers} from '../src/paris/cuisine/ratatouille.js'
import {navigate,landing} from '../src/paris/cuisine/serviceFloor.js'
import {simmering,brothColor} from '../src/paris/cuisine/stock.js'
import {handles,drawers,ovens,dangling} from '../src/paris/cuisine/fixtures.js'
import {Orders,patron,pace,pickup,drop,returnTime} from '../src/paris/cuisine/orders.js'
import {promptFor} from '../src/paris/cuisine/guidance.js'
import {timing} from '../src/paris/cuisine/tandem.js'
import {mouthful} from '../src/paris/cuisine/mouthful.js'
import {rackTravel} from '../src/paris/cuisine/samples.js'
import {potSeat} from '../src/paris/cuisine/utensils.js'
import {manualWork} from '../src/paris/cuisine/workMotion.js'

const map=createMap(),r=new Explorer(map)
const {chef,cooking:c,interaction:actions,broth}=r
const hzList=[24,30,48,60,72,90,120,144]
const tick=(seconds,input={},hz=60)=>{
 for(let i=0;i<Math.round(seconds*hz);i++)r.step(1/hz,input)
}
function place(x,y,z,yaw=0,preserve=false){
 r.reset({x,y:y+base,z,yaw,facing:yaw,pitch:.08},preserve)
 tick(.1)
}
function together(){
 r.warp('kitchen')
 assert.equal(chef.near(r),true)
 assert.ok(chef.board(r))
 assert.equal(chef.mode,'lift')
 tick(2.86)
 assert.ok(chef.inControl)
 assert.equal(atStation(chef),block)
}
function standAt(site){
 Object.assign(chef,site.stand,{spin:0,speed:0,vx:0,vz:0})
 chef.place(chef)
 tick(.1)
 assert.equal(atStation(chef),site)
}

test('Peeking follows both paws through a turn and jumping down keeps the lifted brim continuous',()=>{
 for(const hz of hzList){
    together()
    r.yaw=Math.PI-.13
    const duration=.62
    tick(duration,{sniff:true,x:1,walk:true},hz)
    assert.equal(chef.look,1)
    assert.equal(timing(chef).open,1)
    assert.ok(Math.cos(r.yaw+chef.peekDelta+chef.a)>.83)
    for(let i=0;i<Math.floor(.46*hz);i++){
       r.step(1/hz,{x:-1,sniff:true})
       assert.ok(Math.cos(r.yaw+chef.peekDelta+chef.a)>.817)
    }
    assert.ok(chef.board(r))
    tick(.071,{},hz)
    assert.equal(timing(chef).open,1)
    tick(1.68,{},hz)
    assert.equal(chef.mode,'rat')
    assert.equal(timing(chef).open,0)
 }
})

test('Under the hat, walk the full route, chop, stir, season, pass and jump down at eight frame rates',()=>{
 for(const hz of hzList){
    const step=(d,v)=>tick(d,v,hz)
    r.warp('kitchen')
    assert.ok(chef.board(r))
    step(2.91)
    assert.ok(c.open(r))
    step(.46)
    step(.11,{x:1})
    assert.equal(c.food,flavours[1])
    step(3.72,{use:true})
    step(.2)
    assert.equal(c.carry.type,'ingredients')
    assert.deepEqual(c.carry.types,[1])
    step(.946,{x:-1,z:1});step(.417,{z:1});step(.303)
    assert.equal(atStation(chef),burners[1])
    step(4.57,{use:true})
    assert.equal(c.state,'stir')
    assert.equal(c.progress,1)
    assert.deepEqual(c.current.types,[1])
    assert.ok(broth.pans[1].activity>.71)
    step(.147,{x:-1})
    assert.equal(c.spice,garnish.length-1)
    assert.ok(c.open(r))
    step(3.112)
    assert.equal(c.carry.type,'meal')
    assert.equal(c.carry.spice,garnish.length-1)
    assert.deepEqual(c.carry.types,[1])
    const tint=meal=>brothColor(new Color(),meal).getHex()
    assert.equal(tint(c.carry),tint(c.pans[1]))
    step(.464,{z:-1});step(2.92,{x:-1});step(.15);step(.572,{z:-1});step(.225)
    assert.equal(atStation(chef),passBell)
    assert.equal(promptFor(c,passBell),'Serve the soup')
    assert.ok(c.open(r))
    step(2.04)
    assert.equal(c.count,1)
    assert.equal(c.carry,null)
    assert.equal(c.orders.counter,c.last)
    assert.equal(promptFor(c,passBell),'Follow the bowl')
    const yaw=r.yaw
    assert.ok(c.open(r));step(.17)
    assert.ok(c.following)
    r.yaw+=.22
    step(1.4)
    assert.equal(c.orders.hands,c.last)
    step(.18,{z:1})
    assert.equal(c.following,null)
    assert.equal(r.yaw,yaw)
    assert.ok(chef.board(r))
    step(2.04)
    assert.ok(!chef.mounted&&r.ground&&r.room==='kitchen')
    step(8.714)
    assert.equal(c.orders.served,c.last)
    assert.equal(c.orders.hands,null)
    step(11)
    assert.equal(c.orders.queue.length,0)
    assert.equal(c.orders.served,c.last)
 }
})
test('Five independent ranges and the service counter can be reached and left with a full bowl',()=>{
 together()
 for(const site of [block,...burners,passBell]){
    const {stand}=site,p={...stand}
    navigate(p,chef.solids,p.x,p.z)
    assert.deepEqual(p,stand)
    standAt(site)
    assert.ok(landing(r,chef))
 }
 for(const pot of burners){
    standAt(pot)
    assert.ok(c.open(r))
    tick(3.36,{use:true});tick(.1)
    assert.equal(c.progress,1)
    assert.ok(c.open(r));tick(3)
    const held=c.carry
    assert.equal(held.pan,pot.i)
    assert.ok(chef.board(r))
    for(const state of ['lower','rat','lift','cook']){
       if(state==='lift')assert.ok(chef.board(r))
       assert.equal(chef.mode,state)
       assert.equal(manualWork(chef,c,r.clock).bowl.dish,held)
       tick(state==='lower'?2:state==='lift'?2.76:.1)
    }
    assert.equal(c.carry,held)
    r.warp('dining');assert.equal(c.carry,held)
    together()
    assert.equal(c.carry,null)
 }
})
test('Multiple vegetables combine and cancelling a pour never duplicates a portion',()=>{
 together()
 const chop=()=>{
    assert.ok(c.open(r));tick(.5)
    tick(3.81,{use:true});tick(.1)
    assert.equal(c.chops,slices)
 }
 for(let i=0;i<3;i++)chop()
 assert.equal(c.open(r),false)
 assert.deepEqual(c.carry.types,[0,1,2])
 standAt(burners[0])
 assert.ok(c.open(r));tick(.704)
 assert.equal(c.state,'pour')
 tick(.1,{dive:true})
 assert.deepEqual(c.carry.types,[0,1,2])
 assert.deepEqual(c.pans[0].types,[])
 assert.ok(c.open(r));tick(1.187)
 tick(.1,{dive:true})
 assert.equal(c.carry,null)
 assert.deepEqual(c.pans[0].types,[0,1,2])
 assert.ok(c.open(r));tick(3.873,{use:true});tick(.21)
 assert.ok(c.open(r));tick(3)
 assert.equal(c.carry.title,'Potage provençal')
 assert.deepEqual(c.carry.types,[0,1,2])
})
test('Queued tickets move once from bell to gloves to linen, with no overlap or early tasting',()=>{
 const orders=new Orders(),guest=tableside.find(c=>c.id===patron)
 const [a,b,c]=[0,1,2].map(i=>({at:9+i*pace*17,types:[i],spice:i}))
 const getTaste=t=>{
    orders.advance(t)
    return firstTaste(gesture(t,guest),orders,t)
 }
 const first=orders.send(a)
 assert.equal(first.start,a.at)
 assert.equal(first.pickup,first.start+pickup*pace)
 assert.equal(first.drop,first.start+drop*pace)
 assert.equal(first.end,first.start+returnTime*pace)
 const second=orders.send(b)
 assert.equal(first.end,second.start)
 assert.equal(orders.hands,a)
 assert.equal(orders.counter,b)
 assert.equal(getTaste(first.drop-.001).course,null)
 assert.equal(getTaste(first.drop).course,a)
 assert.equal(orders.hands,null)
 assert.ok(getTaste(first.drop+2.781).scoop>.99)
 assert.ok(getTaste(first.drop+5.102).sip>.99)
 assert.ok(getTaste(first.drop+6.211).smile>.99)
 assert.equal(getTaste(second.start+.1).course,null)
 assert.equal(orders.trip,second)
 assert.equal(orders.counter,b)
 c.at=second.pickup+.1
 const third=orders.send(c)
 assert.equal(orders.counter,c)
 assert.equal(orders.hands,b)
 assert.equal(getTaste(second.drop).course,b)
 assert.equal(getTaste(third.end+417).course,c)
 assert.equal(orders.queue.length,0)
 assert.equal(orders.hands,null)
 assert.equal(orders.counter,null)
})


test('Every simmering vessel can be entered, paddled in and jumped out of, including the covered ones',()=>{
 assert.equal(simmering.length,21)
 for(const site of simmering){
    place(site.x,site.rim+.04,site.z)
    const pan=broth.pans[site.i]
    tick(.42)
    assert.equal(actions.prompt?.site,site)
    // An open pot accepts a falling rat directly. Splashing in the
    // warmer at this point also offers the ladle until the cook turns.
    const offered=site.i===potSeat&&actions.prompt.type==='paddle'
    assert.ok(actions.use(r))
    tick(.84)
    assert.equal(broth.inside,site)
    assert.equal(broth.wetness,1)
    assert.equal(actions.prompt?.type,offered?'ladle':'paddle')
    const sip=actions.prompt.extra
    assert.equal(sip.crumb.shape,'broth')
    assert.ok(actions.use(r,true))
    tick(.91)
    assert.ok(actions.current.tasted)
    assert.ok(actions.recent.has(sip.key))
    tick(1.23)
    if(offered){
       assert.equal(actions.prompt?.type,'ladle')
       assert.ok(!actions.prompt.extra)
       tick(5.1)
    }
    assert.equal(actions.prompt?.type,'paddle')
    assert.ok(!actions.prompt.extra)
    if(site.cover)assert.ok(pan.lid>.99)
    assert.ok(actions.use(r))
    tick(.61)
    assert.ok(pan.amplitude>1)
    r.jump();tick(.115)
    assert.equal(broth.inside,null)
    assert.equal(r.ground,false)
    if(site.cover){
       place(0,.91,3.505,0,true)
       tick(2)
       assert.equal(pan.lid,0)
       assert.equal(broth.pots.get(site).sealed,true)
    }
 }
})
test('Tasting serves six different cuts and skips the last two flavours on a plate',()=>{
 r.warp('kitchen');tick(.2)
 const used=new Set()
 for(let i=0;i<3;i++){
    const target=actions.prompt
    assert.equal(target.type,'taste')
    used.add(target.food)
    assert.ok(actions.use(r))
    tick(2.015)
    assert.ok(actions.recent.has(target.key))
 }
 assert.equal(used.size,3)
 place(block.x,block.y,block.z)
 assert.equal(boardFoods,6)
 for(let i=0;i<boardFoods;i++){
    assert.equal(actions.prompt?.food,i)
    assert.ok(actions.use(r))
    tick(.91)
    assert.equal(actions.current.tasted,true)
    assert.equal(actions.bites.at(-1).food,i)
    tick(1.114)
 }
 assert.equal(c.selection,0)
})
test('Tipping wine transfers the impulse, changes floor contact and leaves a spill until the next service',()=>{
 place(-1.031,.91,3.308)
 const item=actions.prompt?.item,pantry=actions.dynamics
 assert.equal([...pantry.items.values()].filter(x=>!x.stowed).length,115)
 assert.equal(pantry.items.size,127)
 assert.equal([...pantry.items.values()].filter(x=>x.liquid).length,17)
 assert.equal(item.liquid,'wine')
 assert.equal(actions.prompt.button,'Tip')
 assert.ok(actions.use(r))
 tick(2.24)
 assert.ok(item.spill)
 assert.ok(item.b.x<item.spec.x-.11)
 assert.ok(item.b.top<base+1.126)
 assert.ok(map.near(item.b.x,item.b.z).includes(item.b))
 r.warp('dining')
 assert.ok(item.spill)
 r.warp('kitchen')
 assert.equal(item.spill,null)
 assert.equal(item.b.x,item.spec.x)
 assert.equal(item.b.z,item.spec.z)
 assert.equal(item.moves,0)
})
test('Tap controls persist across a visit to the dining room',()=>{
 for(const site of handles){
    place(site.x,.94,site.z+.113)
    const part=actions.fixtures.interactive.get(site.key)
    assert.equal(actions.prompt?.key,site.key)
    assert.ok(actions.use(r));tick(1.2)
    assert.equal(part.open,true)
    assert.ok(part.f>.97)
    r.warp('dining');tick(.5)
    assert.equal(part.open,true)
    r.warp('kitchen')
    assert.equal(part.f,0)
 }
})
test('Retracting the surface you are standing on gives a takeoff impulse before it closes',()=>{
 assert.equal(ovens.length,12)
 assert.equal(drawers.length,120)
 for(const site of [drawers[14],ovens[4]]){
    const {x,z,u,v}=site,yaw=Math.atan2(-u,v)
    place(x+.316*u,0,z+.316*v,yaw)
    const control=actions.fixtures.interactive.get(site.key)
    assert.equal(actions.prompt?.key,site.key)
    assert.ok(actions.use(r))
    tick(.85)
    assert.equal(control.f,1)
    const height=site.y+(site.type==='drawer'?.166:.068)
    place(x+.203*u,height,z+.203*v,yaw,true)
    tick(.35)
    assert.equal(r.supportBlock,control.b)
    assert.ok(actions.use(r))
    assert.ok(!r.ground&&r.vel.y>2)
    tick(1.09)
    assert.equal(control.f,0)
    assert.ok(r.ground)
    assert.equal(r.pos.y,base)
 }
})
test('A rat landing on any hanging saucepan, utensil tub or plate stack can set it moving',()=>{
 assert.equal(dangling.length,38)
 for(const site of dangling){
    place(site.x,(site.hinge||site.y+site.h)+.011,site.z)
    tick(.48)
    assert.equal(actions.prompt?.key,site.key)
    const block=r.supportBlock
    assert.equal(block.swing,site.key)
    const start={...r.pos}
    assert.ok(actions.use(r))
    tick(.21)
    assert.ok(actions.fixtures.racks.has(site.key))
    assert.ok(Math.hypot(r.pos.x-start.x,r.pos.z-start.z,r.pos.y-start.y)>.00001)
    assert.equal(r.supportBlock,block)
    assert.ok(Math.abs(block.top-r.pos.y)<.00001)
    assert.ok(map.near(r.pos.x,r.pos.z).includes(block))
    tick(3.37)
    assert.equal(r.supportBlock,block)
    assert.ok(Math.hypot(r.pos.x-start.x,r.pos.z-start.z,r.pos.y-start.y)<.00001)
 }
})


test('Paws fit between the shoes. The shortest cook and his footwear stand on the step',()=>{
 for(const chef of [chefs.elder,chefs.commis,chefs.baker]){
    const {x,z,sign=1}=chef,high=chef===chefs.commis
    const y=high?chef.size*.316:0
    place(x,y,z-sign*(high?.155:.54),sign===1?Math.PI:0)
    tick(.4,{z:1})
    assert.ok(Math.abs(r.pos.y-base-y)<.001)
    assert.ok(Math.abs(r.pos.x-x)<.001)
    assert.ok((r.pos.z-z)*sign>-.027)
    assert.equal(r.supportBlock.kind,high?'step':'tile')
 }
 const shoes=map.colliders.filter(b=>b.person==='commis'&&b.kind==='shoe')
 assert.equal(shoes.length,6)
 for(const shoe of shoes)assert.ok(Math.abs(shoe.y0-base-chefs.commis.size*.316)<.00001)
})

test('A chef waits for his own oven door to close before reaching over it',()=>{
 for(const station of burners){
    together()
    const oven=ovens.find(o=>Math.abs(o.x-station.stand.x)<.361&&Math.abs(o.z-station.stand.z)<.536)
    const other=ovens.find(o=>Math.abs(o.x-oven.x)>1.7)
    const f=actions.fixtures
    for(const door of [oven,other])f.use(r,door)
    tick(.77)
    Object.assign(chef,station.stand,{z:oven.z+oven.v*.856})
    chef.place(chef);tick(.1)
    assert.ok(c.open(r))
    tick(.36)
    assert.equal(c.state,'approach')
    assert.ok(Math.abs(chef.z-oven.z)>.79)
    tick(.87)
    assert.equal(c.state,'stir')
    assert.equal(f.interactive.get(oven.key).f,0)
    assert.equal(f.interactive.get(other.key).f,1)
    assert.ok(Math.hypot(chef.x-station.stand.x,chef.z-station.stand.z)<.001)
 }
})

test('A chef cannot walk through the waiter waiting behind the bell',()=>{
 together()
 Object.assign(chef,{x:-6.055,z:1.292})
 chef.place(chef)
 tick(2,{x:-1})
 const runner=chef.traffic.lanes[2]
 assert.ok(Math.hypot(chef.x-runner.x,chef.z-runner.z)>.548)
 assert.ok(chef.x>runner.x)
})


test('Seven moves, 28 rounds, one plate. Every vegetable reaches the diner from either pan',()=>{
 for(const site of casseroles)for(const [index,hz] of hzList.entries()){
    const t=(d,input)=>tick(d,input,hz)
    together()
    const types=[index%6,(index+3)%6]
    c.carry={type:'ingredients',types}
    const s=site.side
    t(1.16,{x:s,z:1})
    t(s<0?.89:1.07,{x:s});t(.26)
    assert.equal(atStation(chef),site)
    assert.ok(c.open(r))
    t(.605)
    assert.equal(c.state,'fan')
    assert.equal(layers(c).length,strokes*each)
    assert.deepEqual(c.produce,ingredients(types))
    assert.ok(c.change(1))
    t(1.098,{use:true})
    assert.equal(c.state,'lay')
    assert.equal(c.fan.length,each)
    const done=layers(c).slice(0,each*2)
    assert.ok(c.change(-1))
    assert.deepEqual(layers(c).slice(0,each*2),done)
    t(7.442,{use:true})
    assert.equal(c.state,'baste')
    const pan=c.braising
    assert.deepEqual(pan.dish.types,types)
    assert.equal(pan.dish.fan.length,28)
    assert.deepEqual(pan.dish.fan.slice(0,each*2),done)
    assert.equal(c.progress,1)
    assert.equal(c.carry,null)
    t(.17);c.change(index%4)
    const meal=pan.dish
    assert.ok(c.open(r));t(1.111)
    assert.equal(c.state,'liftPan')
    assert.equal(manualWork(chef,c,r.clock).bowl.dish,meal)
    t(1.938)
    assert.equal(c.carry,meal)
    assert.equal(c.carry.spice,index%4)
    assert.equal(c.carry.title,'Ratatouille')
    assert.equal(pan.dish,null)
    standAt(passBell)
    assert.equal(promptFor(c,passBell),'Serve ratatouille')
    c.open(r)
    t(2.025)
    assert.equal(c.count,1)
    assert.equal(promptFor(c,passBell),'Follow the dish')
    assert.ok(map.house.meal.top>base+passBell.y+.08)
    t(1.961)
    assert.equal(map.house.meal.top,base+passBell.y+.0001)
    assert.equal(c.orders.hands.fan,meal.fan)
    t(11.081)
    assert.equal(c.orders.served.fan,meal.fan)
    assert.equal(c.orders.served.spice,index%4)
 }
})
test('Step out, sample a warm slice, visit the dining room and return to the same partially basted dish',()=>{
 for(const site of casseroles){
    together()
    c.carry={type:'ingredients',types:[5,3,1]}
    standAt(site)
    assert.ok(c.open(r));tick(6.496,{use:true});tick(.07)
    const pan=c.braising,meal=pan.dish,basted=pan.basted
    assert.ok(meal)
    assert.ok(c.progress>.046&&c.progress<1)
    assert.ok(chef.board(r));tick(2)
    place(site.x+.175,site.y+.013,site.z,0,true)
    assert.equal(actions.prompt.label,'Taste ratatouille')
    assert.equal(actions.prompt.food,meal.fan.at(-1))
    assert.ok(actions.use(r));tick(1.99)
    assert.ok(meal.sampled)
    assert.equal(pan.basted,basted)
    assert.equal(actions.bites.at(-1).food,meal.fan.at(-1))
    r.warp('dining');tick(.182)
    assert.equal(c.braisers[site.i].dish,meal)
    assert.ok(chef.greet(r));assert.ok(chef.board(r));tick(2.73)
    assert.ok(chef.inControl)
    assert.equal(atStation(chef),site)
    assert.equal(promptFor(c,site),'Finish ratatouille')
    c.open(r);tick(.519)
    assert.equal(c.state,'baste')
    assert.equal(c.braising,pan)
    assert.ok(Math.abs(basted-pan.basted)<.003)
    tick(3.03,{z:-1});tick(.32)
    assert.equal(c.progress,1)
    c.open(r);tick(3.39)
    assert.equal(c.carry,meal)
    assert.equal(c.braisers[site.i].dish,null)
 }
})
test('Unfinished prep returns to the bowl. A started sauce and an incoming order remain separate',()=>{
 together()
 const raw={type:'ingredients',types:[2,1]}
 c.carry=raw
 const p=casseroles[1]
 standAt(p)
 c.open(r);tick(2.65,{use:true})
 assert.ok(c.fan.length>0&&c.fan.length<28)
 c.cancel();tick(.2);assert.equal(c.carry,raw)
 assert.equal(c.braisers[1].dish,null)
 c.open(r);tick(6.09,{use:true})
 const first=c.braising.dish
 c.cancel();tick(.2)
 assert.ok(first)
 c.carry={type:'ingredients',types:[3]}
 assert.equal(c.open(r),false)
 assert.equal(c.braisers[1].dish,first)
 r.warp('kitchen')
 assert.equal(c.braisers[1].dish,null)
 place(p.x+.177,p.y+.012,p.z)
 assert.equal(actions.prompt.label,'Taste piperade')
 assert.ok(actions.use(r));tick(2.17)
 assert.equal(actions.bites.at(-1).food,1)
})


test('Each oven rack slides out. Run from the floor to the pastry and sample the nearest one',()=>{
 for(const [i,site] of ovens.entries()){
    const {x,z,v}=site
    const hz=hzList[i%hzList.length]
    const door=actions.fixtures.interactive.get(site.key)
    place(x,0,z+.36*v,v===1?0:Math.PI)
    assert.ok(actions.use(r))
    tick(1,{},hz)
    assert.equal(door.b.travel,rackTravel)
    r.jump()
    tick(.42,{z:1,vault:true},hz)
    tick(.39,{},hz)
    assert.equal(r.supportBlock,door.b)
    assert.ok(r.ground&&r.pos.y>base+.209)
    const pastry=actions.prompt.extra
    assert.equal(pastry.oven,site)
    assert.equal(pastry.crumb.kind,['crescent','long','tart'][site.j+1])
    assert.ok(actions.use(r,true))
    tick(1,{},hz)
    assert.ok(actions.current.tasted)
    assert.equal(actions.bites.at(-1).oven,site.key)
    tick(1,{},hz)
    assert.ok(door.open)
    assert.equal(actions.prompt.extra,undefined)
    assert.ok(actions.use(r))
    tick(1.208,{},hz)
    assert.equal(door.b.travel,0)
    assert.equal(door.f,0)
 }
})
test('A loose ingredient can be sampled or nudged. A moving rat can abandon a taste before taking a bite',()=>{
 const menu=[
    ['lemon',-.182,.91,3.374,3.927],
    ['butter',-4.356,.9535,-6.268,0],
    ['garlic',-.522,.91,3.4804,1.9635],
    ['tomato',.519,.937,3.0426,2.749],
    ['carrot',-5.391,.904,3.534,0],
    ['cream',-.681,.91,3.235,0],
    ['cheese',-4.9223,.971,-5.89955,1.9635]
 ]
 for(const [kind,...where] of menu){
    place(...where)
    const p=actions.prompt,item=p.item
    assert.equal(p.type,'nudge')
    assert.equal(p.extra.crumb.kind,kind)
    assert.ok(actions.use(r,true))
    tick(1)
    assert.equal(actions.bites.at(-1).crumb.kind,kind)
    assert.equal(item.moves,0)
 }
 place(-.182,.91,3.374,3.927)
 assert.ok(actions.use(r,true))
 tick(.13)
 tick(.17,{x:-1})
 assert.equal(actions.current,null)
 assert.equal(actions.bites.length,0)
})
test('Torn pastry, citrus, herb, dairy and sauce samples contain finite hand-scale geometry',()=>{
 for(const shape of ['flaky','bread','lemon','cream','jam','clove','cheese','butter','herb','spice','broth']){
    const g=mouthful({shape,color:0xb41429})
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
    g.computeBoundingSphere()
    assert.ok(g.boundingSphere.radius>.328&&g.boundingSphere.radius<1.6)
 }
})


test('The hat cutaway changes the lens without lifting the hat or taking over a working station',()=>{
 for(const hz of hzList){
    r.warp('kitchen')
    assert.equal(chef.toggleInside(r),false)
    assert.ok(chef.board(r))
    tick(.97,{},hz);assert.equal(chef.toggleInside(r),false)
    tick(1.61,{},hz);assert.equal(chef.cutaway,0)
    assert.ok(chef.toggleInside(r))
    tick(.61,{},hz)
    assert.equal(chef.cutaway,1);assert.equal(timing(chef).open,0)
    tick(.659,{sniff:true},hz)
    assert.equal(timing(chef).open,1);assert.equal(chef.inside,true)
    tick(.611,{},hz);assert.equal(timing(chef).open,0)
    assert.ok(c.open(r));tick(.71,{},hz)
    assert.equal(c.state,'select');assert.equal(chef.toggleInside(r),false)
    tick(.18,{dive:true},hz)
    assert.equal(c.state,'free');assert.equal(chef.cutaway,1)
    assert.ok(chef.toggleInside(r));tick(.69,{},hz)
    assert.equal(chef.cutaway,0)
    assert.ok(chef.toggleInside(r));tick(.581,{z:1},hz)
    assert.ok(chef.speed>1);assert.equal(chef.cutaway,1)
    assert.ok(chef.board(r));tick(1.79,{},hz)
    assert.equal(chef.inside,false);assert.equal(chef.cutaway,0)
    assert.equal(chef.mode,'rat')
 }
})

