import {Vector3,Quaternion,Matrix4} from 'three'
import {base} from '../house/layout.js'
import {controls,leverAngle,valve,settings,handleFor} from './flames.js'
import {mix,clamp,ease} from '../../run.js'
const {abs,atan2,min,max,sin,cos,PI,hypot}=Math
const turn=a=>atan2(sin(a),cos(a))
const V=(x,y,z)=>new Vector3(x,y,z)
const down=V(0,-1,0)
const grasp=.618
const railHeight=base+valve.top
const level=()=>railHeight

// Every set of controls belongs to one specific door and one burner.
// A door that is sliding away cannot double as a stable foothold.
export function regulator(r,near){
 if(r.interaction.provision||r.interaction.balance||near?.extra)return near
 const {x,y,z}=r.pos
 const high=abs(y-base-.918)<.038
 if(!high&&(abs(y-base)>.045||near?.type!=='oven'))return near
 let site,dist=.527
 if(high){
    if(near&&near.type!=='pot')return near
    for(const s of controls){
       const d=(s.z-z)*s.v
       if(d<-.129||d>.241||abs(x-s.centre)>.474)continue
       const gap=hypot(x-s.x,d)
       if(gap<dist){dist=gap;site=s}
    }
 }else site=handleFor(near.key)
 if(!site)return near
 const door=r.interaction.fixtures.interactive.get(site.oven)
 if(door?.open||door?.a>.001)return near
 const dial={type:'dial',x:site.x,y:valve.y,z:site.z+valve.z*site.v,site,high,button:'Heat',label:'Turn the heat dial'}
 if(!near)return dial
 near.extra=dial
 return near
}
export function dialActions(r,c){
 const fire=r.broth.heat.rings[c.site.i]
 return {type:'heat',button:'Up',level:settings[fire.n],n:fire.n,label:'Hop onto stove',extra:{type:'below',button:'Down',label:'Jump down'}}
}
export function hopOff(r,c,floor){
 if(c.leave||c.t<.14)return false
 c.wait=floor?'floor':'range'
 return true
}
function goal(r,c,floor){
 const {x,z,h,v}=c.site
 if(floor&&!c.high)return {...c.origin}
 // Choose a clear point either on the outer stove lip or at the foot
 // of the door. Keep away from the feet of the cook at the north ring.
 for(const step of [0,.118,-.115,.209,-.19,.341]){
    const X=x+v*step,Z=z+(floor?.371:-.127)*v,Y=base+(floor?0:h)
    const hit=r.support(X,Y,Z)
    if(abs(hit.floor-Y)>.016)continue
    const blocked=r.map.near(X,Z).some(b=>b.top>Y+.021&&b.y0<Y+.24&&X>b.l-.053&&X<b.r+.053&&Z>b.n-.053&&Z<b.s+.053)
    if(!blocked)return {x:X,z:Z,y:hit.floor}
 }
 return {x,y:base+(floor?0:h),z:z+v*(floor?.421:-.108)}
}
export function hopOn(r,c){
 c.travel=true
 c.stand=r.stand
 c.yaw=r.yaw;c.pitch=r.pitch
 c.perch={x:c.site.x,y:railHeight,z:c.site.z+valve.rail*c.site.v}
 c.axis=0;c.delay=0;c.grip=0;c.air=0;c.flux=0;c.leave=0;c.wait=''
 r.vel.x=r.vel.z=r.vel.y=r.speed=r.pace=r.turn=r.jumpBuffer=r.coyote=0
 r.sliding=r.walling=false;r.wall=null;r.moving=r.manual=r.launchSpeed=0
 r.opening=r.atWindow=r.rest=r.taste=r.bend=r.inhale=r.savour=r.sniff=r.noseTurn=r.landing=0
 r.interaction.focus=null
 r.emit('jump')
}
function vault(r,c,start,end,duration,age,outside){
 const u=clamp(age/duration)
 const {pos}=r
 const v=c.site.v
 const peak=4.905*duration*duration
 const y=mix(start.y,end.y,u)+peak*u*(1-u)
 // Arc away from the enamel before passing the projecting lip.
 const over=start.y>railHeight+.17||end.y>railHeight+.17
 const climb=end.y>start.y
 const g=over?climb?ease(.391,.911,u):ease(.019,.583,u):ease(.006,1,u)
 const w=over?.084:.092
 const margin=w*sin(PI*g)
 pos.x=mix(start.x,end.x,g)
 pos.z=mix(start.z,end.z,g)+v*margin
 pos.y=y
 r.ground=u===1
 r.groundY=min(end.y,start.y)
 r.supportBlock=null
 r.fallTime=duration*u
 c.air=sin(PI*u)
 r.vel.y=(end.y-start.y+peak*(1-2*u))/duration
 r.facing=c.facing+turn((v>0?0:PI)-c.facing)*ease(0,.376,c.t)
 r.stand=outside?1-ease(.003,.631,u):mix(c.stand,1,ease(.261,1,u))
 r.rest=outside?0:.961*u
 if(u===1){
    r.vel.y=r.fallTime=c.air=0;r.groundY=y;r.coyote=.121
    r.emit('land',.49)
    if(outside){
       const hit=r.support(pos.x,pos.y,pos.z)
       r.supportBlock=hit.solid;r.surface=hit.kind
       r.landing=.497
    }else r.surface='rail'
 }
 return u===1
}
export function tickDial(r,c,input,dt){
 const {t,site,origin,perch}=c
 const heat=r.broth.heat,b=heat.rings[site.i],h=r.interaction
 if(t<.481){
    if(r.jumpBuffer&&t>.194)c.wait='range'
    r.jumpBuffer=0
    vault(r,c,origin,perch,.481,t,false)
    return true
 }
 if(!c.arrived){
    vault(r,c,origin,perch,.481,.481,false)
    c.arrived=true
 }
 const axis=input.x||0
 if(!c.leave){
    if(r.jumpBuffer>0)hopOff(r,c,false)
    r.jumpBuffer=0
    const sd=abs(axis)>.348?Math.sign(axis):0
    if(!sd||sd!==c.axis)c.delay=0
    c.axis=sd
    if(sd&&!c.holding)c.goal=undefined
    if(t>=grasp&&!c.wait&&c.goal!=null&&b.age>.307){
       if(heat.turn(r,site.i,c.goal))c.changed=t
       c.goal=undefined
    }
    if(t>=grasp&&!c.wait&&!c.holding&&sd&&b.age>=.369&&c.delay<=0){
       if(heat.turn(r,site.i,b.n+sd)){c.delay=.476;c.changed=t}
    }
    c.delay=max(0,c.delay-dt)
    if(t>grasp&&c.wait&&b.age>.301){
       c.leave=t
       c.end=goal(r,c,c.wait==='floor')
    }
 }
 const off=c.leave?t-c.leave:0
 c.grip=ease(.378,.59,t)*(1-ease(.0,.131,off))
 r.manual=0
 r.stand=1;r.rest=1.276
 const age=t-(c.changed??-100)
 const linger=1-ease(2.114,2.839,age)
 // Wait for the last detent in a long turn. Rising after an intermediate
 // click and dropping back immediately makes the stove hard to read.
 const strength=age>.453&&!c.holding?ease(.453,1.06,age)*linger:0
 c.flux=mix(c.flux,strength,1-Math.exp(-dt*19))
 if(c.leave&&off>.131){
    if(!c.sent){r.emit('jump');c.sent=true}
    const above=c.end.y>perch.y
    c.exit=clamp((off-.131)/.469)
    if(above){
       r.yaw=c.yaw+turn((site.v>0?0:PI)-c.yaw)*ease(.083,.779,c.exit)
       r.pitch=mix(c.pitch,.442,ease(.09,.893,c.exit))
    }
    if(vault(r,c,perch,c.end,.469,off-.131,true)){
       h.interrupt()
       return false
    }
 }
 return true
}

export function dialPose(r){
 const c=r.interaction.current
 if(c?.type!=='dial')return
 const {site:{x,v,i,z},grip}=c
 const a=leverAngle(r.broth.heat.rings[i].angle)
 const grips=[-1,1].map(s=>{
    const u=s*valve.bar
    const target=V(x+u*v*cos(a),base+valve.y+u*sin(a),z+v*valve.z)
    const side=s*.484
    const normal=V(sin(side)*v,0,cos(side)*v),across=V(cos(side)*v,0,-sin(side)*v)
    const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across,normal,down))
    const wrist=target.clone().addScaledVector(normal,valve.r+.003999)
    wrist.y-=.0052
    return {q,wrist,target}
 })
 const planted=c.arrived&&!c.sent
 const yaw=-r.facing
 const pose={pulling:{grips,grab:grip,plant:true},yaw,plantedYaw:yaw,wash:0,soft:null,
    valve:1.167*grip,smallTap:.294,roll:a*.117*grip,lookUp:(.187+.207*c.flux)*grip,press:-a*.619*grip}
 if(planted)Object.assign(pose,{pitch:1.432,stand:1,trot:0,floor:railHeight,
    padPlane:level,surfaceAt:level,airborne:0,glide:0,footY:railHeight})
 return pose
}


// Rise past the edge of the stove just after the pointer catches. Framing
// tracks the chosen pan, preserving a little manual orbit and zoom.
const aim=V(),eye=V(),delta=V(),spot=V()
export function dialLens(cam,frame,target,r,tall,c){
 const {site:s,perch,t,flux}=c
 const v=s.v
 const out=c.exit||0
 const q=ease(.024,.511,t)*(1-ease(.583,.999,out))
 const rising=c.end?.y>railHeight
 const up=max(rising?ease(.026,.752,out):0,flux*(1-ease(.021,.459,out)))
 const sign=s.j===0?-1:s.side*s.j>0?-1:1
 const theta=(v>0?0:PI)+sign*(.873+.123*up)+.183*Math.tanh(3.173*turn(c.yaw-r.yaw))
 const ref=delta.copy(cam.position).sub(target)
 const face=atan2(ref.x,ref.z)
 const pitch=atan2(ref.y,hypot(ref.x,ref.z))
 const angle=face+turn(theta-face)*q
 const tilt=mix(pitch,.193+.536*up+clamp((r.pitch-c.pitch)*.327,-.193,.136),q)
 const goal=.538+.155*tall+(.446+.172*tall)*up
 const len=mix(ref.length(),goal*clamp(r.zoom,.814,1.31),q)
 const height=s.flat?.994:s.shallow?1.009:s.cold?1.117:s.j?1.146:1.251
 spot.set(perch.x,base+.716,perch.z-.029*v)
 spot.lerp(eye.set(s.X,base+height,s.Z+.141*v),up)
 aim.copy(target).lerp(spot,q)
 eye.set(sin(angle)*cos(tilt),sin(tilt),cos(angle)*cos(tilt))
 cam.position.copy(aim).addScaledVector(eye,len)
 cam.lookAt(aim)
 cam.fov=mix(cam.fov,39.87+5.44*tall+5.271*up,q)
 frame.x*=1-q;frame.y*=1-q
 return len+.054*up
}

