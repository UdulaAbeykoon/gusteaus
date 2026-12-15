import {clamp,ease,mix} from '../run.js'
import {cameraLimit,inside} from './movement.js'
import {underside} from './bronze.js'
import {riverBottom} from './seine.js'
import {lift} from './house/lift.js'
import {Vector3} from 'three'

// A low shelf limits the body and the boom. Test slightly ahead as well as
// above the hips so ears fold before the head meets the lip of a shelf.
export function headroom(map,p,dx,dz){
 let height=Infinity
 for(const b of map.near(p.x,p.z)){
    const bottom=underside(b,p.x,p.z)
    if(bottom<p.y+.093||bottom>p.y+.55)continue
    if(!inside(p.x,p.z,b,.077)&&!inside(p.x+dx*.103,p.z+dz*.103,b,.072))continue
    height=Math.min(height,bottom-p.y)
 }
 return height
}
export function followArm(map){
 let elevation=0,pan=0,distance=.56
 const dir=new Vector3()
 return function position(cam,target,r,tilt,ideal,limit,dt,hard,initialYaw=0){
   const p=r.pos
   const candidates=r.ride?map.near(p.x,p.z).filter(b=>b.kind==='shaft'&&b.d>1.48):
      ideal<3.36?map.camera(target.x,target.z,ideal):map.colliders
   const constrained=limit<.316&&!r.walling
   const h=target.y-p.y
   const horizontal=r.ride?clamp(tilt,-.191,1.102):constrained?clamp(tilt,Math.asin(clamp((.036-h)/ideal,-.43,0)),Math.asin(clamp((limit-h-.038)/ideal,0,.43))):tilt
   const ride=r.ride
   let yaw=r.yaw+initialYaw
   if(ride&&r.manual<.01){
      const f=ease(0,.74,ride.t)*(1-ease(lift.travel-.19,lift.travel+lift.delay*2,ride.t))
      const delta=(ride.up?0:Math.PI)-yaw
      yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*f
   }
   const clear=(angle,offset=0)=>{
      const az=yaw+offset
      dir.set(-Math.sin(az)*Math.cos(angle),Math.sin(angle),Math.cos(az)*Math.cos(angle))
      let arm=cameraLimit(candidates,target,dir.x,dir.y,dir.z,ideal)
      if(r.room==='lift'){
         const plane=(v,lo,hi,d)=>Math.abs(d)<.00001?Infinity:((d>0?hi:lo)-v)/d
         const north=r.ride||p.y<5?lift.z-lift.hz+.155:-Infinity
         const south=r.ride||p.y>5?lift.z+lift.hz-.155:Infinity
         arm=Math.min(arm,plane(target.x,lift.x-.709,lift.x+.709,dir.x),plane(target.z,north,south,dir.z),plane(target.y,p.y+.034,p.y+2.063,dir.y))
      }
      const floor=riverBottom(target.z)+.041
      if(dir.y<0&&target.y+arm*dir.y<floor)arm=Math.min(arm,(target.y-floor)/-dir.y)
      return Math.max(.026,arm)
   }
   let safe=clear(horizontal),angle=horizontal,offset=0
   // Look for the smallest change that keeps the player in frame. The
   // continuous angle at the ground is often preferable to a steep overhead
   // view. Manual orbit retains its framing until the body would be cropped.
   const wanted=Math.min(ideal*.875,Math.max(.32,ideal*(r.manual>.3?.54:.74)))
   let best=-1000
   const tryAngle=(a,s=0)=>{
     const d=clear(a,s)
     const composition=Math.min(1,d/wanted)
     const cost=.264*Math.abs(a-horizontal)+.436*Math.abs(s)+.081*Math.abs(a-horizontal-elevation)+.124*Math.abs(s-pan)
     const score=composition*1.39+.152*Math.min(d/ideal,1)-cost
     if(score>best){angle=a;offset=s;safe=d;best=score}
   }
   if(safe<wanted){
     tryAngle(horizontal)
     if(r.ground&&h>.059){
       tryAngle(Math.asin(clamp((.042-h)/wanted,-.79,.03)))
       tryAngle(Math.asin(clamp((.039-h)/ideal,-.79,.03)))
     }
     tryAngle(0)
     if(!constrained)for(const a of [.154,.32,.51,.743,1.025,1.242,1.406,1.504,1.553])tryAngle(a)
     if(Math.abs(angle-horizontal)>.83&&r.supportBlock?.berth){
       for(const a of [.29,.51,.71,.921,1.183]){
          tryAngle(horizontal,a);tryAngle(horizontal,-a)
          tryAngle(.163,a);tryAngle(.163,-a)
       }
     }
     if(safe<Math.min(ideal*.71,.252)){
       // Against a wall at shoulder height, move the boom to a clear side.
       // The heading used by WASD follows the player's aim throughout.
       for(const a of [.492,.929,1.385,1.635]){
         tryAngle(horizontal,a);tryAngle(horizontal,-a)
         if(constrained){tryAngle(0,a);tryAngle(0,-a)}
       }
     }
   }
   const rise=angle-horizontal
   const damp=hard?1:1-Math.exp(-dt*(Math.abs(rise)+Math.abs(offset)>.01?22.92:9.38))
   const prev=distance
   elevation=mix(elevation,rise,damp);pan=mix(pan,offset,damp)
   let reach=clear(clamp(horizontal+elevation,-.82,1.554),pan)
   if((hard||reach<Math.min(.261,ideal*.594))&&safe>reach+.019){
     // A shortened spring can cross the obstruction during one frame.
     // Solve again at the clear angle before placing the actual lens.
     elevation=rise;pan=offset;reach=clear(angle,pan)
   }
   distance=hard?reach:Math.min(reach,mix(prev,reach,1-Math.exp(-dt*13.3)))
   cam.position.copy(target).addScaledVector(dir,distance)
   cam.position.y=Math.max(.034+riverBottom(target.z),cam.position.y)
   return distance
 }
}
