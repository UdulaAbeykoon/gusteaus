import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makePorter} from './porter-rig.mjs'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {Orders,drop,pace,pickup,returnTime} from '../src/paris/cuisine/orders.js'
import {furniture,nearest} from '../src/paris/cuisine/serviceFloor.js'
import {covers} from '../src/paris/cuisine/tableside.js'
import {passBell} from '../src/paris/cuisine/stations.js'
import {specials,nextAction} from '../src/paris/cuisine/tickets.js'
import {promptFor} from '../src/paris/cuisine/guidance.js'
import {envelope,aisle} from '../src/paris/house/aisle.js'
import {runnerStep} from '../src/paris/house/deliveryMotion.js'
import {tableSound} from '../src/paris/house/tablesound.js'
import {base} from '../src/paris/house/layout.js'
import {atBeat} from '../src/paris/house/promenade.js'

const map=createMap(),r=new Explorer(map)
const {cooking:c,chef}=r
const tick=n=>{for(let j=0;j<n;j++)r.step(1/60,{})}
const meal=(i,at=0)=>({type:'meal',title:specials[i].dish,at,types:i===3?[6]:[1,2,1],
   course:specials[i].course,spice:specials[i].spice,flavour:specials[i].flavour})
function pin(i){
   const book=c.tickets
   assert.ok(book.read(r))
   for(let n=0;n<4&&book.index!==i;n++)book.turn(r,1)
   book.close(r,true)
}
function ring(i,food=i){
   r.warp('kitchen');r.clock=0;chef.board(r);tick(172)
   pin(i);Object.assign(chef,passBell.stand);c.carry=meal(food)
   assert.equal(promptFor(c,passBell),'Send to '+specials[i===food?i:0].name)
   assert.ok(c.open(r))
   tick(137)
   return c.orders.trip
}
test('Each slip travels with its own plate when the chef changes their mind after ringing',()=>{
 for(const [i,t] of specials.entries()){
    const trip=ring(i)
    assert.equal(trip.id,t.id)
    assert.equal(nextAction(r,t),'The waiter is on his way')
    const next=specials[(i+1)%4]
    pin(next.index)
    tick(Math.floor((trip.drop-r.clock)*60)-1)
    assert.equal(c.tickets.memory.size,0)
    assert.equal(c.orders.hands,c.last)
    tick(3)
    assert.equal(c.orders.atSeat(t.id).served,c.last)
    assert.equal(c.tickets.memory.get(t.id),c.last)
    assert.equal(c.tickets.pin,next)
    assert.ok(c.last.favourite)
    if(i)assert.equal(c.orders.served,null)
 }
 const trip=ring(2,3)
 assert.equal(trip.id,'judge')
 tick(790)
 assert.equal(c.tickets.memory.size,0)
 assert.equal(c.tickets.pin,specials[2])
 assert.equal(c.orders.served,c.last)
})
test('A queued waiter reserves only the requested seats and leaves other dishes and their steam intact',()=>{
 const a=new Orders()
 const t=a.send(meal(1),specials[1].seat)
 const u=a.send(meal(2,t.pickup+.1),specials[2].seat)
 assert.equal(a.hands,t.order)
 assert.equal(a.counter,u.order)
 assert.equal(a.place(t.id,meal(1,2)),false)
 assert.equal(a.place(u.id,meal(2,2)),false)
 const soup=meal(3,2),tomato=meal(0,2)
 assert.ok(a.place('oscar',soup))
 assert.ok(a.place('judge',tomato))
 a.advance(t.drop)
 assert.equal(a.atSeat(t.id).served,t.order)
 assert.equal(a.atSeat(t.id).q,drop)
 assert.equal(a.atSeat('judge').q,0)
 assert.equal(a.hands,null)
 assert.equal(a.counter,u.order)
 assert.equal(a.served,tomato)
 a.advance(t.end)
 assert.equal(a.trip,u)
 assert.equal(a.atSeat(t.id).trip,null)
 assert.equal(a.atSeat(t.id).q,0)
 a.advance(u.end+1)
 assert.equal(a.trip,null)
 assert.equal(a.queue.length,0)
 const plates=covers.map(s=>a.atSeat(s.guest).served)
 assert.deepEqual(plates,[tomato,t.order,u.order,soup])
 assert.equal(new Set([...plates.map(p=>p.slot),a.nextSlot]).size,5)
 a.reset()
 for(const s of covers)assert.ok(!a.atSeat(s.guest)?.served)
})

test('At all four tables both feet land, wrists reach their marks and plates meet the linen',async()=>{
 const actor=await makePorter(true),shape=envelope(map,true)
 const solids=furniture(map)
 const a=new Orders()
 for(const s of covers){
    a.reset()
    const trip=a.send(meal(0),s)
    const extra=trip.road?.extra||0
    assert.equal(trip.end,pace*(returnTime+2*extra))
    const sample=step=>{
       const t=step*pace
       a.advance(t)
       const p=runnerStep(actor,a.q,t,trip,a.foot)
       p.held=!!a.hands
       actor.root.updateWorldMatrix(true,true);shape.pose(actor.rig,p)
       return p
    }
    for(let f=0;f<returnTime+extra*2;f+=.25){
       const p=sample(f)
       for(const limb of [...actor.rig.arms,...actor.rig.legs])assert.ok(limb.sample.margin>0,s.name+' '+f)
       for(const b of shape.pieces)assert.ok(map.near(b.x,b.z).includes(b))
       if(f>9&&f<46+extra*2)for(const b of solids){
          if(p.x<b.l-.31||p.x>b.r+.31||p.z<b.n-.31||p.z>b.s+.31)continue
          assert.ok(nearest(p.x,p.z,b)>.264,s.name+' '+b.kind+' '+f)
       }
    }
    // Sample the exact moment of contact independently of render rate.
    a.reset()
    const b=a.send(meal(0),s)
    for(const [step,target] of [[pickup,passBell],[drop+extra,s]]){
       const p=runnerStep(actor,b.road?.cue(step)??step,step*pace,b,step)
       const cup=p.cup.applyAxisAngle(actor.root.up,p.yaw).add(actor.root.position)
       assert.ok(Math.hypot(target.x-cup.x,target.y-cup.y,target.z-cup.z)<.0002)
    }
 }
})

test('The cloche and the crêpe are clear of each other at the crossing, including a player who stops to watch',async()=>{
 const man=await makePorter(),lane=aisle(man,map)
 const orders=new Orders({serviceFrame:()=>man.frame})
 let waited=false,stopped=false
 for(const [b,loiter] of [[80,false],[3,false],[1,false],[54,false],[68,false],[5,true],[69,true],[41,true]]){
    const start=atBeat(b)
    const actor={clock:start,pos:{x:-10.47,z:loiter?-.32:-3.584,y:base},cooking:{orders}}
    orders.reset()
    const sent=orders.send(meal(2,start),covers[2])
    lane.advance(actor)
    const dt=1/24
    for(let j=1;j<912;j++){
       actor.clock=start+dt*j
       if(j===213)actor.pos.z=-3.333
       orders.advance(actor.clock)
       const frame=lane.advance(actor)
       if(!orders.trip)break
       if(frame.waiting)stopped=true
       const p=sent.road.route(orders.foot)
       const tray=lane.pieces.find(b=>b.kind==='salver')
       assert.ok(Math.hypot(p.x-frame.x,p.z-frame.z)>.575)
       assert.ok(Math.hypot(p.x-tray.x,p.z-tray.z)>.461)
       if(orders.hands){
          const x=p.x+Math.sin(p.yaw)*.416,z=p.z+Math.cos(p.yaw)*.416
          assert.ok(Math.hypot(x-tray.x,z-tray.z)>.37)
          assert.ok(Math.hypot(x-frame.x,z-frame.z)>.458)
       }
    }
    if(sent.delay>.091)waited=true
    assert.equal(orders.trip,null)
    assert.equal(orders.atSeat(sent.id).served,sent.order)
 }
 assert.ok(stopped&&waited)
})

test('The setting, first bite and reaction stay with the guest while the waiter waits or queues a second plate',()=>{
 const frame={x:-9.658,z:-.34}
 const book=new Orders({serviceFrame:()=>frame})
 const ticket=book.send(meal(2),covers[2])
 const stats={},settings=[]
 const sound=tableSound({ring:()=>{},puff:()=>{},rand:()=>.5},stats)
 const ear={x:-13,y:base+1.29,z:-3}
 let start,second
 for(let j=0;j<4500;j++){
    const time=j/60
    frame.time=time
    frame.z=time<8||time>17&&time<26?-.34:-2.3
    book.advance(time)
    if(j===181)second=book.send(meal(1,time),covers[1])
    const pulse=stats.settings,sip=stats.sips
    sound(book,ear,()=>1,()=>0,time)
    if(stats.settings!==pulse){start=time;settings.push(start)}
    if(stats.sips!==sip)assert.ok(Math.abs(time-start-5.005)<.018)
    if(j===340)assert.equal(book.hands,ticket.order)
    if(j===1260)assert.ok(book.foot<38.51&&book.q>39)
 }
 assert.ok(ticket.delay>4.03)
 assert.equal(second.start,ticket.end)
 for(const [i,t] of [ticket,second].entries())assert.ok(Math.abs(settings[i]-t.drop)<.017)
 for(const event of ['pickups','settings','spoons','sips','reactions'])assert.equal(stats[event],2,event)
 assert.equal(book.queue.length,0)
})
