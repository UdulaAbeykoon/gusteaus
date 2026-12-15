import {clamp,mix,ease} from '../run.js'
// The centre of the torso follows an arc under a horizontal cable. Distances
// are in metres. The reach is separate from the unconstrained city tether.
export const reach=.121,offset=.068
export const gripWidth=.02794
// In palm coordinates the wire sits under the knuckles. Its inverse
// offset determines the wrist position above the rotating forearm.
export const cordRadius=.00396
export const grasp={
 y:-.05745,z:-.01912,angle:1.337,
 base:[-.9295,-.57771,-.73991,-.80481],
 tip:[-.17261,-1.30252,-.94365,-.166],spread:1.07643
}

// Each socket is placed relative to the low point of the festoon.
// Leave a clear span for the whole width of the grip, including the wrists.
export const socketXs=[-.424,-.286,-.17,-.11,.019,.07,.258,.426]
const clearance=gripWidth+.029
const seats=socketXs.slice(1).flatMap((x,i)=>{
 const left=Math.max(-.354,socketXs[i]+clearance),right=Math.min(.354,x-clearance)
 return left>right?[]:[{left,right}]
})
export function openSpan(x){
 let best=Infinity,span
 for(const {left,right} of seats){
   const at=clamp(x,left,right),gap=Math.abs(x-at)
   if(gap>=best)continue
   span={left,right,at};best=gap
 }
 return span
}
// Damped step response. Release subtracts a second step with the same
// frequency so the wire carries both displacement and velocity through it.
function weight(t){
 return t>0?.00684*(Math.exp(-9*t)*(Math.cos(27*t)+Math.sin(27*t)/3)-1):0
}
export function pull(t,release=0){
 return weight(t)-(release?weight(t-release):0)
}
const gravity=22.7,entryAngle=-.973
export function approach(r,p,takeoffX=r.a.x){
  const a=r.a,R=reach
  const span=openSpan((p.x-takeoffX)*.29)
  const from={...p},entry={x:a.x+span.at,z:a.z-R*Math.sin(entryAngle),y:a.y-offset-R*Math.cos(entryAngle)}
  const flight=Math.max(.204,(p.z-entry.z)/11.67)
  const slow=Math.min(flight*.47,.124)
  const start=flight-slow,duration=2*slow/1.049
  Object.assign(r,{across:true,span,pinY:a.y,from,entry,start,duration,flight,arrive:start+duration,
     caught:false,angle:entryAngle,omega:3.953,side:0,elapsed:0,reach:0,flightProgress:0})
}
function sweep(r,dt){
 const {a,entry,from,start,duration,flight}=r
 // Time dilation on approach makes the actual hand placement legible without
 // freezing input. The positions remain on a ballistic parabola.
 const u=clamp((r.age-start)/duration)
 const t=Math.min(r.age,start)+duration*(u-.4755*u*u)
 const q=clamp(t/flight)
 r.flightProgress=q
 r.reach=ease(.639,.917,q)
 r.length=Math.max(reach,Math.hypot(mix(from.z,entry.z,q)-a.z,mix(from.y,entry.y,q)+offset-a.y))
 return {x:mix(from.x,entry.x,q),y:mix(from.y,entry.y,q)+gravity*.5*flight*flight*q*(1-q),z:mix(from.z,entry.z,q)}
}
export function cross(r,p,v,dt,input,emit){
 let q=r.caught?null:sweep(r,dt)
 if(!r.caught&&r.age>=r.arrive){
   r.caught=true;r.a={...r.a};r.length=reach;r.reach=1;emit('catch')
 }
 if(r.caught){
    // A lighter effective gravity keeps the arc readable at normal frame
    // rates. Tangential input can pump it or steer the grip along the wire.
    r.elapsed+=dt
    const acceleration=-3.864*Math.sin(r.angle)/reach-.281*r.omega+1.672*(input.z||0)
    r.omega=clamp(r.omega+acceleration*dt,2.62,8.91)
    r.angle+=r.omega*dt
    const a=r.a
    a.y=r.pinY+pull(r.elapsed)
    r.side=clamp(r.side+(input.x||0)*dt*.153,Math.max(-.049,r.span.left-r.span.at),Math.min(.049,r.span.right-r.span.at))
    q={x:r.entry.x+r.side,y:a.y-offset-reach*Math.cos(r.angle),z:a.z-reach*Math.sin(r.angle)}
 }
 v.x=(q.x-p.x)/dt;v.y=(q.y-p.y)/dt;v.z=(q.z-p.z)/dt
 return r.caught&&r.angle>=1.069
}
