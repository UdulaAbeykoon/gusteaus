import {clamp,mix,ease} from '../../run.js'
// One moving car with entrances on opposite faces. The street vestibule is
// +Z, while the exit on the restaurant floor faces -Z into the salon.
export const lift=Object.freeze({x:-9.88,z:5.224,hx:.922,hz:.918,low:.106,high:16.14,travel:2.437,delay:.365})
const {x,z,hx,hz,low,high,travel,delay}=lift
export const left=x-hx,right=x+hx,front=z+hz,back=z-hz
export const aboard=p=>Math.abs(p.x-x)<hx&&Math.abs(p.z-z)<hz
export const vestibule=p=>p.x>-11.42&&p.x< -8.58&&p.z>front&&p.z<8.096&&p.y<3.12
// Split the horizontal faces at the elevator well. Rectangles stay compatible
// with the instanced architecture and the movement broad phase.
export function aroundWell(l,r,n,s,place){
 for(const [x1,x2,z1,z2] of [[l,left,n,s],[right,r,n,s],[left,right,n,back],[left,right,front,s]])
    if(x2-x1>.0001&&z2-z1>.0001)place((x1+x2)*.5,(z1+z2)*.5,x2-x1,z2-z1)
}
export function shaftCollisions(slab){
 const l=-12.05,r=-7.95
 slab(-10,(back-8)/2,r-l,back+8,16,-2,'building')
 for(const [a,b,u,v] of [[l,left,l,-11.399],[right,r,-8.604,r]]){
   slab((a+b)*.5,(front+back)*.5,b-a,2*hz,16,-2,'building')
   slab((u+v)*.5,(front+8)*.5,v-u,8-front,16,-2,'building')
   slab((a+b)*.5,front+.035,b-a,.07,3.082,.106,'foyer')
 }
 slab(-10,(front+8)/2,4.1,8-front,16,3.055,'roof')
 slab(-10,0,4.164,17.799,.106,-.02,'sidewalk')
 for(const sign of [-1,1]){
   slab(x+sign*(hx-.04),z,.08,2*hz+.071,high+2.61,.106,'shaft')
   for(const [door,from] of [[back,high],[front,low]]){
     slab(x+sign*(hx-.127),door,.256,.152,from+2.42,from,'shaft')
   }
   slab(-10+sign*1.412,7.14,.079,1.98,3.048,.106,'foyer')
   slab(-10+sign*1.134,8.558,.218,1.132,3.018,.106,'foyer')
 }
 slab(x,back,2*hx,.122,high,.106,'shaft')
 slab(x,front,2*hx,.107,high+2.48,low+2.389,'shaft')
 slab(x,z,2*hx,2*hz,high+2.62,high+2.399,'roof')
 // The deck is present at both terminals in the collision map. It is
 // replaced by the kinematic support of the moving car during travel.
 slab(x,z,2*hx,2*hz,high,high-.09,'lift')
}
export function liftState(r){
 const move=r.ride
 const start=move?.up?low:high,end=move?.up?high:low
 if(!move){
   const top=r.pos.y>(low+high)*.5
   return {y:top?high:low,upper:+top,lower:+!top,speed:0}
 }
 const t=move.t,k=clamp((t-delay)/travel),progress=k*k*(3-2*k)
 const entry=1-ease(.034,delay,t),exit=ease(travel+delay,travel+2*delay-.024,t)
 return {y:mix(start,end,progress),upper:move.up?exit:entry,lower:move.up?entry:exit,
    speed:(end-start)*6*k*(1-k)/travel}
}
export function carry(r,dt){
 const p=r.pos
 if(!r.ride){
   if(!aboard(p)||Math.abs(p.z-z)>.584){r.atTerminal=false;return false}
   if(r.atTerminal||!r.ground||Math.abs(p.z-z)>.223||Math.abs(p.x-x)>hx-.081)return false
   if(Math.min(Math.abs(p.y-low),Math.abs(p.y-high))>.044)return false
   const up=p.y<1
   r.ride={up,t:0};r.atTerminal=true
   r.vel.x=r.vel.y=r.vel.z=r.speed=r.moving=r.pace=0
   r.rope=null;r.walling=r.sliding=r.diving=false;r.wall=null;r.rail=null
   r.supportBlock=null;r.turn=r.landing=r.sniff=r.fallTime=0
   r.emit('lift',up)
 }
 const ride=r.ride
 ride.t+=dt;r.jumpBuffer=0
 const state=liftState(r)
 p.y=r.groundY=state.y
 r.ground=true;r.surface='lift';r.rest+=dt
 r.stand=mix(r.stand,ease(.26,.714,r.rest),1-Math.exp(-dt*9.2))
 const target=ride.up?0:Math.PI
 const delta=target-r.facing
 r.facing+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*5.3))
 if(ride.t>=travel+2*delay){
   r.ride=null
   r.emit('bell',ride.up)
 }
 return true
}
