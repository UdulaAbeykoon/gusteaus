import {clamp,mix,ease} from '../../run.js'

// The service path is parameterised in footsteps. A foot owns its mark
// until the heel on the opposite side has touched down. +Z is forward in
// the actor's local frame, so walking west is a -90 degree turn.
const pi=Math.PI,beat=.521,cycle=86,phase=17.26
export const serviceCycle=cycle*beat
export const nextPlant=q=>beat*(.52-q+Math.ceil(q-.315))
export const atBeat=n=>(n-phase+cycle)%cycle*beat
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
const wrap=k=>(k%cycle+cycle)%cycle
const hermite=x=>x*x*x*(10+x*(-15+6*x))
function arc(t){
  const ramp=1.893
  // Integral of a cubic ease. The interior of the route has constant speed.
  const edge=x=>x*x*x*(1-.5*x)
  if(t<0)return 0
  if(t>30)return 1
  const d=t<ramp?ramp*edge(t/ramp):t>30-ramp?30-ramp-ramp*edge((30-t)/ramp):t-.5*ramp
  return d/(30-ramp)
}
export function routeAt(q){
 const u=wrap(q)
 const amount=arc(u)-arc(u-44)
 const table=ease(27.4,31.5,u)-ease(42.4,46.4,u)
 const back=ease(72.4,76,u)-ease(81.4,85.6,u)
 const x=mix(-6.343,-21.237,amount)-.037*table
 const z=-.324-.314*table-.168*back
 const yaw=-pi/2-1.316*ease(27.4,31.5,u)-1.825592654*ease(41.1,45.4,u)+1.632*ease(72.7,76.6,u)+1.509592654*ease(81.6,85.87,u)
 return {x,z,yaw}
}
// Lower support function of the two soles about the ankle, measured in
// bind space every tenth radian. Integrate that radius to roll on the
// carpet without dragging a planted foot or rotating around the ankle.
const right=[.12878,.12916,.12825,.12605,.12273,.11821,.11317,.12688,.14172,.15765,.174,.18912,.20234,.21355,.22265,.22961]
const left=[.12425,.12433,.12316,.12077,.11717,.11239,.10716,.12082,.13564,.15135,.16807,.18347,.19704,.20864,.21816,.2255]
function sole(s,pitch){
 const a=s<0?right:left
 const u=Math.min(14.999,Math.max(.001,pitch*10+6)),i=Math.floor(u)
 const h=mix(a[i],a[i+1],u-i)
 let z=(h+a[i])*.05*(u-i)
 for(let j=Math.min(6,i);j<Math.max(6,i);j++)z+=(a[j]+a[j+1])*(i<6?-.05:.05)
 return {h,z}
}
function footprint(q,s,path){
 const p=path(q),ang=p.yaw
 const x=s*.092,z=-.065
 return {x:p.x+x*Math.cos(ang)+z*Math.sin(ang),z:p.z-x*Math.sin(ang)+z*Math.cos(ang),yaw:p.yaw}
}
function solePlacement(s,q,path){
 // Right stance on even beats and left stance on odd beats.
 const n=s<0?0:1
 const k=Math.floor((q-n)*.5)*2+n,t=q-k
 const a=footprint(k,s,path),b=footprint(k+2,s,path),angle=turn(b.yaw-a.yaw)
 const d=Math.hypot(b.x-a.x,b.z-a.z)
 const u=clamp((t-.557)/.89),f=hermite(u),lift=Math.sin(u*pi)**2
 const travel=clamp(d/1.013)
 const step=clamp(travel+Math.abs(angle)*.623)
 const pitch=travel*(.644*ease(.249,.778,t)-.889*ease(.778,1.411,t)+.245*ease(1.431,1.685,t))
 const {h,z:roll}=sole(s,pitch)
 const yaw=a.yaw+angle*f
 const x=mix(a.x,b.x,f)+roll*Math.sin(yaw)+s*lift*(.013+.045*Math.abs(angle))*Math.cos(yaw)
 const z=mix(a.z,b.z,f)+roll*Math.cos(yaw)-s*lift*(.013+.045*Math.abs(angle))*Math.sin(yaw)
 return {x,y:h+step*lift*(.036+.027*travel),z,yaw,pitch,step,air:lift*step}
}
export function serviceStep(time,breathing=time){
 const q=wrap(time/beat+phase)
 const step=walking(q,routeAt,time,breathing)
 const present=ease(31.387,33.263,q)-ease(40.074,41.739,q)
 const lid=ease(33.019,34.84,q)-ease(38.753,40.198,q)
 const greet=ease(30.688,33.274,q)-ease(39.623,42.249,q)
 return {...step,present,lid,greet}
}
export function walking(q,path,time,breathing=time){
 const center=path(q),feet=[solePlacement(-1,q,path),solePlacement(1,q,path)]
 const ahead=path(q+.48),behind=path(q-.48),anticipate=path(q+.794)
 const speed=clamp(Math.hypot(ahead.x-behind.x,ahead.z-behind.z)/.507)
 const spin=turn(ahead.yaw-behind.yaw)
 const work=clamp(speed+1.53*Math.abs(spin))
 const stance=-Math.cos(q*pi),stride=Math.sin(q*pi),breath=Math.sin(2.49*breathing-.687)
 const sway=.025*stance*work+.0063*Math.sin(2.678*time)*(1-work)
 const lift=1-stance*stance
 const y=-.0109-.0132*work-.0227*lift*work+.0012*breath
 const yaw=center.yaw,cos=Math.cos(yaw),sin=Math.sin(yaw)
 const x=center.x+sway*cos,z=center.z-sway*sin
 for(const f of feet){
    f.u=cos*(f.x-x)-sin*(f.z-z)
    f.w=sin*(f.x-x)+cos*(f.z-z)
    f.angle=turn(f.yaw-yaw)
 }
 const look=turn(anticipate.yaw-center.yaw)
 return {time:breathing,q,x,z,y,yaw,feet,stance,stride,work,speed,spin,look,breath}
}
