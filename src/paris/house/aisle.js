import {salverSkin} from './salver.js'
import {crossingDue} from '../cuisine/expedite.js'
import {nextPlant} from './promenade.js'
import {v} from './posture.js'
import {base} from './layout.js'
import {mix,clamp,ease} from '../../run.js'

// The dessert circuit occupies one narrow aisle. The runner visits four
// corners of the room, so move his cylinders through the spatial grids.
export function envelope(map,runner=false){
 const pieces=[],links=[]
 const part=(radius,kind)=>{
    const b=runner?map.slab(-7.59,1.292,2*radius,2*radius,base-48,base-48.1,kind):map.slab(-13.852,-.38,17.61,2.398,base-48,base-48.1,kind)
    b.person=runner?'charles':'service';b.service=true;b.moving=true;b.w=b.d=2*radius
    b.round=radius;b.precise=true
    pieces.push(b)
    const prev={}
    const move=(x,z,y,h)=>{
       if(runner){prev.l=b.l;prev.r=b.r;prev.n=b.n;prev.s=b.s}
       b.x=x;b.z=z;b.l=x-radius;b.r=x+radius;b.n=z-radius;b.s=z+radius
       b.top=base+y+h;b.y0=base+y
       if(runner)map.move(b,prev)
    }
    move.solid=b
    return move
 }
 for(let sign of [-1,1]){
    const shoe=[.064,.062,.059,.054].map(r=>part(r,'shoe'))
    const knee=[.073,.066,.061,.072,.083,.088].map(r=>part(r,'leg'))
    const sleeve=[.068,.063,.061,.05,.067].map(r=>part(r,'sleeve'))
    links.push({sign,shoe,knee,sleeve})
 }
 const pelvis=part(.178,'guest'),torso=part(.176,'guest'),neck=part(.138,'guest'),head=part(.121,'guest')
 const tray=runner?part(.105,'soup'):part(.186,'salver'),pastry=!runner&&part(.051,'pastry')
 const bell=!runner&&part(.147,'cloche'),grip=!runner&&part(.072,'cloche')
 const skin=!runner&&salverSkin(tray.solid,pastry.solid,bell.solid,grip.solid)
 const normal=v(),axis=v(),vertical=v(0,1,0)
 if(!runner)for(const o of [tray,pastry,bell,grip])o.solid.carrier=true
 let cx,cz,co,si
 function point(put,x,y,z,h){
    put(cx+co*x+si*z,cz-si*x+co*z,y,h)
 }
 function segment(put,a,b,t,h){
    point(put,mix(a.x,b.x,t),mix(a.y,b.y,t)-h,mix(a.z,b.z,t),h*2)
 }
 const mark=v()
 function pose(rig,o){
    const {x,z,yaw,feet,tray:d,cover:c,hook}=o
    cx=x;cz=z;co=Math.cos(yaw);si=Math.sin(yaw)
    for(let i=0;i<2;i++){
       const {sign,shoe,knee,sleeve}=links[i]
       const f=feet[i],leg=rig.legs[i].sample
       const step=Math.cos(f.pitch),bend=Math.sin(f.pitch)
       for(let j=0;j<4;j++){
          const dz=-.017+j*.061
          const distance=dz*step-.055*bend
          const h=f.y-dz*bend
          const floor=Math.max(.0001,h-.109*step-.046*Math.abs(bend))
          shoe[j](f.x+distance*Math.sin(f.yaw),f.z+distance*Math.cos(f.yaw),floor,
            Math.max(.046,h+(.081-.037*j)*step-floor))
       }
       for(let j=0;j<3;j++)segment(knee[j],leg.target,leg.mid,.1667+.3333*j,.092)
       for(let j=0;j<3;j++)segment(knee[3+j],leg.mid,leg.base,.1667+.3333*j,.094)
       const arm=rig.arms[i],{base:a,mid:b,target:h}=arm.sample
       segment(sleeve[0],a,b,.279,.104)
       segment(sleeve[1],a,b,.791,.089)
       segment(sleeve[2],b,h,.188,.078)
       segment(sleeve[3],b,h,.714,.068)
       const hand=mark.set(-sign*.008,.078,.022).applyQuaternion(arm.quat).add(h)
       segment(sleeve[4],h,hand,1,.071)
    }
    const chest=rig.point('Spine'),skull=rig.point('Head'),crown=rig.point('head_end')
    point(pelvis,0,.814+o.y,o.recoil,.312)
    point(torso,chest.x,1.083+o.y,chest.z-.017,.331)
    point(neck,chest.x,chest.y-.056,chest.z,.147)
    point(head,skull.x,skull.y-.086,skull.z+.023,crown.y-skull.y+.086)
    if(runner){
       if(o.held)point(tray,o.cup.x,o.cup.y,o.cup.z,.089)
       else {tray.solid.top=base-48;tray.solid.y0=base-48.1}
       return
    }
    point(tray,d.x,d.y,d.z,.03)
    point(pastry,d.x,d.y+.022,d.z,.06)
    point(bell,c.x,c.y+.023,c.z,.137)
    point(grip,hook.x,hook.y-.056,hook.z,.0611)
    normal.set(0,1,0).applyQuaternion(o.tilt).applyAxisAngle(vertical,yaw)
    axis.set(1,0,0).applyQuaternion(o.tilt).applyAxisAngle(vertical,yaw)
    skin.pose(normal,axis)
 }
 return {pieces,pose,surface:skin.contact}
}
function lookAt(frame,p){
 const x=p.x-frame.x,z=p.z-frame.z,co=Math.cos(frame.yaw),si=Math.sin(frame.yaw)
 const u=x*co-z*si,w=x*si+z*co,h=p.y-base
 const range=Math.hypot(u,w)
 const notice=(1-ease(.532,1.361,range))*ease(-.351,.168,w)*(1-ease(1.53,1.91,h))
 const pitch=clamp(Math.atan2(1.511-h,range+.01),-.216,.892)
 const yaw=clamp(Math.atan2(u,Math.max(.113,w)),-.956,.956)
 return {notice,pitch,yaw,u,w,h}
}

// A moving waiter stops in double support when the little traveller is
// in his lane. His head, eyes, fingers and breathing stay on the live
// clock. The step and the lid resume from the phase at which he waited.
export function aisle(waiter,map){
 const env=envelope(map)
 let last=-1,pos=null,elapsed=0,pace=1,halt=0,watch={notice:0,yaw:0,pitch:0}
 let frame
 function advance(r){
    const t=r.clock,p=r.pos
    if(t===last&&pos===p)return frame
    const dt=t-last,fresh=dt<0||dt>.13||p!==pos
    last=t;pos=p
    const b=r.supportBlock
    const ride=!fresh&&r.ground&&b?.person==='service'&&Math.abs(p.y-(b.heightAt?.(p.x,p.z)??b.top))<.008
    const X=ride&&b.x,Y=ride&&b.top,Z=ride&&b.z
    let guard=false
    if(fresh){
       halt=0;pace=1;elapsed=t
       watch={notice:0,yaw:0,pitch:0}
    }else{
       const gaze=lookAt(frame,p)
       const lane=Math.abs(gaze.u)<(halt?.317:.256)&&gaze.w>-.113&&gaze.w<(halt?1.215:1.073)
       const cook=r.chef?.inControl&&Math.abs(gaze.u)<(halt?.593:.527)&&gaze.w>-.204&&gaze.w<(halt?1.81:1.682)
       const crossing=(crossingDue(r.cooking?.orders,frame)||(lane&&gaze.h<.478||cook)&&!ride)&&frame.speed>.391
       const onDish=ride&&(b.kind==='salver'||b.kind==='pastry')
       // A stowaway can ride the whole circuit back to this table.
       // Leave the cover alone until its passenger has stepped off.
       guard=onDish&&frame.q>37.9&&frame.q<40.1||
          ride&&b.kind==='cloche'&&frame.q>30.52&&frame.q<32.89
       if(crossing&&!halt)halt=elapsed+nextPlant(frame.q)
       if(!crossing)halt=0
       const target=halt?Math.min(1,Math.sqrt(Math.max(0,(halt-elapsed)*5.1))):1
       pace=Math.min(target,pace+dt*3.276)
       if(!guard)elapsed+=dt*pace
       if(halt)elapsed=Math.min(elapsed,halt)
       for(const key of ['notice','yaw','pitch']){
          const damp=key==='notice'?(gaze.notice>watch.notice?7.4:3.2):9.41
          watch[key]=mix(watch[key],gaze[key],1-Math.exp(-dt*damp))
       }
    }
    watch.live=t
    const taste=r.interaction?.current
    watch.bite=taste?.pastry?taste.t:-1
    const previous=frame
    frame=waiter.place(elapsed,watch)
    frame.waiting=!!(halt||guard);frame.pace=guard?0:pace;frame.notice=watch.notice
    env.pose(waiter.rig,frame)
    waiter.frame=frame
    if(ride&&Math.abs(b.x-X)+Math.abs(b.z-Z)+Math.abs(b.top-Y)<.079){
       const angle=b.carrier?frame.yaw-previous.yaw:0
       const c=Math.cos(angle),s=Math.sin(angle),x=p.x-X,z=p.z-Z
       // As the landing settles, draw the weight back over the broad
       // part of the dome. The player can still step off in any direction.
       let balance=1
       if(b.kind==='cloche'&&r.speed<.24&&r.rest>.012){
          const distance=Math.hypot(x,z)
          if(distance>.093){
             const tuck=Math.min(.38*dt,(distance-.093)*(1-Math.exp(-24.3*dt)))
             balance-=tuck/distance
          }
       }
       p.x=b.x+(c*x+s*z)*balance;p.z=b.z+(c*z-s*x)*balance
       p.y=b.heightAt?.(p.x,p.z)??b.top;r.groundY=p.y
       r.facing-=angle
       if(r.manual<.01)r.yaw-=angle
    }
    return frame
 }
 const clear=passClearance(env.pieces)
 return {advance,surface:env.surface,pieces:env.pieces,clear:(r,dt)=>{
    if(frame&&Math.abs(frame.x-r.pos.x)<.91&&Math.abs(frame.z-r.pos.z)<.878)clear(r,dt)
 }}
}

// Both bodies can enter the same patch of carpet in one time step. A
// stationary wall test alone cannot see a shoe crossing the player's path.
// Separate the moving silhouettes before the next step. The shorter nose
// and rump contacts fade as the player rises to the upright pose.
export function passClearance(pieces){
 const contacts=[]
 return (r,dt)=>{
    const p=r.pos,b=r.supportBlock
    if(p.y<base-.11||p.y>base+1.845)return
    const angle=r.facing,x=Math.sin(angle),z=-Math.cos(angle)
    const stride=1-.763*r.stand
    contacts.length=0
    if(!r.ground)for(const o of pieces){
       // A descending hand can become the ceiling midway through a
       // jump. Check vertical clearance before any lateral correction.
       const head=p.y+.132-o.y0
       if(!r.ground&&head>0&&head<.072&&p.y-head>=r.groundY&&
          (p.x-o.x)**2+(p.z-o.z)**2<(o.round+.048-head)**2){
          p.y=o.y0-.132;r.vel.y=Math.min(0,r.vel.y);continue
       }
    }
    for(const o of pieces){
       if(o===b&&r.ground||b?.kind==='cloche'&&o.kind==='cloche'&&r.ground||p.y+.129<=o.y0||p.y>=o.top-.0309||Math.abs(p.x-o.x)>o.round+.238||Math.abs(p.z-o.z)>o.round+.238)continue
       contacts.push(o)
    }
    if(!contacts.length)return
    const separate=(o,offset,rr)=>{
       const a=p.x+x*offset-o.x,c=p.z+z*offset-o.z
       const d2=a*a+c*c,R=o.round+rr
       if(d2>=R*R)return false
       if(d2<1e-12){p.z+=R;return true}
       const lift=(R+.00021)/Math.sqrt(d2)-1
       p.x+=a*lift;p.z+=c*lift
       return true
    }
    // Blend the secondary probes. A sudden turn should never translate
    // the centre by the full length of the snout.
    const ox=p.x,oz=p.z
    for(const o of contacts){
       separate(o,.094*stride,.0281);separate(o,-.061*stride,.0391)
    }
    const shift=Math.hypot(ox-p.x,oz-p.z)
    if(shift>dt*1.37){
       p.x=ox+dt*1.37*(p.x-ox)/shift;p.z=oz+dt*1.37*(p.z-oz)/shift
    }
    for(let j=0;j<8;j++){
       let changed=false
       for(const o of contacts)if(separate(o,0,.0483))changed=true
       if(!changed)return
    }
    freeArc(p,contacts)
 }
}

// The two planted shoes may close a narrow gap. Project to a free arc of
// the union, rather than alternately pushing into the other shoe. A closest
// point is either radial, or where the boundaries of two disks meet.
function freeArc(p,parts){
 let x=p.x,z=p.z,best=Infinity
 function accept(u,v){
   const d=(u-p.x)**2+(v-p.z)**2
   if(d>=best)return
   for(const a of parts){
      if((a.x-u)**2+(a.z-v)**2<(a.round+.04835)**2)return
   }
   x=u;z=v;best=d
 }
 accept(x,z)
 if(!best)return
 for(let i=0;i<parts.length;i++){
    const a=parts[i],r=a.round+.0484
    const d=Math.hypot(p.x-a.x,p.z-a.z)
    if(d>1e-8)accept(a.x+(p.x-a.x)*r/d,a.z+(p.z-a.z)*r/d)
    for(let j=i+1;j<parts.length;j++){
       const b=parts[j],s=b.round+.0484,dx=b.x-a.x,dz=b.z-a.z
       const span=dx*dx+dz*dz
       if(span<=(r-s)**2||span>(r+s)**2)continue
       const l=(r*r-s*s+span)/(2*span),h=Math.sqrt(Math.max(0,r*r/span-l*l))
       accept(a.x+l*dx-h*dz,a.z+l*dz+h*dx)
       accept(a.x+l*dx+h*dz,a.z+l*dz-h*dx)
    }
 }
 p.x=x;p.z=z
}
