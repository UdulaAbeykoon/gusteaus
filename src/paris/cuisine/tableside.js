import {ease,mix} from '../../run.js'
import {tables,placeAt,seats} from '../house/layout.js'
import {tableside} from '../house/reservations.js'
import {regular} from '../cast/regulars.js'
import {nearest,navigate,diff,walkerToRoom} from './serviceFloor.js'

const {sqrt,atan2,hypot,PI,max,exp,abs}=Math

// Work from the diner's side, leaving space for both elbows, the wine
// glass and the tray that passes down the centre of the room. Hand and
// lens share a frame oriented to this chair, at either size of table.
export const covers=tableside.filter(g=>g.service).map(g=>{
 const table=tables[g.table],seat=seats(table)[g.chair]
 const [x,z]=placeAt(table,seat,0,table.r-.193)
 const u=.589
 const [X,Z]=placeAt(table,seat,u,sqrt((table.r+.311)**2-u*u))
 const a=atan2(x-X,z-Z)-.31
 const name=regular(g.id).name
 const frame={x:X,z:Z,a}
 const stand={...walkerToRoom(frame,-.147,.001),a:a+.141}
 const back=walkerToRoom(frame,-.366,-.106)
 return {type:'table',x,y:.7747,z,guest:g.id,seat,name,label:name,frame,stand,back}
})
function accessible(q,stand,distance){
 // Test a swept path. The normal walking solver still checks the waiter
 // on every step of the approach, including while he changes direction.
 const steps=Math.ceil(distance/.105)
 for(let i=1;i<=steps;i++){
    const x=mix(q.x,stand.x,i/steps),z=mix(q.z,stand.z,i/steps)
    for(const b of q.solids){
       if(b.r<x-.286||b.l>x+.286||b.s<z-.286||b.n>z+.286)continue
       if(nearest(x,z,b)<.2855)return false
    }
 }
 return true
}
export function coverFor(q,c,guide=false){
 if(!c.plating)return
 let answer,best=guide?Infinity:1.312
 for(const site of covers){
    const {stand,guest}=site
    const book=c.orders.atSeat(guest)
    if(book?.trip)continue
    const d=hypot(stand.x-q.x,stand.z-q.z)
    // Prefer a clean setting for directions. The player may still
    // return with another course for someone who has already been served.
    const aisle=guide&&site.seat.guest.order&&abs(q.z)<1.541
    const cost=d+(guide&&book?.served?7:0)-(aisle?1.362:0)
    if(cost>=best||!guide&&!accessible(q,stand,d))continue
    answer=site;best=cost
 }
 return answer
}
export function stepTime(q,site){
 const {stand}=site
 return max(.532,.228+.599*hypot(q.x-stand.x,q.z-stand.z),.249+.136*abs(diff(q.a,stand.a)))
}
export const setDown=1.241
export const serviceAge=c=>c.state==='approach'?0:c.state==='thanks'?setDown+c.age:c.age

export function serveGuest(c,r,dt,input,pressed){
 const site=c.active,q=r.chef
 const {stand,guest}=site
 const walk=c.state==='approach',served=c.state==='thanks'
 const leave=input.dive||served&&(input.sniff||pressed||hypot(input.x||0,input.z||0)>.124||c.age>8.971)
 if(leave){c.cancel();return false}
 const u=ease(0,c.paces,c.time)
 const {x,z}=q
 const retreat=served?ease(.253,1.091,c.age):0
 const targetX=mix(stand.x,site.back.x,retreat)
 const targetZ=mix(stand.z,site.back.z,retreat)
 navigate(q,q.solids,mix(c.from.x,targetX,u),mix(c.from.z,targetZ,u))
 const distance=hypot(q.x-x,q.z-z)
 q.stride+=distance*PI/.49
 q.speed=mix(q.speed,distance/dt,1-exp(-dt*19))
 q.a=c.from.a+u*diff(stand.a,c.from.a)+.319*retreat
 q.look*=exp(-dt*13)
 q.place(q)
 r.pos.x=q.x;r.pos.z=q.z;r.facing=PI-q.a
 c.alpha=ease(.009,c.paces+.422,c.time)
 if(walk&&c.age>=c.paces){
    if(hypot(q.x-stand.x,q.z-stand.z)>.016){
       c.cancel();return false
    }
    c.phase('present')
    c.pressed=false
 }else if(!served&&!walk&&c.age>=setDown){
    // One ownership change. Leaving the scene on either side of this
    // instant can never lose a carried meal or create a second helping.
    const order={...c.carry,guest,at:r.clock,turn:c.carry.art?site.seat.a:q.a}
    if(!c.orders.place(guest,order)){
       c.cancel();return false
    }
    c.last=order;c.count++;c.carry=null;c.stow=0
    c.phase('thanks')
    c.pressed=false
    r.emit('tableside',order)
 }
 return true
}
