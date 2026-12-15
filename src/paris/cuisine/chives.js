import {protest} from './reprimand.js'
import {Vector3,Quaternion,Matrix4} from 'three'
import {base,chefs} from '../house/layout.js'
import {maple,warmer,chives} from '../house/mise.js'
import {clamp,ease,mix} from '../../run.js'
import {grasp} from '../trapeze.js'
import {notify} from './attention.js'
const {sin,cos,hypot,abs,max,min,atan2,PI,exp}=Math
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const wrap=a=>atan2(sin(a),cos(a))
const pulse=(a,b,c,d,x)=>ease(a,b,x)*(1-ease(c,d,x))
const floor=base+maple.h+warmer.h
const station=chefs.commis
const mark={x:-4.107,z:-6.112}
const radial=.594
const face=PI/2+radial
const origin=V(mark.x,floor,mark.z)
const up=V(0,1,0)
const stem=V(cos(radial),0,sin(radial))
const lateral=V(-sin(radial),0,cos(radial))
const chive={name:'Chives',flavour:'A sweet crunch, then a sharp little kick',shape:'herb'}
export function offerBunch(r,consider){
   const p=r.pos
   if(abs(p.y-floor)>.034||p.z> -5.965||p.x> -3.761)return
   const d=hypot(p.x+3.997,1.441*(p.z+6.065))
   if(d<.201)consider({type:'chives',label:'Tug Skinner’s chives',button:'Tug',x:chives.x-.127,y:floor-base+.047,z:chives.z-.092},d-.232)
}
export function fetchBunch(r){
   const p={...r.pos}
   const b={kind:'chives',age:0,start:p,stand:r.stand,facing:r.facing,pitch:r.pitch,yaw:r.yaw,
     effort:0,strength:0,pull:0,across:0,wave:0,thrust:0,counter:0,last:0,slip:0,
     distance:hypot(p.x-mark.x,p.z-mark.z),returning:0,release:0,won:0}
   b.motion=chiveMotion(b)
   r.interaction.balance=b
   r.interaction.focus=null
   r.vel.x=r.vel.y=r.vel.z=r.jumpBuffer=r.speed=r.moving=r.pace=r.turn=0
   r.sniff=r.savour=r.opening=r.manual=r.atWindow=r.trolleyView=0
   r.emit('pluck','grip')
}
export function tugPrompt(b){
 if(b.won||b.release||b.returning)return
 return {type:'pull',button:'Pull',label:'Hold to pull',extra:{type:'drop',button:'Let go',label:'Let go'}}
}
// The cook's hand, the moving green blades and both sets of fingers all
// depend on the same span. Use world metres here, including the floor.
export function chiveMotion(b){
 const {age:t,won:w,release,across,thrust,pull,wave,counter}=b
 const exit=ease(0,.398,release)
 const recoil=b.jumped?pulse(0,.124,.281,.592,release):0
 const land=1-exit
 const inPlace=ease(.093,.558,t)
 const reach=ease(.313,.773,t)*land
 const loaded=ease(.656,1.024,t)*land
 const strain=loaded*(1-ease(.001,.157,w))
 const shock=pulse(0,.143,.293,.689,w)
 const lurch=pulse(.117,.461,.584,1.12,w)
 const shake=sin(w*24.91)*pulse(.368,.608,.942,1.395,w)
 const chew=pulse(.428,.794,1.034,1.409,w)
 const sneeze=pulse(1.162,1.282,1.351,1.664,w)
 const peep=ease(.036,.263,t)*(1-ease(.018,.381,release))
 const grab=ease(.453,.806,t)*land*(1-ease(.995,1.274,w))
 const lean=strain*(.127+.723*thrust+.102*wave-.192*counter)
 const turn=across*.252*strain
 const a=radial+turn
 const back=lean*.037+.019*strain*pull+.086*ease(.0,.314,w)-.014*ease(.323,.592,w)
 const foot=origin.clone().addScaledVector(stem,-back).addScaledVector(lateral,-.049*across*strain)
 const rise=pulse(.004,.138,.163,.311,w)
 const bob=rise*.027
 const bracing=pulse(.27,.373,.415,.672,w)
 const chest=foot.clone().add(V(0,bob+.108-.008*bracing,0))
 const centre=chest.clone().addScaledVector(V(cos(a),0,sin(a)),.052-.016*lean+.012*counter*strain-.014*shock)
 centre.y+=.009*lean-.011*counter*strain+.017*shock+.002*sin(t*7.07)
 // The far end winds around the cook's thumb before the rat breaks the stem.
 const root=origin.clone().addScaledVector(stem,.267+.012*counter*strain-.038*pull*strain-.006*thrust*wave)
 root.addScaledVector(lateral,-.008-.027*across*strain+.028*shock)
 root.y+=.106+.014*lean+.019*counter*strain+.004*sin(t*4.2)+.052*shock-.036*lurch
 root.x+=.06*shock-.022*lurch
 root.z+=.035*shock-.019*lurch
 const start=V(chives.x-.114,floor+.029,chives.z+.025)
 const hand=start.lerp(root,ease(.19,.809,t)*(1-ease(.74,1.36,w)))
 const direction=hand.clone().sub(centre).normalize()
 const yaw=face+turn
 return {recoil,reach,loaded,peep,exit,land,grab,lean,shock,lurch,shake,chew,sneeze,strain,
    foot,bob,rise,bracing,yaw,inPlace,centre,hand,direction,approach:ease(0,.363,t)*land}
}

// Moving the stick leans either way and adds leverage against the
// cook. Short taps give a quick jerk. Holding works on touch and pads.
export function pullBunch(r,b,dt,input){
 b.age+=dt
 const t=b.age
 if(r.jumpBuffer>0&&!b.release){
    b.release=.0001
    b.jumped=true
    r.coyote=.129;r.ground=true
 }
 if(b.release){
    b.release+=dt
    b.motion=chiveMotion(b)
    if(b.release>.649)r.interaction.balance=null
    return false
 }
 const s=input.x||0,z=input.z||0
 const smooth=(x,y,k)=>mix(x,y,1-exp(-dt*k))
 if(b.won){
    b.won+=dt
    if(b.won>.714&&!b.bit){
       b.bit=true
       r.emit('taste',chive)
    }
    if(b.won>1.253&&!b.achoo){
       b.achoo=true
       r.emit('sneeze')
       notify(r,'rattle')
    }
    if(b.won>1.931){b.release=.0001;protest(r,true)}
 }else{
    const ready=ease(.637,.904,t)
    b.slip=max(0,b.slip-dt)
    b.across=smooth(b.across,clamp(s,-1,1),9.347)
    const effort=max(input.use?1:0,b.slip>0?.937:0,clamp(-z)*.87)
    b.strength=smooth(b.strength,effort,effort>b.strength?11.34:6.8)
    b.effort+=dt*b.strength*ready
    const cycle=b.effort*3.897
    b.wave=sin(2*PI*cycle)
    b.thrust=b.strength*(.793+.207*b.wave)
    b.counter=max(0,sin((t-.762)*6.861))**2
    const delta=(.537+.219*b.thrust+.189*abs(b.across)+.287*clamp(-z))*b.strength
    b.pull=clamp(b.pull+dt*ready*(delta-.19*b.counter-.034))
    if(b.pull===1){
       b.won=.0001
       r.emit('pluck','snap')
    }else if(Math.floor(cycle)>b.last&&b.strength>.34){
       b.last=Math.floor(cycle)
       r.emit('pluck','pull')
    }
 }
 const m=b.motion=chiveMotion(b)
 const {foot,bob,inPlace,rise,bracing,lean,shock,sneeze,chew}=m
 const p=r.pos,walk=pulse(.031,.184,.389,.639,t)
 const ground=mix(b.start.y,floor,inPlace)
 p.x=mix(b.start.x,foot.x,inPlace)
 p.z=mix(b.start.z,foot.z,inPlace)
 p.y=ground+bob
 r.facing=b.facing+wrap(m.yaw-b.facing)*ease(.014,.48,t)
 r.groundY=ground;r.surface='board'
 r.ground=rise<.032;r.coyote=.129
 r.rest=.131;r.savour=0;r.sniff=0;r.look=0;r.noseTurn=0
 r.manual=max(0,r.manual-dt)
 r.stand=mix(b.stand,1,ease(.041,.46,t))-.297*walk-.163*bracing
 r.landing=bracing;r.turn=0;r.fallTime=0
 r.bend=0;r.inhale=clamp(.348*lean+.542*sneeze)
 r.surprise=clamp(shock+.69*bracing+.904*sneeze)
 r.taste=chew
 if(b.release){
    const below=r.support(p.x,p.y+.043,p.z)
    r.groundY=p.y=below.floor
    r.supportBlock=below.solid;r.surface=below.kind
 }
 return true
}
export function chiveHand(m){
 const {hand,direction}=m
 // Express the axis in the cook's unrotated station frame.
 const across=V(direction.x,-direction.y,direction.z)
 const along=V().crossVectors(V(0,-1,0),across).normalize()
 const normal=V().crossVectors(across,along).normalize()
 const contact=V(2*station.x-hand.x,hand.y,2*station.z-hand.z)
 contact.addScaledVector(along,-.00246).addScaledVector(normal,-.00718)
 return {contact,along,normal}
}

function chiveGrip(centre,axis,s){
 const side=V().crossVectors(axis,up).normalize()
 const palm=V().crossVectors(side,axis)
 const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(axis,palm,side))
 q.multiply(new Quaternion().setFromAxisAngle(V(1,0,0),s*1.319))
 const goal=centre.clone().addScaledVector(axis,s*.0098)
 const wrist=goal.clone().sub(V(0,grasp.y,grasp.z).applyQuaternion(q).multiplyScalar(.125))
 return {q,wrist,goal}
}
export function chivePose(r){
 const b=r.interaction.balance
 if(b?.kind!=='chives'||b.release)return null
 const {age:t,won:w,motion:m}=b
 const {grab,lean,shock,chew,strain,bracing}=m
 const centre=m.centre.clone(),direction=m.direction.clone()
 const turn=ease(.018,.349,w)
 const a=radial-.319*chew
 const axis=V(-sin(a),.231+sin(5.48*t)*.041,cos(a)).normalize()
 direction.lerp(axis,turn).normalize()
 centre.y+=chew*.026+.012*shock
 const grips=[-1,1].map(s=>chiveGrip(centre,direction,s))
 function lift(head){
    if(chew<=0)return
    // Set the bite point after the jaw and snout have been animated.
    const bite=head.localToWorld(V(.0,-.36-.017*cos(29.32*w),-.474))
    const side=V(1,0,0).transformDirection(head.matrixWorld)
    if(side.dot(direction)<0)side.negate()
    centre.lerp(bite,chew);direction.lerp(side,chew).normalize()
    grips[0]=chiveGrip(centre,direction,-1)
    grips[1]=chiveGrip(centre,direction,1)
 }
 const tilt=m.strain*(.209*lean-.039*b.counter+.023*sin(3.74*t))+.259*shock-.187*bracing
 return {pulling:{grips,grab,centre,direction,lift},airborne:0,glide:0,stand:1,carry:true,
    yaw:-r.facing,plantedYaw:-r.facing,
    pitch:mix(1.067,1.419,ease(.186,.619,t))+tilt,
    roll:strain*(b.across*.209+.039*b.wave)+.111*shock,
    lookUp:.291*m.reach+.107*lean-.566*chew-.229*shock,
    flavour:'pepper',morsel:w,wash:0}
}

const eye=V(),centroid=V(),at=V()
export function chiveLens(cam,frame,target,r,tall,b){
 const {age,release,across,won,motion:m}=b
 const w=ease(.036,.78,age)*(1-ease(0,.582,release))
 if(!w)return 0
 const before=cam.position.distanceTo(target)
 const turn=clamp(wrap(r.yaw-b.yaw),-.42,.411)
 const tilt=clamp(r.pitch-b.pitch,-.331,.496)
 const close=pulse(.241,.842,1.367,1.951,won)
 const d=(.733+.128*tall-.252*close)*clamp(r.zoom,.842+.101*tall,1.112)
 const a=-.911-.083*tall+(.081-.068*tall)*across*m.strain+(.074-.059*tall)*sin(2.19*age)-turn*(1-.67*tall)-.111*close
 centroid.set(-3.987+.041*tall-(.172+.05*tall)*close-.033*tall*m.shock,floor+.284-.014*tall-.135*close,-5.974+.036*tall-(.105+.054*tall)*close-.023*tall*m.shock)
 eye.set(min(-3.227,centroid.x-d*sin(a)),centroid.y+d*(.036+tilt)-.042-.014*m.shock+.013*close,max(-6.421,centroid.z-d*cos(a)))
 at.copy(target).lerp(centroid,w)
 // Track around the back of the board, keeping enough distance to
 // the ears at mid-orbit. The tiles limit the arc at the rear.
 const v=cam.position
 const start=atan2(v.x-target.x,target.z-v.z)
 const end=atan2(eye.x-centroid.x,centroid.z-eye.z)
 const angle=start+wrap(end-start)*w
 const boom=mix(hypot(v.x-target.x,v.z-target.z),hypot(eye.x-centroid.x,eye.z-centroid.z),w)
 const arc=4*w*(1-w)
 // A departing rat can sprint or jump before this orbit is complete.
 // Lead with the pivot and keep it below the hanging pans.
 const follow=release?max(arc*.946,pulse(.002,.198,.358,.568,release)*.991):arc*.453
 const running=release?ease(.137,.823,r.speed)*(1-r.stand)*.037:0
 at.x=mix(at.x,r.pos.x+running*sin(r.facing),follow)
 at.z=mix(at.z,r.pos.z-running*cos(r.facing),follow)
 at.y=mix(at.y,r.pos.y+.102,follow)
 const height=mix(v.y,eye.y,w)+(.091-.039*tall)*arc
 const wall=max(-6.428,at.z-boom*cos(angle))
 v.set(at.x+boom*sin(angle),min(height,base+1.236+.374*ease(-6.409,-6.104,wall)),wall)
 const margin=hypot(v.x-r.pos.x,v.z-r.pos.z)
 const crowd=ease(.483+.151*tall,.183,margin)*ease(.017,.314,arc)
 if(crowd>0){
    at.x=mix(at.x,r.pos.x,crowd)
    at.z=mix(at.z,r.pos.z,crowd)
    at.y=mix(at.y,r.pos.y+mix(.054,.116,r.stand),crowd)
 }
 cam.lookAt(at)
 const field=max(50.91,min(103,360/PI*Math.atan(.482/cam.aspect)))
 cam.fov=mix(cam.fov,field-(5.416+6.5*tall)*close,w)+6.7*arc+12.871*crowd
 frame.x*=1-w;frame.y*=1-w
 return mix(before,eye.distanceTo(centroid),w)
}
