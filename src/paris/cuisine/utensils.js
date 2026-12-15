import {chiveLens,pullBunch} from './chives.js'
import {Vector3} from 'three'
import {base,chefs,pastry,work} from '../house/layout.js'
import {warmer} from '../house/mise.js'
import {mix,ease,clamp} from '../../run.js'

const {sin,cos,hypot,min,max,exp,atan2,PI,abs}=Math
const V=(x,y,z)=>new Vector3(x,y,z)
const wrap=a=>atan2(sin(a),cos(a))
const envelope=(age,a,b,c,d)=>ease(a,b,age)*(1-ease(c,d,age))
const pauseAt=(t,start,width,rise)=>ease(width,width-rise,abs(t-start))
const chef=chefs.elder
export const potSeat=5

// The cup, wrist, passenger and camera sample the same curve. Keep it
// in the cook's local frame until after the wrist solve (he faces -Z).
export function ladleMotion(t,alarm=0,ride){
   const beat=t%10.684
   let pause=max(alarm,pauseAt(beat,6.741,2.092,1.699))
   let glance=max(alarm,pauseAt(beat,6.536,1.647,.504))
   const a=t*1.646+.629*sin(1.88*t)
   let u=sin(a)*(1-pause),v=cos(a)*(1-pause)
   const shaft=V(-.074+.03*u,.216-.032*pause,-.257+.027*v+.045*pause).normalize()
   shaft.add(V(-.14-.176*pause,.345-.618*pause,-.076+.218*pause)).normalize()
   const here=V(chef.x-warmer.x+.041*u-.009,warmer.h+.242+.155*pause+.006*v+.084*alarm,chef.z-warmer.z+.033*v-.173*pause-.03*alarm)
   const cup=here.clone().addScaledVector(V(-shaft.x,0,-shaft.z).normalize(),.043)
   let lift=0,hold=0,shock=0,recoil=0
   if(ride?.kind==='ladle'){
      const {age,hx,hz,release,returning}=ride
      lift=ease(.763,1.934,age)*(1-ease(0,1.004,returning))*(1-ease(.219,.669,release))
      if(ride.jumped)recoil=envelope(release,.0,.131,.23,.668)*lift
      hold=ease(0,.718,age)*(1-ease(0,.726,release))
      shock=envelope(age,1.252,1.59,1.647,2.28)*hold
      // Approach from the open side of the pot. The bowl clears the
      // paws before sliding beneath them at the bottom of its stroke.
      const dip=envelope(age,.02,.323,.393,.746)
      const sweep=1.011+hx*.133
      const direction=V(-sweep,.893-.414*lift,-.866+.223*lift+.332*hz).normalize()
      shaft.lerp(direction,hold).normalize()
      const point=V(chef.x-warmer.x-.074*dip,ride.rest+.006,chef.z-warmer.z-.091*dip)
      point.x+=lift*(.029-.104*hx+.007*sin(1.816*t))
      point.y+=lift*(.344+.033*hz+.003*sin(t*3.114))+.014*shock
      point.z+=lift*(-.14+.058*hz+.004*cos(2.32*t))-.069*recoil
      cup.lerp(point,hold)
      here.copy(cup).addScaledVector(V(shaft.x,0,shaft.z).normalize(),.043)
      pause=mix(pause,lift,hold)
      glance=mix(glance,.58+.31*lift,hold)
      u*=1-hold;v*=1-hold
   }
   const seat={x:chef.x-cup.x,y:base+cup.y-.006,z:chef.z-cup.z}
   return {u,v,shaft,here,cup,seat,pause,glance,lift,hold,shock,recoil}
}

export function perch(r,site){
 const p=r.pos,pan=r.broth.pans[site.i]
 const start={...p}
 const ride={kind:'ladle',site,start,facing:r.facing,yaw:r.yaw,pitch:r.pitch,
    rest:site.y-.062,age:0,release:0,returning:0,hx:0,hz:0,camera:r.interaction.ladleView}
 ride.motion=ladleMotion(r.clock,pan.swim,ride)
 r.interaction.balance=ride
 r.interaction.recent.delete('louche')
 r.interaction.focus=null
 r.vel.x=r.vel.y=r.vel.z=r.jumpBuffer=r.speed=r.moving=r.pace=r.turn=0
 r.opening=r.atWindow=r.trolleyView=r.manual=0
 r.stand=1;r.rest=1.1
 r.emit('rattle','pan')
}
export function releaseSeat(r,ride,jump=false){
   const a=r.interaction
   if(ride.release)return
   if(!jump){
      if(!ride.returning)ride.returning=.0001
      return
   }
   ride.release=.0001;ride.jumped=true;ride.departure={...ride.motion.seat}
   a.current=null;a.prompt=null
   r.ground=true;r.coyote=.13;r.supportBlock=null
   r.vel.x=r.vel.y=r.vel.z=0
}
function direct(r,ride,dt,input){
   const x=input.x||0,z=input.z||0
   const length=hypot(x,z)
   const k=clamp(1-exp(-dt*7.737))
   const stay=ride.returning?0:1
   for(const [cmd,state] of [[x,'hx'],[z,'hz']]){
      ride[state]=mix(ride[state],stay*cmd/max(1,length),k)
   }
   r.manual=max(0,r.manual-dt)
   r.rest+=dt;r.stand=1;r.savour=r.inhale=r.bend=r.surprise=r.sniff=r.taste=0
   r.look=r.noseTurn=r.turn=0
   r.landing=0;r.fallTime=0;r.coyote=.13
}
// Integrate here, ahead of normal locomotion, so a hop can transfer to
// the free jump solver within the same fixed simulation substep.
export function balanceStep(r,dt,input){
   const ride=r.interaction.balance
   if(!ride)return false
   if(r.chef.mounted||r.room!=='kitchen'){
      r.interaction.balance=null
      return false
   }
   if(ride.kind==='chives')return pullBunch(r,ride,dt,input)
   ride.age+=dt
   if(r.jumpBuffer>0&&!ride.release)releaseSeat(r,ride,true)
   if(ride.release){
      ride.release+=dt
      ride.motion=ride.kind==='ladle'?ladleMotion(r.clock,r.broth.pans[ride.site.i].swim,ride):pinMotion(r.clock,r.clock-r.interaction.fixtures.flour,0,ride)
      if(ride.release>.735)r.interaction.balance=null
      return false
   }
   if(ride.returning)ride.returning+=dt
   direct(r,ride,dt,input)
   if(ride.kind==='rolling')return rollStep(r,ride,dt)
   const p=r.pos,{age,site,start,returning}=ride
   const pan=r.broth.pans[site.i]
   const motion=ride.motion=ladleMotion(r.clock,pan.swim,ride)
   const {lift,seat}=motion
   const settle=ease(.016,.717,age)
   const above=lift>.046
   p.x=mix(start.x,seat.x,settle)
   p.z=mix(start.z,seat.z,settle)
   p.y=mix(start.y,base+ride.rest,settle)+max(0,seat.y-base-ride.rest)*ease(.724,.822,age)
   r.ground=true;r.groundY=p.y
   r.surface=above?'ladle':'copper'
   r.supportBlock=above?null:r.broth.pots.get(site)
   const face=PI+.388-.481*ride.hx+.24*ride.hz
   r.facing=ride.facing+wrap(PI-ride.facing)*ease(.083,.986,age)+(face-PI)*lift
   r.bend=.264*envelope(age,.462,.85,.962,1.371)
   r.surprise=motion.shock
   if(above&&!ride.up){
      ride.up=true
      r.emit('rattle','pan')
   }
   if(returning>1.034||returning&&age<.738){
      r.supportBlock=r.broth.pots.get(site)
      p.x=site.x;p.z=site.z
      p.y=r.groundY=base+ride.rest
      ride.release=.0001
   }
   return true
}


// Keep the passenger and the cook's reaction in a single frame. Use
// a sliding pivot to clear the tiled splashback during the ascent.
const eye=V(),center=V(),former=V()
const offerAim=V()
export function balanceLens(cam,frame,target,r,tall){
 const ride=r.interaction.balance
 const invite=tall*ease(0,1,ride?.kind==='ladle'&&!ride.release&&ride.age<1?ride.camera:r.interaction.ladleView)
 let focus=0
 if(invite>0){
    // As the ladle comes over the pot, move back enough to include
    // the handle. Keep the same view for the start of the upward lift.
    const p=r.pos
    offerAim.set(mix(p.x,warmer.x,.64),base+1.307,warmer.z+.095).lerp(target,1-invite)
    eye.set(-2.019,base+1.538,-6.407)
    cam.position.lerp(eye,invite)
    cam.lookAt(offerAim)
    cam.fov=mix(cam.fov,67.1,invite)
    frame.x*=1-invite;frame.y*=1-invite
    target=offerAim
    focus=cam.position.distanceTo(target)
 }
 if(!ride)return focus
 if(ride.kind==='chives')return chiveLens(cam,frame,target,r,tall,ride)
 if(ride.kind==='rolling')return pinLens(cam,frame,target,r,tall,ride)
 const {age,release,motion:{lift}}=ride
 const seat=ride.departure||ride.motion.seat
 const w=ease(.012,.989,age)*(1-ease(0,.563,release))
 if(!w)return focus
 const p=r.pos
 const distance=cam.position.distanceTo(target)
 const tilt=clamp(r.pitch-ride.pitch,-.64,.64)
 const rotate=clamp(wrap(r.yaw-ride.yaw),-.61,.61)
 const sip=r.interaction.current?.fromLadle?r.interaction.current.t:0
 const close=envelope(sip,.021,.689,1.267,1.887)
 const upper=ride.release?clamp((seat.y-base-1.12)/.4):lift
 center.set(mix(seat.x,chef.x,.384),base+1.298+upper*.301,
    mix(seat.z,chef.z-.291,.238+.141*upper+.162*tall))
 // The cup is a touch control. Keep it clear of the bottom row of
 // buttons as the server raises it and the player leans either way.
 const narrow=1-ease(.391,.64,cam.aspect)
 center.z-=.027*narrow*lift
 center.y+=.034*tall+.071*(1-lift)-.039*narrow*lift
 const reach=(.714+.035*tall-.092*close+.051*(1-lift))*clamp(r.zoom,.826,1.25)
 const a=1.914+.07*lift+rotate
 eye.set(-sin(a)*reach,reach*(.246-.133*lift+.463*tilt),cos(a)*reach).add(center)
 eye.z=max(eye.z,-6.427)
 eye.x=max(eye.x,-2.085)
 eye.y=min(eye.y,base+1.981)
 if(ride.jumped){
    // Carry the pivot with the passenger as soon as it leaves the rim.
    // The new view must drop under the supporting sleeve on landing.
    const leave=ease(.0,.19,release)
    const overhead=base+2.016
    center.y+=clamp(p.y-seat.y,-.73,.28)
    center.z+=leave*(p.z-seat.z)
    center.x+=leave*(p.x-seat.x)
    eye.y=min(overhead,eye.y+clamp(p.y-seat.y,-.686,.268))
    eye.z+=leave*.187
 }
 former.copy(target).lerp(center,w)
 cam.position.lerp(eye,w)
 cam.lookAt(former)
 cam.fov=mix(cam.fov,42.6+22.18*tall+14.6*narrow*lift*(1-.56*close),w)
 frame.x*=1-w;frame.y*=1-w
 return mix(distance,eye.distanceTo(center),w)
}


const pinY=work.h+pastry.h+pastry.depth+pastry.radius
// Keep the timber, dough depression and toes on one rolling cylinder.
export function pinMotion(t,dust,pause=0,ride,park=0){
   const lift=pauseAt(dust,.48,.422,.187)*(1-park)
   const glance=max(pauseAt(t%12.6,8.271,1.224,.56),pauseAt(dust,.976,.899,.487)*.769)
   const beat=2.86*t+.534*sin(1.493*t)+.391*cos(.226*t)
   const engaged=ride?.kind==='rolling'
   const hold=engaged?ease(.097,.731,ride.age)*(1-ease(.016,.66,ride.release)):0
   const hx=engaged?ride.hx:0,hz=engaged?ride.hz:0
   const push=mix(sin(beat)*(1-.799*glance)*(1-.873*pause),(.779-.365*abs(hz))*sin(beat)-.524*hz,hold)
   const f=mix(push,-.044/pastry.stroke,park)
   const yaw=(.064*cos(beat*.457)+.042*cos(.863*t)+hold*hx*.091)*(1-park)
   const z=pastry.z+pastry.stroke*f
   const y=pinY+lift*.087
   const run=hx*.115
   const seat={x:pastry.x+run*cos(yaw),y:base+y+pastry.radius,z:z-run*sin(yaw)}
   return {beat,f,yaw,z,y,seat,hold,lift,glance:glance*(1-hold),run}
}
export function takePin(r){
   const start={...r.pos},f=r.interaction.fixtures
   const ride={kind:'rolling',start,facing:r.facing,yaw:r.yaw,pitch:r.pitch,
      age:0,release:0,returning:0,hx:0,hz:0,stride:0,pace:0,swing:0}
   ride.motion=pinMotion(r.clock,r.clock-f.flour,0,ride)
   r.interaction.balance=ride
   r.interaction.focus=null
   r.vel.x=r.vel.y=r.vel.z=r.jumpBuffer=r.speed=r.moving=r.pace=r.turn=0
   r.opening=r.atWindow=r.trolleyView=r.manual=0
   r.stand=1;r.rest=.64
   r.emit('jump')
}
const weightOfPin=ride=>ease(.352,.534,ride.age)*(1-ease(.038,.176,ride.returning))*(1-ease(0,.103,ride.release))
function rollStep(r,ride,dt){
   const {age,start,returning}=ride
   const p=r.pos,old=ride.motion
   const m=ride.motion=pinMotion(r.clock,r.clock-r.interaction.fixtures.flour,0,ride)
   // Unroll the wood under the two feet. A lateral shift also consumes a
   // step, while the change in direction reverses the planted foot's arc.
   const dz=m.z-old.z,dx=m.run-old.run
   const travel=hypot(dx,dz)
   ride.stride+=travel*PI/.043
   const blend=1-exp(-dt*18.11)
   ride.pace=mix(ride.pace,clamp(travel/dt*8.46),blend)
   ride.swing=mix(ride.swing,clamp(dz/dt*8.31,-1,1),blend)
   const step=clamp(age/.437),drop=clamp(returning/.437)
   const jump=(returning?drop:step)
   const arc=4*jump*(1-jump)
   const k=(1-ease(.03,.948,drop))*ease(.013,.993,step)
   p.x=mix(start.x,m.seat.x,k)
   p.z=mix(start.z,m.seat.z,k)
   p.y=mix(start.y,m.seat.y,k)+arc*.168
   r.facing=ride.facing+wrap(-ride.facing)*k
   r.facing+=k*(-m.yaw+.168*ride.hx)
   r.ground=arc<.006
   r.groundY=r.ground?p.y:start.y
   r.supportBlock=null
   r.surface='rolling'
   r.vel.y=r.ground?0:(1-jump*2)*1.538+(returning?-.219:.219)
   r.turn+=ride.hx*.39
   r.fallTime=r.ground?0:jump*.437
   r.stand=1-.392*arc
   if(!returning&&step===1&&!ride.settled){
      ride.settled=true
      r.emit('bump','long')
   }
   r.landing=envelope(age,.371,.457,.473,.681)
   if(drop>=1){
      ride.release=.0001
      const below=r.support(p.x,p.y+.056,p.z)
      r.ground=true;r.groundY=p.y=below.floor
      r.supportBlock=below.solid;r.surface=below.kind
      r.landing=.73;r.fallTime=0;r.vel.y=0
   }
   return true
}
export function pinPose(r){
   const q=r.interaction.balance
   if(q?.kind!=='rolling'||q.release)return null
   const hold=weightOfPin(q)
   if(!hold)return null
   const roller={hold,step:q.stride,moving:q.pace,sway:q.swing,side:q.hx}
   const {motion:m}=q
   const floor=r.pos.y
   const contact=(x,z)=>{
      const d=abs((x-pastry.x)*sin(m.yaw)+(z-m.z)*cos(m.yaw))
      return floor-pastry.radius+Math.sqrt(max(.000001,pastry.radius**2-d*d))
   }
   return {roller,plank:null,carry:true,surfaceAt:contact,floor:r.ground?floor:null,plantedYaw:m.yaw,
      roll:hold*(.21*q.hx+.065*sin(q.stride)*q.pace+.119*q.swing),lookUp:.547*hold}
}


function pinLens(cam,frame,target,r,tall,ride){
 const {age,release,returning,motion:m}=ride
 const w=ease(.019,.737,age)*(1-ease(0,.534,release))*(1-ease(.074,.52,returning))
 if(!w)return 0
 const distance=cam.position.distanceTo(target)
 const turn=clamp(wrap(r.yaw-ride.yaw),-1.211,1.062)
 const tilt=clamp(r.pitch-ride.pitch,-.57,.721)
 const swing=.17*sin(2.214*age)*ease(.91,2.111,age)
 const a=1.017-turn+swing
 const reach=(.846+.204*tall)*clamp(r.zoom,.788,1.471)
 const rise=m.lift*.053
 const y=base+1.267+rise
 center.set(pastry.x+m.run*.57,y,pastry.z+.339*(m.z-pastry.z)-.037)
 eye.set(reach*sin(a),-.034+(.039+tilt)*reach,reach*cos(a)).add(center)
 if(ride.jumped){
    center.y+=clamp(r.pos.y-ride.departure.y,0,.92)
    eye.y+=clamp(r.pos.y-ride.departure.y,0,.92)
 }
 cam.position.lerp(eye,w)
 cam.lookAt(former.copy(target).lerp(center,w))
 cam.fov=mix(cam.fov,52.7,w)
 frame.x*=1-w;frame.y*=1-w
 return mix(distance,eye.distanceTo(center),w)
}

