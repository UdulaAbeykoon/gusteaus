import test from 'node:test'
import assert from 'node:assert/strict'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {tableSound} from '../src/paris/house/tablesound.js'
import {base,placeAt,pass} from '../src/paris/house/layout.js'
import {plumes,patron} from '../src/paris/cuisine/orders.js'
import {covers,coverFor,setDown} from '../src/paris/cuisine/tableside.js'
import {nearest,walkerToRoom} from '../src/paris/cuisine/serviceFloor.js'
import {atDinner} from '../src/paris/cuisine/tables.js'
import {firstTaste,gesture} from '../src/paris/house/conversation.js'
import {manualWork} from '../src/paris/cuisine/workMotion.js'
import {promptFor} from '../src/paris/cuisine/guidance.js'
const map=createMap(),events=[]
const r=new Explorer(map,(key,value)=>events.push([key,value]))
const {chef,cooking:c}=r
const step=(n,input={},hz=60)=>{for(let i=0;i<n;i++)r.step(1/hz,input)}
const stock={type:'meal',pan:0,title:'Potage maison',types:[1,6],spice:1}
const sweet={type:'meal',title:'Crêpe au chocolat',types:[],spice:0,course:'crepe',flavour:2,catch:'clean'}
function entry(food=stock){
 r.warp('kitchen');r.clock=0;chef.board(r);step(166)
 c.carry={...food};events.length=0
}
function byTable(){
 entry()
 step(58,{z:1});step(447,{x:-1});step(15)
 assert.equal(r.room,'dining')
 assert.equal(coverFor(chef,c)?.guest,patron)
}

const waypoints={
 judge:[[-14.11,.609]],
 man:[[-21.34,.591],[-22.672,-.723],[-22.719,-1.656]],
 lucien:[[-8.49,.522],[-10,-1.43],[-11.43,-2.92],[-11.838,-3.46]],
 oscar:[[-22.65,.591],[-23.341,1.575],[-23.367,2.39],[-22.872,2.967],[-22.87,3.46],[-23.522,4.122],[-23.584,4.631],[-23.22,4.942],[-22.948,5.024]]
}
function walkTo(x,z,hz=60){
 let f=0
 for(;f<12*hz;f++){
    const dx=x-chef.x,dz=z-chef.z
    if(Math.hypot(dx,dz)<.039)break
    r.step(1/hz,{x:dx*5,z:-dz*5})
 }
 return f<12*hz
}

test('Walk from the counter to each open setting without crossing tables, columns or curtains',()=>{
 assert.equal(covers.length,4)
 for(const hz of [30,60,144])for(const site of covers){
    entry(site.guest==='lucien'?sweet:stock)
    assert.equal(coverFor(chef,c),undefined)
    const meal=c.carry
    for(const [x,z] of [[-.54,.617],[-7,.597],...waypoints[site.guest]])assert.ok(walkTo(x,z,hz),site.name)
    step(12,{},hz)
    assert.equal(coverFor(chef,c),site)
    assert.equal(promptFor(c,site),'Serve '+site.name)
    assert.ok(c.open(r));assert.equal(c.active,site)
    let landed=false
    const [X,Z]=placeAt(site.seat,site.seat,0,-.576)
    for(let i=0;i<3.36*hz;i++){
       const motion=manualWork(chef,c,r.clock)
       const before=c.state==='present'&&c.age+1/hz>=setDown
       if(before){
          const {pos}=motion.bowl
          const {x,z}=walkerToRoom(chef,pos.x,pos.z)
          assert.ok(Math.hypot(x-X,pos.y-.7747,z-Z)<.003)
          assert.equal(motion.bowl.dish,meal)
       }
       step(1,{},hz)
       for(const b of chef.solids)assert.ok(nearest(chef.x,chef.z,b)>.28597,b.kind)
       if(before)landed=true
       assert.equal(c.count,Number(landed))
       assert.equal(c.carry,landed?null:meal)
    }
    assert.ok(landed)
    assert.equal(c.state,'thanks')
    assert.equal(c.last.guest,site.guest)
    assert.equal(c.orders.atSeat(site.guest).served,c.last)
    assert.equal(c.last.types,meal.types)
    assert.equal(c.last.flavour,meal.flavour)
    assert.equal(c.orders.queue.length,0)
    assert.equal(events.filter(([key])=>key==='tableside').length,1)
    step(4,{x:1},hz)
    assert.equal(c.state,'free')
    assert.equal(c.count,1)
 }
})
test('Stepping away or leaving the toque changes ownership only at actual plate contact',()=>{
 for(const jump of [false,true])for(const t of [.261,1.021,1.254,1.859,3.24]){
    byTable()
    const original=c.carry
    c.open(r)
    step(Math.round(60*(c.paces+t)))
    const served=t>setDown
    if(jump)assert.ok(chef.board(r))
    else step(1,{dive:true})
    step(144)
    assert.equal(c.state,'free')
    assert.equal(chef.mode,jump?'rat':'cook')
    assert.equal(c.carry,served?null:original)
    assert.equal(c.count,Number(served))
    assert.equal(c.orders.served,served?c.last:null)
    assert.equal(c.orders.queue.length,0)
 }
})
test('Queued bell service retains its own place and steam alongside personal delivery',()=>{
 byTable()
 const book=c.orders
 const order={...stock,at:r.clock}
 const dispatch=book.send(order)
 assert.equal(coverFor(chef,c),undefined)
 assert.ok(!book.place(patron,{...stock,at:r.clock}))
 const extra=covers.filter(s=>s.guest!==patron)
 for(const {guest} of extra)assert.ok(book.place(guest,{...sweet,at:r.clock}))
 const next={...stock,at:dispatch.pickup+.334}
 book.send(next)
 assert.equal(book.hands,order)
 assert.equal(book.counter,next)
 const slots=[book.hands.slot,book.counter.slot,book.nextSlot,...extra.map(s=>book.atSeat(s.guest).served.slot)]
 assert.equal(new Set(slots).size,slots.length)
 assert.ok(slots.every(n=>n>=0&&n<plumes))
 book.advance(dispatch.end*3)
 assert.equal(book.served,next)
 for(const {guest} of extra)assert.equal(book.atSeat(guest).served.course,'crepe')
 assert.equal(coverFor(chef,c).guest,patron)
 r.warp('kitchen')
 for(const s of covers)assert.ok(!book.atSeat(s.guest)?.served)
 assert.equal(book.nextSlot,0)
})
test('The meal on each plate can be tasted as the rat and still drives its own first bite',()=>{
 entry()
 const orders=c.orders
 for(const [i,s] of covers.entries()){
    const plate={...(i%2?stock:sweet),at:r.clock+i}
    assert.ok(orders.place(s.guest,plate))
    const time=plate.at+5.16
    const a=firstTaste(gesture(time,s.seat.guest),orders.atSeat(s.guest),time)
    assert.ok(a.sip>.999)
    assert.equal(a.course,plate)
    const picks=[]
    Object.assign(r.pos,{x:s.x,y:base+.813,z:s.z})
    atDinner(r,bite=>picks.push(bite))
    assert.equal(picks[0].type,'taste')
    assert.equal(picks[0].course,plate)
    assert.equal(picks[0].guest,s.guest)
 }
})
test('When the first taste is over control comes back even with the action key held',()=>{
 byTable()
 step(866,{use:true})
 assert.equal(c.count,1)
 assert.equal(c.state,'free')
 assert.equal(c.carry,null)
 assert.ok(chef.x<pass&&chef.inControl)
})
test('Each spoon, sip and reaction sounds once, timed to the diner who was served',()=>{
 const tone=[],stats={}
 const add=(...args)=>tone.push(args)
 const update=tableSound({ring:add,puff:add,china:[],round:[],clink:[],rand:()=>.5},stats)
 entry()
 const ear={x:chef.x,y:base+1.234,z:chef.z}
 const hear=t=>update(c.orders,ear,()=>1,()=>0,t)
 for(const [i,site] of covers.entries()){
    const at=i*14+.5
    hear(at-.033)
    c.orders.place(site.guest,{...stock,at,guest:site.guest})
    for(let f=0;f<389;f++){hear(at+f/60);hear(at+f/60)}
    for(const k of ['spoons','sips','reactions','settings'])assert.equal(stats[k],i+1)
 }
 assert.ok(tone.length>32&&tone.every(args=>args.every(t=>Array.isArray(t)||Number.isFinite(t))))
 assert.equal(stats.pickups,0)
 assert.equal(stats.deliverySteps,0)
})
