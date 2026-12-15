import {leaveChef} from './atlas/brigade.js'
import {diveStep} from './cuisine/plunge.js'
import {balanceStep} from './cuisine/utensils.js'
import {RestaurantActions} from './cuisine/interaction.js'
import {Kitchen} from './cuisine/recipe.js'
import {Broth} from './cuisine/stock.js'
import {Tandem} from './cuisine/tandem.js'
import {deflection} from './marquise.js'
import {elevation,butte,stepHeight,cupolaR} from './hill.js'
import {tide,lineHeight,onLine,offLine} from './mooring.js'
import {contactEdge,reliefAt,underside} from './bronze.js'
import {nearRiver,seine,riverBottom} from './seine.js'
import {home,summit,kitchen,dining,windowSide,serviceCart,street,quays,launch,canalArrival,awning,plaza,approachHill,overlook,river,edge,north,roofY} from './map.js'
import {crossTube,slope} from './galerie.js'
import {approach,cross} from './trapeze.js'
import {carry} from './house/lift.js'
import {venue,serving,base} from './house/layout.js'
import {lowHop,hopGravity,hopHeadroom} from './house/trolley.js'
import {byGlass,warmer} from './house/mise.js'
import {trackAt,sheetAt,lipAngle,gutterTurn,runnel,laneX,sailHeading,sailSlope,returnHeading,hookPoint,signSpring,airAccel,airDrag,streetGravity} from './track.js'
import {clamp,mix,ease} from '../run.js'
import {aroma} from '../hero/idle.js'
import {gaitRate} from '../hero/gait.js'
const sin=Math.sin,cos=Math.cos,sqrt=Math.sqrt,hypot=Math.hypot
export const radius=.048,height=.132,step=.03
const limitAngle=a=>Math.atan2(sin(a),cos(a))
const unit=(x,z)=>Math.max(hypot(x,z),.0001)
export const inside=(x,z,b,pad=0)=>x>b.l-pad&&x<b.r+pad&&z>b.n-pad&&z<b.s+pad&&
  (!b.round||(x-b.x)**2+(z-b.z)**2<(b.round+pad)**2)&&(!b.bronze||reliefAt(b,x,z)>.0001)
function edgeOf(axis,sign,p,b,pad){
  if(!b.round)return axis==='x'?(sign>0?b.l-pad:b.r+pad):(sign>0?b.n-pad:b.s+pad)
  const off=axis==='x'?p.z-b.z:p.x-b.x
  const r=b.dome?cupolaR(b,p.y+step):b.round
  return b[axis]-sign*sqrt(Math.max(0,(r+pad)**2-off**2))
}
// Spend the same stride along a sloping surface as on a flat one. An
// arcade jump can also meet a rising roof before reaching its apex.
// Solve against the hip, including its narrow corners and level crown.
function roofStride(b,p,dx,dz,budget){
 const path=f=>hypot(dx*f,dz*f,roofY(b,p.x+dx*f,p.z+dz*f)-p.y)
 if(path(1)<=budget+1e-8)return 1
 let lo=0,hi=1
 for(let i=0;i<12;i++){
    const f=(lo+hi)*.5
    if(path(f)>budget)hi=f;else lo=f
 }
 return lo
}
function landOnPitch(map,p,x0,z0,y0,v,dt){
 if(p.y<6)return
 for(const b of map.near(p.x,p.z)){
    if(!b.cap||y0<b.top-step||!inside(p.x,p.z,b))continue
    const a=roofY(b,x0,z0),h=roofY(b,p.x,p.z)
    if(h<=a||p.y>=h||y0<a-.034)continue
    // Resolve the moving segment at first contact. The remaining travel
    // is a stride on the roof, so speed never jumps at a steep eave.
    let lo=0,hi=1
    const dx=p.x-x0,dz=p.z-z0,dy=p.y-y0
    for(let i=0;i<12;i++){
       const f=(lo+hi)*.5
       if(y0+dy*f<roofY(b,x0+dx*f,z0+dz*f))hi=f;else lo=f
    }
    p.x=x0+dx*lo;p.z=z0+dz*lo;p.y=roofY(b,p.x,p.z)
    const scale=(1-lo)*roofStride(b,p,dx*(1-lo),dz*(1-lo),Math.min(dt*11.7,hypot(dx,dz))*(1-lo))
    p.x+=dx*scale;p.z+=dz*scale;p.y=roofY(b,p.x,p.z)
    v.y=Math.min(0,v.y)
 }
}
// Return the first hit along a camera segment, including walls with a lower opening.
export function cameraLimit(blocks,target,dx,dy,dz,length){
 let out=length
 if(target.y<butte.shoulder+length+.08&&target.x>butte.x-butte.west-length&&target.x<butte.x+butte.w+length&&Math.abs(target.z-butte.z)<butte.d+length){
    for(let t=.033;t<length;t+=.047){
       if(target.y+t*dy<elevation(target.x+t*dx,target.z+t*dz)+.047){out=Math.max(.044,t-.043);break}
    }
 }
 for(const b of blocks){
   if(target.x<b.l-length-1||target.x>b.r+length+1||target.z<b.n-length-1||target.z>b.s+length+1)continue
   if((b.cap||b.drift||b.brow||b.rise)&&target.y<b.top+(b.cap?.rise||b.rise||.376)+length+.4){
     // A short ray march covers the sloping part above the masonry slab.
     for(let t=.036;t<out;t+=.044){
       const x=target.x+t*dx,y=target.y+t*dy,z=target.z+t*dz
       if(y>b.top+(b.cap?.rise||b.rise||.376)+.046||y<b.top-.066||!inside(x,z,b,.019))continue
       if((!b.bronze&&!b.canal||y>=underside(b,x,z)-.031)&&y<roofY(b,x,z)+.055){out=Math.min(out,Math.max(.064,t-.039));break}
     }
   }
   if(b.bronze||b.canal)continue
   // A conservative slab moves with its vessel. Refine the contact at
   // the ray end for the gangway or a curved roof.
   let loY=b.y0,hiY=b.top
   if(b.berth){
      const x=clamp(target.x,b.l,b.r),z=clamp(target.z,b.n,b.s)
      hiY=roofY(b,x,z)
      loY=b.gangway?hiY-.157:underside(b,x,z)
   }
   let near=0,far=out
   for(let k=0;k<3;k++){
     const o=k===0?target.x:k===1?target.y:target.z
     const d=k===0?dx:k===1?dy:dz
     const lo=(k===0?b.l:k===1?loY:b.n)-.026
     const hi=(k===0?b.r:k===1?hiY:b.s)+.026
     if(Math.abs(d)<.00001){if(o<lo||o>hi){far=-1;break}continue}
     const t=(lo-o)/d,s=(hi-o)/d
     near=Math.max(near,Math.min(t,s));far=Math.min(far,Math.max(t,s))
     if(far<near)break
   }
   if(b.round&&far>=near){
     const a=dx*dx+dz*dz,ox=target.x-b.x,oz=target.z-b.z
     const q=dx*ox+dz*oz,c=ox*ox+oz*oz-(b.round+.023)**2
     if(a<1e-9){if(c>0)continue}
     else{
       const discriminant=q*q-a*c
       if(discriminant<0)continue
       const root=sqrt(discriminant)
       near=Math.max(near,(-q-root)/a);far=Math.min(far,(-q+root)/a)
     }
   }
   if(near>.001&&far>=near)out=Math.max(.069,near-.009)
 }
 return out
}
export class Explorer{
 constructor(map,emit=()=>{}){
   this.map=map;this.emit=emit;this.clock=0
   this.chef=new Tandem(map);this.cooking=new Kitchen(map);this.broth=new Broth(map);this.interaction=new RestaurantActions(map)
   this.chef.solids=[...this.chef.solids,...map.house.folding.values()]
   this.reset(kitchen)
 }
 reset(start=kitchen,preserveKitchen=false){
   if(!preserveKitchen){this.chef.reset();this.cooking.reset();this.broth.reset();this.interaction.reset()}
   else {this.interaction.interrupt(true);this.broth.leave();this.cooking.tickets.open=false}
   let place=start
   if(start===launch||start.deck){
     tide(this.clock,this.map.ship.float)
     const landing=this.support(start.x,launch.y+.094,start.z)
     if(landing.kind==='deck')place={...start,deck:true,y:landing.floor}
   }
   this.pos={x:start.x,y:place.y+.002,z:start.z};this.vel={x:0,y:0,z:0}
   this.yaw=start.yaw;this.pitch=start.pitch;this.facing=start.facing??start.yaw
   this.zoom=1;this.ground=true;this.groundY=place.y;this.surface=place.deck?'deck':'building';this.jumpBuffer=0;this.coyote=.13
   this.rope=null;this.released=0;this.afterGrip=0;this.fromAwning=false;this.fromCart=false;this.fromRidge=false;this.releaseDelay=0;this.wall=null;this.walling=false;this.wallDelay=0;this.diving=false;this.sliding=false
   this.landing=0;this.speed=0;this.stride=start.stride||0;this.pace=0;this.moving=0;this.turn=0;this.fallTime=0
   this.safe={...place};this.stick=0;this.wireLock=false;this.rail=null;this.ropeKey=false;this.manual=0
   this.impact=null;this.tension=null;this.ride=null;this.atTerminal=false;this.toWindow=false;this.takeoff=null;this.launchSpeed=0;this.sailAngle=0;this.toss=0;this.bearing=0;this.channelDrift=0
   this.introduction=null;this.opening=start===kitchen?1:0
   this.lastX=this.lastZ=0
   this.trolleyView=start===serviceCart?1:0;this.atTray=false;this.onPass=false
   this.rest=start===home?0:2;this.stand=start===home?0:1;this.sniff=0;this.look=0;this.smellAge=0;this.savour=0;this.bend=0;this.taste=0;this.noseTurn=0;this.inhale=0;this.surprise=0;this.atWindow=0;this.atDish=0
   this.supportBlock=this.support(start.x,place.y,start.z).solid
 }
 get room(){return venue(this.pos,.084)}
 warp(where='kitchen',arrival=null){
    // K starts a fresh service. A trip to another room leaves the
    // order, pot contents, open drawers and tipped bottles in place.
    const preserve=where!=='kitchen'
    if(preserve){
       this.cooking.endFollow(this)
       this.chef.dismount()
       this.cooking.cancel()
    }
    this.reset(arrival||({tower:summit,kitchen,dining,home,windowSide,serviceCart,street,quays,launch,canalArrival,awning,plaza,approachHill,overlook})[where]||kitchen,preserve)
    this.emit('warp',where)
 }
 jump(){this.jumpBuffer=.145}
 support(x,y,z){
    let floor=Math.abs(z-river)<10?-2:nearRiver(z)?riverBottom(z):elevation(x,z),kind='street',solid=null
    for(const b of this.map.near(x,z)){
      if(!inside(x,z,b,b.narrowRim||b.precise?0:b.dome?.063:.033))continue
      const top=roofY(b,x,z)
      // The oven door, sliding rack and pastries share one support.
      // Crossing a scored loaf must not drop the player through the tray.
      const baking=b.travel&&this.supportBlock===b
      if(top<floor||top>y+(baking?.144:b.steps||b.dome?stepHeight+.025:(b.cap||b.drift||b.brow||b.pavement||b.gable||b.tube&&y>=b.tube.y)?.162:step+.002))continue
      floor=top;kind=b.kind;solid=b
    }
    if(y< -5.2&&z> -282&&z< -274)for(const b of this.map.ship.lines){
       const off=offLine(b,x,z)
       if(Math.abs(off)>.073)continue
       const t=onLine(b,x,z)
       if((x-b.x-t*b.length*b.ux)**2+(z-b.z-t*b.length*b.uz)**2>.073**2)continue
       const level=lineHeight(b,t)
       if(level<floor+.0016||level>y+.032)continue
       floor=level;solid=b;kind=b.kind
    }
    for(const track of this.map.rails){
       if(Math.abs((track.zone==='grand'?gutterTurn(z):track.x)-x)>track.r+1||z>track.z0+.1||z<track.z1-.1)continue
       let level=sheetAt(track,x,z)
       if(level!==null&&track.kind==='canvas')level+=deflection(this.impact,x,z)
       if(level===null||level<floor||level>y+.182)continue
       floor=level;solid=track;kind=track.kind
    }
    return {floor,kind,solid}
 }
 chooseAnchor(fx,fz){
   let optimum=-Infinity,win=null
   const p=this.pos
   if(Math.abs(p.x-gutterTurn(p.z))<3.3&&p.z<36&&p.z>23.13&&p.y<19.867&&p.y>10&&fz<-.53)return this.map.crossing
   for(const a of this.map.anchors){
     if(Math.abs(a.x-p.x)>35||Math.abs(a.z-p.z)>35)continue
     const dx=a.x-p.x,dz=a.z-p.z,dy=a.y-p.y-.071
     if(dy<1.4||dy>29)continue
     const ahead=dx*fx+dz*fz
     if(ahead<2.3||ahead>32)continue
     const r=hypot(dx,dz),l=hypot(r,dy),side=Math.abs(dx*fz-dz*fx)
     if(r>34||side>ahead*1.3+3||l>39)continue
     // Prefer a visible overhead light to a short roof attachment that
     // would pull against lateral steering at the end of a long swing.
     const lit=a.kind==='lantern'||a.kind==='light'
     const score=20*ahead/r-.48*Math.abs(ahead-14)-.29*Math.abs(dy-10)-.55*side+(lit?1.071:0)
     if(score>optimum){win=a;optimum=score}
   }
   return win
 }
 hook(fx,fz){
   const a=this.chooseAnchor(fx,fz)
   if(!a)return false
   const p=this.pos,v=this.vel,dy=a.y-p.y-.077,dx=a.x-p.x,dz=a.z-p.z
   const d=hypot(dx,dz)
   const len=hypot(d,dy)
   this.rope={a,length:len,start:len,age:0,fx:dx/d,fz:dz/d}
   const push=clamp(13-(v.x*fx+v.z*fz),2,13)
   v.x+=push*fx;v.z+=push*fz
   if(this.ground||this.walling)v.y=9.6
   else v.y=Math.max(v.y+2.4,-9)
   if(a.kind==='crossbar'&&Math.abs(p.x-gutterTurn(p.z))<3.7&&p.z>22.24&&p.z<36.1){
     approach(this.rope,p,gutterTurn(p.z))
   }
   this.ground=false;this.wallDelay=.12;this.walling=false;this.diving=false;this.coyote=0
   this.emit('swing');return true
 }
 detach(boost=true){
   if(!this.rope)return
   if(this.rope.caught&&this.tension)this.tension.release=this.tension.age
   if(boost){
     const v=this.vel,r=this.rope,k=clamp(r.age/.37),steer=v.x
     v.x+=r.fx*2.6*k;v.z+=r.fz*2.6*k
     v.y=Math.min(21,Math.max(v.y+3.63*k,4.1+4*k))
     if(r.across){
       this.wireLock=true
       this.released=r.caught?1:0;this.afterGrip=r.caught?1:0
       v.y=r.caught?2.978:clamp(v.y,2.233,4.933)
       if(r.caught){
         this.sailAngle=sailHeading(this.pos.z)
         this.toWindow=true
         v.z=-11.04
         // Use the lateral input at the hands. The generic hook boost
         // points toward the incoming cable, across the exit tangent.
         v.x=v.z*sailSlope+clamp(steer*.384,-1.2,1.2)
       }else{v.z=-10.58;v.x*=.61}
     }
     this.emit('release')
   }
   this.rope=null;this.releaseDelay=.1
 }
 // Resolve only the attempted component of motion. Sliding along walls retains
 // tangential velocity. The wall normal is also used for a physical kick-off.
 collide(axis,displacement,forward,other){
   if(Math.abs(displacement)<1e-10)return null
   const p=this.pos,v=this.vel
   const previous=p[axis],s=Math.sign(displacement)
   p[axis]+=displacement
   let result=null
   for(const b of this.map.near(p.x,p.z)){
     if(b.appliance&&b.top<0)continue
     if((b.vessel||b.travel)&&this.supportBlock===b&&this.ground)continue
     if(b.tube&&this.supportBlock===b&&p.y>=b.tube.y)continue
     if(b.gangway&&p.y>=roofY(b,p.x,p.z)-.061)continue
     if(b.steps&&p.y>=roofY(b,p.x,p.z)-stepHeight-.009||b.pavement&&this.supportBlock===b)continue
     if((b.dome||b.gable)&&this.supportBlock===b&&this.ground)continue
     // Stop the nose and whisker pads short of the hot iron. The gap is
     // only for the animal, so a view through the grate remains possible.
     const guard=b.kind==='grate'
     const pad=guard?radius+.104:radius
     if(!inside(p.x,p.z,b,pad)||p.y+step>=roofY(b,p.x,p.z))continue
     const gap=underside(b,p.x,p.z)-p.y-height
     let bound=b.bronze?contactEdge(axis,b,p,previous,p.y+step-b.top):edgeOf(axis,s,p,b,pad)
     // A climber transfers onto the projecting sill from the braces below.
     // Apply the curved contact only from the street side during ascent.
     const brace=b.hood&&(!b.hood.face||axis===(b.hood.axis||'z')&&b.hood.face===-s)&&this.walling&&this.wall?.axis===axis&&this.wall.s===s
     if(brace&&gap>-.045){
       if(gap>b.hood.rise)continue
       bound+=s*b.hood.lip*ease(.026,b.hood.rise,gap)
       if((p[axis]-bound)*s<0)continue
     }else if(gap>=-.005)continue
     if((previous-bound)*s>(brace?.243:.012))continue
     p[axis]=bound;v[axis]=0
     if(!guard&&!b.person&&(s*forward>.17||Math.abs(other)<.15))result={axis,s,b}
   }
   return result
 }
 step(dt,input={}){
   if(!(dt>0))return
   // A diagonal sprint between shoes can leave less than a centimetre
   // on either side. Bound the X/Z split there, even at 24 fps.
   if(this.cooking.tickets.open)input={}
   // E and the release of a movement key often arrive a frame apart.
   // Brake for the bite only if the *same* step was already in progress.
   // A fresh step, turn or jump can still interrupt immediately.
   const bite=this.interaction.current,x=input.x||0,z=input.z||0
   if(bite?.type==='taste'&&!bite.fromLadle&&bite.t<.145&&!this.jumpBuffer){
      const move=hypot(x,z),last=hypot(this.lastX,this.lastZ)
      if(move>.167&&last>.167&&(x*this.lastX+z*this.lastZ)>.92*move*last){
         input={...input,x:0,z:0}
         if(!bite.t&&this.ground)this.vel.x=this.vel.z=0
      }
   }
   this.lastX=x;this.lastZ=z
   const careful=this.pos.y<base+.185&&this.speed>1.07&&(this.room==='dining'||this.room==='kitchen')&&
      this.map.near(this.pos.x,this.pos.z).some(b=>b.kind==='shoe')
   const n=Math.max(1,Math.ceil(dt*Math.max(120,this.speed/(this.supportBlock?.travel?.009:careful?.011:.081))))
   const travel=this.interaction.current?.type==='menu'?{...input,x:0}:input
   for(let i=0;i<n;i++){
      this.integrate(dt/n,travel)
      if(this.interaction.current&&!this.interaction.current.travel)this.interaction.animate(this,dt/n,input)
      this.interaction.advance(this,dt/n,input)
      this.broth.advance(this,dt/n)
      if(!this.chef.mounted&&this.pos.x< -4.03&&(this.cooking.orders.trip?.road||this.pos.x> -23.611&&Math.abs(this.pos.z)<2.77))this.map.house.clearLane?.(this,dt/n)
   }
   this.interaction.scan(this)
   this.cooking.tickets.update(this)
 }
 integrate(dt,input){
   const p=this.pos,v=this.vel
   this.clock+=dt
   if(this.introduction)leaveChef(this,dt,input)
   this.cooking.advance(this.clock)
   if(this.impact&&(this.impact.age+=dt)>.773)this.impact=null
   if(this.tension?.release&&(this.tension.age+=dt)>this.tension.release+1.18)this.tension=null
   tide(this.clock,this.map.ship.float)
   if(this.chef.inControl)this.chef.traffic.update(this)
   if(this.chef.mounted)this.chef.hatView(this,dt,input)
   if(this.chef.mounted&&this.cooking.integrate(this,dt,input))return
   if(this.chef.integrate(this,dt,input))return
   if(diveStep(this,dt,input))return
   if(this.interaction.balance&&balanceStep(this,dt,input))return
   // A push can begin before the first step, and may control footwork.
   // Fade the opening view even while the action is moving the player.
   if(this.opening&&(this.opening<1||this.interaction.focus?.item||hypot(input.x||0,input.z||0)>.001||this.jumpBuffer>0||!this.ground))
      this.opening=Math.max(0,this.opening-dt*2.14)
   if(this.interaction.current?.travel&&this.interaction.animate(this,dt,input))return
   if(carry(this,dt))return
   this.manual=Math.max(0,this.manual-dt)
   const room=this.room,interior=!!room
   if(interior&&p.x< -4.03&&(this.cooking.orders.trip?.road||p.x> -23.611&&Math.abs(p.z)<2.77))this.map.house.crossing?.(this)
   if(room==='dining'&&p.y>base+.178&&p.y<base+1.644)this.map.house.advance?.(this,this.clock)
   this.launchSpeed=Math.max(0,this.launchSpeed-dt*29.81)
   this.releaseDelay=Math.max(0,this.releaseDelay-dt)
   this.released=Math.max(0,this.released-dt*2.63)
   this.afterGrip=Math.max(0,this.afterGrip-dt*1.163)
   this.wallDelay=Math.max(0,this.wallDelay-dt)
   this.jumpBuffer=Math.max(0,this.jumpBuffer-dt)
   this.landing=Math.max(0,this.landing-dt*4.53)
   const strafe=input.x||0,forward=input.z||0
   const demand=Math.min(1,hypot(strafe,forward)),scale=demand/unit(strafe,forward)
   // The grip reverses the bank. On release the cloth sets the new
   // forward direction. Strafe, braking, free look and dives remain live.
   if(this.toWindow&&(p.z<7.935||p.z>hookPoint.z+.174||p.y<14.173||interior||this.manual>.107||input.dive||forward<.12||this.walling))this.toWindow=false
   if(!this.toWindow)this.toss=0
   const azimuth=this.toWindow?(this.toss===1?this.bearing:this.toss?returnHeading(p.z):sailHeading(p.z)):0
   if(this.toWindow&&azimuth!==this.sailAngle){
      const a=azimuth-this.sailAngle,x=v.x,z=v.z
      v.x=x*cos(a)-z*sin(a);v.z=x*sin(a)+z*cos(a)
   }
   this.sailAngle=azimuth
   const fx=sin(this.yaw+azimuth),fz=-cos(this.yaw+azimuth)
   const ax=(fx*forward-fz*strafe)*scale,az=(fz*forward+fx*strafe)*scale
   const aimX=demand>.1?ax/demand:fx,aimZ=demand>.1?az/demand:fz
   // Holding jump requests a vault at the next break in the roof. It does
   // not steer: heading, acceleration, take-off and landing are all live.
   const vault=!!input.vault&&!input.dive&&!interior&&!input.walk
   const along=vault&&demand>.63&&aimZ<-(this.toss===1?.421:this.toss===2?.525:this.toWindow?.648:.812)&&Math.abs(p.x-laneX(p.z))<2.04&&p.y>14.47
   if(this.onPass&&(!this.ground||this.manual>0||Math.abs(p.z-byGlass.z)>.395||Math.abs(p.x-byGlass.x)>.573))this.onPass=false
   if(this.ground){this.fromAwning=false;this.fromCart=false;this.fromRidge=false}
   const sprint=input.sprint||along||this.fromAwning
   if(along&&this.ground&&v.z<-6.04){
      const snow=this.supportBlock?.drift
      const crossPipe=snow==='ridge'&&p.z<crossTube+2.046&&p.z>crossTube+.537
      const stepOver=snow==='inlet'&&p.z<59.68&&p.z>58.369
      const door=this.surface==='canvas'&&p.z<8.705&&p.z>7.414&&Math.abs(p.x)<.978
      if(crossPipe||stepOver||door){
         this.fromRidge=crossPipe||stepOver
         this.jump()
      }
   }
   this.rest=demand||!this.ground||input.dive?0:this.rest+dt
   const smelling=input.sniff&&this.ground&&!this.sliding&&!this.walling&&demand<.07&&(this.speed<.17||this.atTray&&this.speed<.363)
   this.sniff=mix(this.sniff,smelling?1:0,1-Math.exp(-dt*(smelling?10:17.7)))
   // Let the animal investigate the dish in place. This is a posture,
   // independent of the camera rig. Moving or jumping cancels immediately.
   this.smellAge=smelling?this.smellAge+dt:0
   const dish=p.z<-5.42?byGlass:serving
   const tx=dish.x-p.x,tz=dish.z-p.z,range=hypot(tx,tz)
   let look=limitAngle(Math.atan2(tx,-tz)-this.facing)
   const nearby=room==='kitchen'&&this.ground&&!demand&&!this.jumpBuffer&&Math.abs(p.y-(base+dish.h))<.035&&range>.157
   // Only settle to examine the dish after an unsteered landing here.
   // Keep the angle in the lens while it blends out on continued movement.
   if(this.atTray&&(!nearby||dish!==byGlass||range>.311||this.manual>0))this.atTray=false
   if(this.fromCart&&this.manual<=0&&!this.ground){
      this.trolleyView=Math.min(1,this.trolleyView+dt*8);this.onPass=false
   }else if(this.trolleyView&&(!this.atTray&&(!this.ground||demand||!lowHop(p,base))||this.manual>0)){
      this.trolleyView=Math.max(0,this.trolleyView-dt*2.94)
   }
   if((smelling||this.atTray)&&nearby&&dish===byGlass&&range<.306&&this.speed<.195){
      const step=dt*(this.atTray?10.68:7.13)
      const pivot=clamp(look,-step,step)
      this.facing+=pivot;look-=pivot
   }
   const access=nearby?(1-ease(.254,.379,range))*(1-ease(.547,1.145,Math.abs(look))):0
   this.atDish=mix(this.atDish,access,1-Math.exp(-dt*13.5))
   const frameDish=smelling&&dish===byGlass&&access>.893&&Math.abs(tx-.137)<.089&&Math.abs(tz-.15)<.094&&this.manual<=0
   // A 24 Hz input can cover the landing and the first grounding
   // substep. Accept that same approach if W was released on contact.
   if(this.onPass&&frameDish&&this.smellAge<.185&&this.rest<.717&&range<.251)this.atTray=true
   this.atWindow=clamp(this.atWindow+dt*(frameDish?1.442:-2.265))
   const clock=smelling?(this.smellAge%3.713):(this.rest-5.63)%15.823
   // The eyes lead the head. Save the closed-eye reaction for the inhale
   // and open them again between repeated sniffs, even with X held.
   const inhale=ease(.156, .354,clock)*(1-ease(2.173,2.668,clock))
   this.savour=mix(this.savour,smelling?mix(inhale,0,access):0,1-Math.exp(-dt*14.1))
   const action=aroma(clock)
   const bend=access*action.reach,taste=access*action.taste
   this.inhale=mix(this.inhale,access*action.inhale,1-Math.exp(-dt*31.2))
   this.surprise=mix(this.surprise,access*action.surprise,1-Math.exp(-dt*21.2))
   this.noseTurn=mix(this.noseTurn,clamp(look,-.797,.797),1-Math.exp(-dt*12.86))
   this.bend=mix(this.bend,bend,1-Math.exp(-dt*(demand||this.jumpBuffer?37:25)))
   this.taste=mix(this.taste,taste,1-Math.exp(-dt*17.6))
   const rise=this.ground&&!this.walling&&!this.sliding&&!this.jumpBuffer?Math.max(smelling?this.sniff:0,this.atTray?ease(.132,.384,this.rest):ease(.44,1.12,this.rest)):0
   this.stand=mix(this.stand,rise,1-Math.exp(-dt*(rise>this.stand?8.93:18)))
   this.look+=dt
   if(this.ground)this.coyote=.12
   else this.coyote=Math.max(0,this.coyote-dt)
   const catchWire=vault&&(this.rope?.across||along&&p.z<37.674&&p.z>29.875&&this.surface==='chute')
   const swing=input.swing||catchWire
   if(!swing||input.dive||interior)this.detach(!input.dive&&!interior)
   if(!swing)this.wireLock=false
   const waitingForWire=p.z>32.53&&p.z<45.29&&p.y>14&&p.y<25.37&&Math.abs(p.x-gutterTurn(p.z))<2.76&&aimZ<-.73
   if(!interior&&swing&&!input.dive&&!this.rope&&!this.releaseDelay&&!this.wireLock&&!waitingForWire){
      if(!this.hook(aimX,aimZ))this.releaseDelay=.13
   }
   if(!interior&&input.swing&&!this.ropeKey&&!this.rope&&!input.dive&&!waitingForWire)this.emit('noGrip')
   this.ropeKey=swing
   // At the start of the snowy run the existing jump buffer doubles as
   // a tap/hold discriminator. A tap still hops on release. A held key
   // accelerates along the ridge and saves the jump for the first lip.
   const runUp=along&&this.ground&&p.z>77.6&&this.supportBlock?.drift==='home'
   if(this.jumpBuffer>0&&!runUp&&(this.coyote>0||this.walling||this.rope)){
     if(this.walling&&this.wall){
       const {axis,s}=this.wall
       v[axis]=-s*(interior?1.69:4.27);this.wallDelay=.28
       v.y=interior?4.561:8.53
     }else if(this.rope){this.detach();v.y=Math.max(10.5,v.y)}
     else{
        // The service trolley is only a short hop below the sill. Use a
        // shallow leap to the counter. Sprint keeps the full launch.
        this.fromCart=interior&&!sprint&&aimZ<-.739&&demand>.31&&lowHop(p,base)
        // The long drain sits below a folded gable. Leave on its flat
        // apron. Only the smaller pipe on the sloping ridge needs the
        // pitch correction. A free jump elsewhere keeps the full arc.
        if(this.fromRidge){
           const apron=this.supportBlock?.drift==='inlet'
           v.y=Math.sqrt(2*hopGravity*(apron?.633:.239))+(apron?0:slope*v.z)
        }else if(this.fromCart)v.y=Math.sqrt(2*hopGravity*(base+warmer.h+hopHeadroom-p.y))
        else if(this.interaction.balance?.kind==='chives'&&this.interaction.balance.release<.034)v.y=2.19
        else if(this.surface==='ladle')v.y=2.067 // leave enough room for the ears below the copper hood
        else v.y=interior?5.46:this.surface==='canvas'&&v.z<-5.39&&p.z<10.6?9.318:8.116
        const impulse=this.ground&&this.supportBlock?.kick
        if(impulse){
           v.x+=impulse.x;v.z+=impulse.z;v.y+=impulse.y
        }
     }
     this.fromAwning=this.surface==='canvas'&&v.z<-5.39&&p.z<10.6
     this.jumpBuffer=this.coyote=0;this.ground=false;this.walling=false;this.emit('jump')
   }
   this.diving=!!(input.dive&&!this.ground&&!this.rope)
   // The crown of the letter takes the landing. Compress briefly under
   // load and return part of the incoming momentum. Let go of the
   // direction to rest, or use a manual jump for a higher launch.
   if(this.takeoff){
      const hit=this.takeoff
      hit.time-=dt
      if(!this.toWindow||!this.ground||this.surface!=='letter'||input.walk||input.dive||demand<.42)this.takeoff=null
      else if(hit.time<=0){
         const launch=signSpring(p,hit.skew)
         this.toss=1;this.sailAngle=this.bearing=launch.angle
         v.x=launch.x;v.z=launch.z;v.y=launch.y
         this.ground=false;this.coyote=0;this.takeoff=null;this.emit('spring')
      }
   }
   const slide=this.surface==='chute'&&this.ground
   const main=slide&&this.rail?.zone==='grand'
   if(main)v.x-=this.channelDrift
   this.channelDrift=0
   this.sliding=slide
   let topSpeed=input.walk?.427:interior?(sprint?3.28:1.58):(sprint?9.47:4.326)
   if(this.broth.inside&&this.ground)topSpeed=input.walk?.153:sprint?.878:.394
   if(this.takeoff)topSpeed=.325
   const flight=this.supportBlock
   if(flight?.steps&&(!flight.canal||flight.canal==='foot')&&!input.walk){
      const alongSteps=Math.abs(flight.ramp?aimX:aimZ)
      const rate=flight.canal?2.86:flight.ramp?2.397:1.973
      topSpeed=mix(topSpeed,rate*(sprint?1.582:1),alongSteps)
   }
   if(slide)topSpeed=input.walk?2.12:sprint?16.88:12.14
   if(along&&this.ground){
      // Give the player time to steer past the pots and bank under the
      // hanging ice. Manual sprint and jumps keep their full launch speeds.
      if(flight?.drift==='home'||flight?.drift==='ridge')topSpeed=7.992
      if(flight?.drift==='inlet')topSpeed=7.162+3.88*ease(62,63.8,p.z)
      if(slide&&this.rail?.zone==='grand')topSpeed=6.791+2.472*(1-ease(34,46,p.z))
      if(this.surface==='canvas')topSpeed=10.571-2.69*ease(8.48,9.986,p.z)
   }
   if(main&&!along){
     const tan=(gutterTurn(p.z-.086)-gutterTurn(p.z+.086))/.172
     topSpeed/=Math.sqrt(1+1.334*tan*tan)
   }
   if(this.ground){
     const accel=1-Math.exp(-dt*(slide?3.4:demand?(interior?18.5:10.85):(interior?29.3:17.66)))
     // Sniffing after the short jump invites one small step onto the
     // raised plate. Follow the radial direction from the actual landing.
     // Looking away, jumping or moving cancels it immediately.
     const reach=smelling&&this.atTray&&nearby&&!input.x&&!input.z&&Math.abs(look)<.377&&this.smellAge<.671
     const stride=reach?clamp((range-.17)*10.1,0,.224)/range:0
     v.x=mix(v.x,ax*topSpeed+tx*stride,accel);v.z=mix(v.z,az*topSpeed+tz*stride,accel)
     if(this.supportBlock?.tether){
       const b=this.supportBlock,normal=v.x*b.uz-v.z*b.ux
       const skew=Math.abs(aimX*b.uz-aimZ*b.ux)
       // Pads curl over the line when running along it. A deliberate
       // sideways input still lets the player walk or jump off either edge.
       const guide=(1-ease(.192,.392,skew))*(normal+offLine(b,p.x,p.z)*15)
       v.x-=b.uz*guide;v.z+=b.ux*guide
     }
     if(slide&&this.rail){
       const centre=trackAt(this.rail,p.z)
       const offset=p.x-centre.x
       // Resolve gravity across the local tangent of a circular trough.
       // The same offset on a narrower segment creates a steeper bank.
       const radius=centre.width/Math.sin(lipAngle)
       const flow=main?ease(2.118,7.72,-v.z)*(1-ease(.203,.883,Math.abs(ax))):0
       const line=flow?runnel(p.z):0
       // Water pressure takes part of the load on the downhill run.
       // Drop that contribution as soon as the player cuts across it.
       const sine=clamp((offset-flow*line)/radius,-.975,.975)
       v.z-=dt*5.7
       v.x-=dt*(10.917*sine+(offset-flow*line)*.527)
       if(main){
          // Transport the relative velocity in the channel cross-section.
          // Gravity still resolves the bank, so a lateral input can clear
          // the rolled edge and a jump keeps the full exit velocity.
          const next=p.z+v.z*dt
          const current=flow?flow*(runnel(next)-line):0
          this.channelDrift=(gutterTurn(next)-gutterTurn(p.z)+current)/dt
          v.x+=this.channelDrift
       }
     }
   }else if(!this.rope){
     const air=interior?3.582:this.diving?22:airAccel
     v.x+=ax*air*dt;v.z+=az*air*dt
     const drag=Math.exp(-dt*(this.wallDelay?1.33:interior?demand?.934:this.fromCart?2.93:4.17:demand?airDrag:.75))
     v.x*=drag;v.z*=drag
     if(demand){
       const speed=unit(v.x,v.z)
       const goal=interior?topSpeed:Math.max(Math.min(speed,25),topSpeed)
       v.x=mix(v.x,aimX*goal,1-Math.exp(-dt*(interior?8.15:1.44)))
       v.z=mix(v.z,aimZ*goal,1-Math.exp(-dt*(interior?8.15:1.44)))
     }
   }
   v.y=Math.max(-43,v.y-dt*(this.diving?54:this.fromCart||this.fromRidge?hopGravity:interior?15.3:streetGravity))
   if(this.rope){
     const r=this.rope
     r.age+=dt
     const dx=p.x-r.a.x,dy=p.y+.077-r.a.y,dz=p.z-r.a.z
     const dist=Math.max(.001,hypot(dx,dy,dz))
     if(r.across){
       const drop=cross(r,p,v,dt,input,this.emit)
       if(r.caught){
         if(!this.tension||this.tension.release)this.tension={age:0,release:0,x:r.span.at}
         this.tension.age=r.elapsed
       }
       if(drop)this.detach()
     }else{
     // Reel in toward a shorter radius. The remaining velocity is tangential.
     r.length=Math.max(3.35,r.start*(1-.61*clamp(r.age/1.18)))
     const toward=Math.max(0,(v.x*dx+v.y*dy+v.z*dz)/dist)
     const pull=Math.max(0,dist-r.length)*29+toward*5.2+7.2
     v.x+=(ax*12+r.fx*6-pull*dx/dist)*dt;v.z+=(az*12+r.fz*6-pull*dz/dist)*dt
     v.y+=(-pull*dy/dist+14.8+6*clamp(1-r.age/.62))*dt
     if(r.age>1.9||r.age>.64&&(dx*r.fx+dz*r.fz>5.07||p.y>r.a.y-1.3&&v.y>0))this.detach()
     }
   }
   const max=interior?Math.max(4.71,this.speed-dt*54):this.diving?30:this.rope?36:31,horizontal=unit(v.x,v.z)
   if(horizontal>max){v.x*=max/horizontal;v.z*=max/horizontal}
   v.y=clamp(v.y,-43,29)
   let strideFraction=1
   const x0=p.x,z0=p.z,oldWall=this.wall
   if(this.ground&&(flight?.dome||flight?.cap)){
     const budget=flight.dome?Math.max(.005,dt*Math.min(sprint?8.37:5.17,horizontal)):dt*horizontal
     strideFraction=roofStride(flight,p,v.x*dt,v.z*dt,budget)
   }
   const hitX=this.collide('x',v.x*dt*strideFraction,ax,az),hitZ=this.collide('z',v.z*dt*strideFraction,az,ax)
   const crown=this.wall?.b?.crown,drum=this.wall?.b?.dome||this.wall?.b?.crownRoof
   this.wall=hitZ||hitX
   const wasClimbing=this.walling
   this.walling=!!(this.wall&&!this.wallDelay&&!input.dive&&demand>.1&&this.wall.s*(this.wall.axis==='x'?ax:az)>.17)
   if(this.walling){
     if(this.rope)this.detach(false)
     v.y=interior?(sprint?2.481:1.817):(sprint?7.986:5.452)
     this.facing=this.wall.axis==='x'?Math.PI/2*this.wall.s:this.wall.s>0?Math.PI:0
     this.stick=.17
   }else if(wasClimbing){
     if(demand&&v.y>0&&oldWall?.b.cap){
        // Move the pad from the front of the masonry onto the lip.
        // A fixed launch impulse here tunnels through a steep mansard.
        const {b,axis,s}=oldWall
        const edge=axis==='z'?(s>0?b.n:b.s):(s>0?b.l:b.r)
        p[axis]=edge-s*.026
        p.y=b.top;v.y=0
        v.x=ax*Math.min(4.15,topSpeed);v.z=az*Math.min(4.15,topSpeed)
     }else if(demand&&v.y>0&&drum){
        // Keep the feet on the coping at the change from a vertical wall
        // to the acute tangent of the dome. Otherwise momentum can carry
        // the body several centimetres through a nearly vertical roof.
        v.y=0
        p.y=Math.min(p.y,drum[0][1])
     }else if(demand&&v.y>0){
        // Spring over the last strip of slate. The drop from the centre
        // of a dormer to its ends changes the rise needed by up to 34 cm.
        const launch=crown&&p.y<crown+.026?sqrt(2*22.7*Math.max(0,crown+.061-p.y))-11.35*dt:0
        const stride=interior?1.296:launch?5.17:4.15
        v.x=ax*stride;v.z=az*stride
        v.y=Math.min(v.y,interior?.751:launch||1.996)
     }
   }
   const old=p.y
   p.y+=v.y*dt
   if(!this.walling&&!this.ground)landOnPitch(this.map,p,x0,z0,old,v,dt)
   // Follow a single small downward step on the pass. Going off the
   // edge of the worktop is a fall and still uses the full ballistic arc.
   const lowStep=interior&&this.ground&&['plate','board','towel'].includes(this.surface)
   const previous=this.ground,leavingFlight=this.supportBlock?.steps||this.supportBlock?.gangway;this.ground=false
   const below=this.support(p.x,Math.max(old,p.y),p.z)
   this.supportBlock=below.solid
   this.groundY=below.floor;this.surface=below.kind
   this.rail=(below.kind==='chute'||below.kind==='canvas'||below.kind==='lead')?below.solid:null
   if(v.y>0)for(const b of this.map.near(p.x,p.z)){
     // While gripping an overhanging feather, the active climbing face
     // is the outside of that shell, not a second ceiling over the rat.
     if(b.bronze&&this.walling&&this.wall?.b===b)continue
     const bottom=underside(b,p.x,p.z)
     // A chair back projects past its legs. Keep the same clearance
     // against the underside as against the side of the seat.
     const fit=b.kind==='seat'||b.kind==='chair'||b.service?radius:radius-.02
     if(bottom<old+height-.006||p.y+height<bottom||!inside(p.x,p.z,b,fit))continue
     v.y=0;p.y=bottom-height
   }
   const descent=this.supportBlock?.vessel||lowStep&&(below.kind==='counter'||below.kind==='prep'||below.solid?.narrowRim||below.solid?.precise)
   if(p.y<=below.floor+(previous&&descent?.032:previous&&(leavingFlight||below.solid?.travel||this.rail||below.solid?.berth||below.solid?.cap||below.solid?.brow||below.solid?.drift||below.solid?.tube||below.solid?.rise||below.kind==='street'&&below.floor>0)?.195:.006)&&v.y<=0){
     if(!previous&&(v.y<-3||this.fromCart||this.fromRidge)){
       // Bend the legs and absorb forward speed on the short landing.
       // A held direction accelerates again from the next step.
       if(this.fromCart){
          v.x*=.307;v.z*=.307;this.onPass=true
          this.atTray=below.kind==='counter'&&Math.abs(byGlass.x-p.x-.15)<.096&&Math.abs(byGlass.z-p.z-.122)<.094
       }
       if(below.kind==='letter'&&this.afterGrip>0&&this.speed>8){
          this.launchSpeed=this.speed
          // Leave at least one visible compression even on a 15 Hz screen.
          this.takeoff={skew:v.x-v.z*sailSlope,time:.131}
          v.x*=.013;v.z*=.013
       }
       if(below.kind==='canvas')this.impact={x:p.x,z:p.z,age:0,amount:clamp(-v.y/12,.27,1)}
       if(below.kind==='canvas'&&this.toss===1){
          this.toss=2;this.launchSpeed=Math.min(15.61,this.speed)
          this.sailAngle=returnHeading(p.z)
          const rebound=Math.max(.5,-v.z*.318)
          v.x=sin(this.sailAngle)*rebound;v.z=-cos(this.sailAngle)*rebound
       }
       this.landing=clamp(-v.y/13,this.fromCart?.286:.23,1);this.emit('land',-v.y)
     }
     p.y=below.floor;v.y=0;this.diving=false;this.ground=true;this.fallTime=0
     if((below.kind==='building'||below.kind==='tile'||below.kind==='quay'||below.kind==='bridge'||below.kind==='deck')&&inside(p.x,p.z,below.solid,-.414))this.safe={x:p.x,y:p.y,z:p.z,pitch:this.pitch,yaw:this.yaw,facing:this.facing,deck:below.kind==='deck'}
   }else this.fallTime+=dt
   const water=p.y<(nearRiver(p.z,1)?seine.water+.113:-.41)
   if(water||Math.abs(p.x)>edge||p.z>edge||p.z<north){
     this.reset(this.safe);this.emit(water?'water':'limit');return
   }
   this.speed=hypot(v.x,v.z)
   if(this.rope?.across){
     this.facing*=Math.exp(-dt*18.529);this.turn*=Math.exp(-dt*13)
   }else if(!this.walling&&(this.speed>.195||demand>.174)){
     let heading=this.speed>.195?Math.atan2(v.x,-v.z):Math.atan2(ax,-az)
     if(this.fromCart&&Math.abs(p.x-byGlass.x+.163)<.129&&v.z<0&&Math.abs(heading)<.426){
        // Fold the shoulder towards the warm plate as the nose clears
        // the lip. Leave the velocity entirely under directional input.
        heading+=1.021*ease(-5.808,-6.071,p.z)
     }
     if(this.toss===1){
        const right=returnHeading(p.z)+.753
        heading+=ease(.198,.393,this.fallTime)*limitAngle(right-heading)
     }else if(this.toss===2&&this.ground)heading+=.753*this.landing
     const delta=limitAngle(heading-this.facing)
     this.turn=mix(this.turn,clamp(delta,-1,1),1-Math.exp(-dt*13.9))
     this.facing+=delta*(1-Math.exp(-dt*17.8))
   }else this.turn*=Math.exp(-dt*11)
   const pace=this.walling?Math.abs(v.y):this.ground?this.speed:0
   this.pace=mix(this.pace,pace,1-Math.exp(-dt*16.3))
   this.stride+=gaitRate(pace,this.room==='kitchen'||this.room==='dining')*dt
   this.moving=mix(this.moving,clamp(pace*1.25),1-Math.exp(-dt*21))
 }
}
