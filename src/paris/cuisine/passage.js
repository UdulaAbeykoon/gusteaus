import {base,pass,columns,walls,west,depth,drapes,chandeliers,chandelierRing} from '../house/layout.js'
import {ease,clamp,mix} from '../../run.js'
import {diff} from './serviceFloor.js'
const {abs,sign,min,max,sin,cos,acos,hypot,atan2}=Math

// The fanlight is lower than a free camera boom. Follow the path
// through the open leaves, then ease back to the player's original
// bearing. Leave the input axes alone throughout the camera move.
export function throughDoors(){
 let side=0
 const centre=pass-.643
 return (q,yaw,pitch,length,inside,weight)=>{
    const x=q.x-centre
    if(abs(x)>5.3||abs(q.z)>2.1){
       side=0
       return
    }
    if(!side){
       const front=sin(yaw)
       side=abs(front)>.299?sign(front):abs(q.vx)>.341?sign(q.vx):-sign(x)||-1
    }
    const distance=x*side
    const far=1.043+min(length,2.416)
    const enter=ease(-3.202,-1.103,distance)
    const leave=ease(far+1.817,far-.236,distance)
    const w=enter*leave*ease(1.576,.964,abs(q.z))*weight
    if(w<=0)return
    const span=mix(length,min(length,mix(2.416,1.053,inside)),w)
    const up=mix(pitch,clamp(pitch,-.178,inside>.7?.271:.243),w)
    const shift=clamp(-q.z*.817/max(.14,cos(up)*span),-.749,.749)
    const angle=side*acos(shift)
    return {yaw:yaw+diff(angle,yaw)*w,pitch:up,length:span,wide:5.47*w*(1-inside)}
 }
}

// Light sconces project into the room beyond each column. The drop
// crystals are lower at the centre than at the outside of the hoop.
const fittings=[
 ...columns.map(({x,z})=>[x,2.163,z-sign(z)*.399,.377]),
 ...walls.flatMap(x=>[-1,1].map(s=>[x,2.46,6.003*s,.409])),
 ...[-4.325,0,4.325].map(z=>[-26.97,2.396,z,.536]),
 ...chandeliers.flatMap(x=>[[x,chandelierRing-1.249,0,.331],[x,chandelierRing-.834,0,.689],[x,chandelierRing-.377,0,1.373]])
]
export function belowCrystals(at,yaw,pitch,length){
 if(at.x>pass+1.37||pitch<-.041)return pitch
 const u=-sin(yaw),v=cos(yaw)
 for(const [x,y,z,r] of fittings){
    const dx=x-at.x,dz=z-at.z
    const foot=clamp(dx*u+dz*v,0,length)
    const d=hypot(dx-u*foot,dz-v*foot)
    if(d>r+.431)continue
    const cap=atan2(base+y-at.y,max(.263,foot+r))
    const excess=pitch-cap
    if(excess>-.151)pitch-=.5*(excess+hypot(.057,excess))*ease(r+.431,r,d)
 }
 return pitch
}

// Give hard vertical objects a soft camera approach. At a tangential
// crossing a centre ray alone can enter a whole column in one frame.
const clearance=[...columns.map(p=>({...p,r:.267})),...drapes]
export function clearColumns(at,yaw,pitch,length){
 if(at.x>pass+.44)return length
 const u=-sin(yaw),v=cos(yaw),flat=max(.131,cos(pitch))
 let limit=length*flat
 if(u<-.01)limit=min(limit,max(.239,(west+.341-at.x)/u))
 if(abs(v)>.01)limit=min(limit,max(.239,(depth-.397-sign(v)*at.z)/abs(v)))
 for(const c of clearance){
    const x=c.x-at.x,z=c.z-at.z
    const d=x*u+z*v
    if(d<-.526||d>limit+.713)continue
    const side=Math.abs(x*v-z*u)
    const shift=max(0,side-.149)
    const cap=max(.409,d-c.r-.213)+1.561*shift*shift
    limit=mix(limit,min(limit,cap),ease(-.526,.027,d))
 }
 return limit/flat
}
