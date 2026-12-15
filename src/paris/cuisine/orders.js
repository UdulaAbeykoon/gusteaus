import {ease,clamp,mix} from '../../run.js'
import {passage,pauseAtCrossing} from './expedite.js'
import {passBell} from './stations.js'
import {seats,tables,placeAt} from '../house/layout.js'

export const plumes=7
export const patron='judge'
const table=tables[11]
const seat=seats(table).find(c=>c.guest?.id===patron)
const [x,z]=placeAt(seat,seat,0,-.576)
export const placeSetting={x,y:.7747,z}
export const pace=.424,pickup=3.94,drop=28.06,returnTime=52
const {PI}=Math
export const serviceLane=.581
// The waiter walks out with the bowl, turns to the open side of the
// table and returns on the same lane. The turn has a dedicated pair of
// steps, with a short backwards step to get clear of the linen.
function travel(t,start,end){
 const ramp=1.863
 const q=clamp(t-start,0,end-start),n=end-start
 const edge=x=>x*x*x*(1-.5*x)
 const d=q<ramp?ramp*edge(q/ramp):q>n-ramp?n-ramp-ramp*edge((n-q)/ramp):q-.5*ramp
 return d/(n-ramp)
}
const take=(q,a,b,c,d)=>ease(a,b,q)-ease(c,d,q)
const startZ=1.292
export function route(q){
 const crossing=travel(q,8.31,22.93)-travel(q,33.111,47.731)
 const step=take(q,5.49,9.083,46.94,50.29)
 const serve=take(q,21.318,25.001,31.804,35.069)
 const yaw=-PI/2*take(q,6.281,10.106,19.806,24.317)+
    .248*take(q,19.806,24.317,31.046,35.323)+
    PI/2*take(q,31.046,35.323,45.278,50.19)
 return {
    x:mix(passBell.x,x-.142,crossing),
    z:startZ+(serviceLane-startZ)*step+(z-.579-serviceLane)*serve,
    yaw
 }
}
export function progress(q){
 const collect=take(q,.59,3.83,4.171,5.893)
 const lower=take(q,25.351,27.991,28.218,30.88)
 const touch=take(q,2.884,3.824,28.296,29.167)
 const grip=take(q,.687,3.413,29.181,31.031)
 const bend=take(q,.258,3.467,4.212,6.252)
 const lean=take(q,24.964,27.681,28.627,31.343)
 const smile=take(q,24.816,26.495,30.13,31.948)
 return {collect,lower,touch,grip,bend,lean,smile}
}

// Route and inventory share one clock. Even if the player stays by the
// stove, moves between rooms or rings again on a return trip, each order
// changes hands exactly once. Only unfinished trips and the last dish on
// the linen need to be kept in memory.
export class Orders{
 constructor(house){this.house=house;this.reset()}
 reset(){
    this.covers=new Map()
    this.primary={served:null,arrival:0,trip:null,q:0}
    this.queue=[];this.counter=this.hands=null
    this.previous=null;this.trip=null;this.foot=this.q=0;this.serial=0
 }
 // Track the same steam through the cook, the waiter and the diner.
 // Up to four meals on linen and two in service can coexist.
 get nextSlot(){
    let slot=this.serial%plumes
    for(let i=0;i<plumes;i++){
       let held=this.served?.slot===slot||this.queue.some(o=>o.order.slot===slot)
       for(const c of this.covers.values())if(c.served?.slot===slot)held=true
       if(!held)break
       slot=(slot+1)%plumes
    }
    return slot
 }
 reserve(order){
    order.slot=this.nextSlot
    this.serial++
 }
 // The original place setting remains directly accessible for the
 // first table's bowl, steam and spoon. Trip timing belongs to the room.
 get served(){return this.primary.served}
 set served(meal){this.primary.served=meal}
 get arrival(){return this.primary.arrival}
 set arrival(t){this.primary.arrival=t}
 atSeat(id){return id===patron?this.primary:this.covers.get(id)}
 setting(id){
    if(!this.atSeat(id))this.covers.set(id,{served:null,arrival:0,trip:null,q:0})
    return this.atSeat(id)
 }
 place(id,order){
    if(this.atSeat(id)?.trip)return false
    this.reserve(order)
    const cover=this.setting(id)
    cover.served=order;cover.arrival=order.at
    return true
 }
 send(order,site){
    const road=passage(site),id=road?site.guest:patron
    const extra=road?.extra||0
    if(order.art)order.turn=(road?.site.seat||seat).a
    else if(road)order.turn=road.goal.yaw
    this.reserve(order)
    const start=Math.max(order.at,this.queue.at(-1)?.end??0)
    const ticket={id,road,order,start,delay:0,pickup:start+pace*pickup,drop:start+pace*(drop+extra),end:start+pace*(returnTime+2*extra)}
    this.queue.push(ticket)
    const cover=this.setting(id)
    cover.trip??=ticket
    this.advance(order.at)
    return ticket
 }
 advance(t){
    if(!this.queue.length)return
    const dt=t-(this.previous??t)
    this.previous=t
    if(this.trip?.id==='lucien'){
       const wait=pauseAtCrossing(this,this.house?.serviceFrame?.(),t,dt,pace)
       if(wait>0){
          this.trip.delay+=wait
          if(this.foot<drop)this.trip.drop+=wait
          this.trip.end+=wait
          for(let j=1;j<this.queue.length;j++){
             const b=this.queue[j]
             b.start+=wait;b.pickup+=wait;b.drop+=wait;b.end+=wait
          }
       }
    }
    while(this.queue.length&&t>=this.queue[0].drop){
       const first=this.queue[0]
       const cover=this.atSeat(first.id)
       cover.served=first.order;cover.arrival=first.drop
       if(t<first.end)break
       this.queue.shift()
       cover.trip=this.queue.find(o=>o.id===first.id)||null
       cover.q=0
    }
    this.trip=this.queue[0]||null
    // Clear the place setting as the next service leaves the pass.
    const trip=this.trip
    this.foot=trip?(t-trip.start-trip.delay)/pace:0
    this.q=trip?.road?trip.road.cue(this.foot):this.foot
    if(trip&&t>=trip.drop)this.q=drop+(t-trip.drop)/pace
    if(trip){
       const cover=this.atSeat(trip.id)
       cover.q=this.q
       if(t>=trip.start&&t<trip.drop)cover.served=null
    }
    this.counter=this.queue.find(o=>t<o.pickup)?.order||null
    this.hands=trip&&t>=trip.pickup&&t<trip.drop?trip.order:null
 }
}
