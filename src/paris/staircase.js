import {ease,clamp,mix} from '../run.js'
import {crown,going as bridgeLength,steps,treadEdge} from './canal.js'
import {stairZ,stepHeight,going,butte,risers} from './hill.js'
import {rampStep,flight,seine,canal} from './seine.js'

// A riser is taller than the animal on all fours. Collision still resolves
// against each horizontal tread. The visible spine follows the envelope of
// successive bounds, with room for the chin and feet at the leading corner.
const indices=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const hill=indices(risers,i=>-stairZ(i+1)-going*.5)
const lower=indices(flight.n,i=>rampStep(i+1)[0]-flight.run*.5)
const high=indices(steps,i=>-treadEdge(i)-(i===0?.033:.016))
lower[0]-=.033;hill[0]-=.033
function above(array,x){
 let lo=0,hi=array.length
 while(lo<hi){
    const m=(lo+hi)>>1
    if(x>array[m])lo=m+1;else hi=m
 }
 return lo
}
const isStair=b=>b?.steps&&(!b.canal||b.canal==='foot')
function find(r){
 const {pos:p,supportBlock:b}=r
 if(isStair(b))return b
 if(p.y>=.43&&p.y<butte.shoulder-.34||p.y>butte.terrace+.2)return
 if(Math.abs(p.z-canal)>bridgeLength+1.69&&Math.abs(p.z-seine.z)>seine.bank+3&&Math.abs(p.z-butte.z)>73)return
 for(const t of r.map.near(p.x,p.z)){
    if(!isStair(t))continue
    const side=t.ramp?p.z-t.z:p.x-t.x,along=t.ramp?p.x-t.x:p.z-t.z
    if(Math.abs(side)>(t.ramp?t.d:t.w)*.5+.023||Math.abs(along)>(t.ramp?t.w:t.d)*.5+1.339)continue
    if(p.y<t.y0-.197||p.y>t.top+t.rise+.213)continue
    return t
 }
}
export function staircase(r,heading){
 if(!r.ground||r.walling||r.ride||r.rope)return null
 const b=find(r)
 if(!b)return null
 const {pos:p}=r,xAxis=!!b.ramp
 const axis=xAxis?'x':'z'
 const sign=xAxis?b.ramp.sign:b.canal?p.z>canal?-1:1:-1
 const treads=xAxis?lower:b.canal?high:hill
 const start=xAxis?b.ramp.a:b.canal?canal:0
 const h=xAxis?-seine.quay/flight.n:b.canal?crown/steps:stepHeight
 const base=xAxis?seine.quay:b.canal?0:butte.shoulder
 const u=(p[axis]-start)*sign
 const i=above(treads,u+.00002),y=base+h*i
 if(Math.abs(y-p.y)>h+.014)return null
 const direction=angle=>sign*(xAxis?Math.sin(angle):-Math.cos(angle))
 const traversal=direction(heading),speed=Math.abs(r.vel[axis])
 const fast=ease(.726,3.528,speed)
 const rise=.222+.0184*fast
 const edge=treads[i]??1e6
 const f=clamp((u-edge+rise)/rise)
 const ascent=ease(0,1,f)+.369*f*(1-f)
 const path=a=>{
   const j=above(treads,a)
   const t=clamp((a-(treads[j]??1e6)+rise)/rise)
   return base+(j+ease(0,1,t)+.369*t*(1-t))*h
 }
 // Ease from a hand-over-hand climb to a bound with a longer reach.
 const active=1-r.stand
 const hop=4*f*(1-f)
 const stride=mix(.141,.267,fast)
 const grade=(path(u+stride)-path(u-stride))/(2*stride)
 const slope=Math.atan(grade*traversal)
 const gradient=(path(u+.65)-path(u-.65))/1.3
 const incline=Math.atan(gradient*direction(r.yaw))
 const descent=ease(.009,.146,(path(u+.976)-path(u-.836))*(-direction(r.yaw)))
 const spread=path(u+.861)-path(u-.861)
 const amount=ease(.008,.137,spread)
 const surface=(x,z)=>base+above(treads,((xAxis?x:z)-start)*sign-.000001)*h
 // Fur, pads and the end of the tail can encounter a vertical face before
 // the pelvis clears it. Query the actual next stone edge at that height.
 const face=y=>start+sign*(treads[clamp(Math.floor((y-base+.00001)/h),0,treads.length)]??1e6)
 const aim=mix(path(u),.25*(path(u-.158)+2*path(u)+path(u+.158)),.65*fast)
 const floor=y+ascent*h*active
 const clearance=Math.max(0,floor-y)
 const height=aim*active+y*r.stand
 const pitching=(1-fast)*hop*.377*Math.sign(traversal)
 const pitch=active*(slope*(.93+.126*fast)+pitching)
 return {axis,sign,edge:start+sign*edge,amount,height,active,floor,pitch,incline,descent,traversal,
    phase:f,hop,face,surface,clearance,step:h,base:y}
}
