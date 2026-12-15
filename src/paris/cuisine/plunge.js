import {ingredients} from './stock.js'
import {catchSlice} from './catch.js'
import {ease,clamp,mix} from '../../run.js'
import {base} from '../house/layout.js'
import {flavours} from './stations.js'

const {sin,cos,hypot,atan2,exp,PI,max}=Math
const tau=2*PI
const wrap=t=>atan2(sin(t),cos(t))
export const deep=s=>s&&s.radius>.201&&s.y-s.rim+s.height>.3
export const canDive=r=>r.ground&&deep(r.broth.inside)&&!r.chef.mounted&&!r.interaction.current&&!r.interaction.balance

// Slices occupy a slow, depth-dependent return current under the stew.
// Read the same positions for the mesh, the prompts and the pickup.
function eddies(r,s){
 const additions=ingredients(r.cooking.pans[s.i])
 const types=s.i===0?[3,5,0,3,1,4,5,3,1]:[0,2,4,1,0,3,2,0,5]
 return types.map((id,i)=>({
    id:additions.at(-1-i)??id,index:i,
    key:'marmite-'+s.i+'-'+i,
    radius:.134+.026*cos(i*2.523),
    phase:i*2.39996+s.i*1.766,
    low:.146+.038*cos(.917*i),
    drift:.113+.081*sin(i*4.317),
    size:.689+.146*cos(3.467*i)
 }))
}
export function morselAt(d,f,t){
 const {phase,radius,drift,low,index}=f
 const a=phase+t*drift+d.spin*.639
 const r=radius+.009*sin(t*1.842+phase)
 return {x:r*sin(a),y:-low+.044*sin(t*1.446+index*1.24),z:-r*cos(a),a}
}
function choose(r,d){
 const t=d.t
 const {x,z}=d
 const u=sin(r.facing),v=-cos(r.facing)
 let best=.311,bite
 for(const f of d.food){
    if(r.interaction.recent.has(f.key))continue
    const where=morselAt(d,f,t)
    const dx=where.x-x,dz=where.z-z
    const ahead=u*dx+v*dz
    if(ahead<-.021)continue
    const distance=hypot(dx-u*.113,dz-v*.113,.806*(where.y-d.level))
    const priority=distance+(ahead<.049?.031:0)
    if(priority<best){
       best=priority;bite=f
    }
 }
 return bite
}
export function swimActions(r,d){
 if(d.exit||d.p<.816||d.snack)return
 const f=choose(r,d)
 const extra=f?{type:'morsel',label:'Catch '+flavours[f.id].name.toLowerCase(),food:f,button:'Taste'}:null
 return {type:'spin',site:d.site,button:'Spin',label:'Swirl the soup',extra}
}
export function underwaterAction(r,d,second){
 const target=swimActions(r,d)
 if(!target)return false
 const {site}=d
 if(second){
    const f=target.extra?.food
    if(!f)return false
    d.snack={f,at:d.t,angle:r.facing}
    r.emit('scoop',f.id)
 }else if(d.t-d.last>.814){
    d.last=d.t
    const q=r.broth.pans[site.i]
    q.waves?.disturb(d.x,d.z,.078,.483)
    r.emit('eddy',true)
 }else return false
 return true
}
export function diveStep(r,dt,input){
 const b=r.broth
 const down=!!input.sniff
 const trigger=b.asked||down&&!b.previous
 b.asked=false;b.previous=down
 let d=b.dive
 if(d&&(r.chef.mounted||!r.ground||r.supportBlock?.vessel!==d.site)){
    b.dive=null
    return false
 }
 if(!d){
    if(!trigger||!canDive(r)||r.jumpBuffer>0)return false
    const s=b.inside
    const x=r.pos.x-s.x,z=r.pos.z-s.z
    const t=0
    d=b.dive={site:s,t,p:0,exit:false,leap:false,origin:{x,z},enter:r.facing,down:r.pitch,
       level:-.151,x:0,z:0,vx:0,vz:0,stroke:0,spin:0,last:-2,push:0,turn:r.facing,food:eddies(r,s)}
    r.interaction.focus=null
    b.splash(r,s,x,z,.756)
    r.emit('eddy',false)
 }else if(trigger||r.jumpBuffer>0){
    if(!d.exit&&d.p>=.503)d.origin={x:0,z:0}
    d.exit=true
    d.leap||=r.jumpBuffer>0
 }
 const p=r.pos,s=d.site
 d.t+=dt
 d.p=clamp(d.p+dt*(d.exit?-1.183:.916))
 const f=ease(.016,.496,d.p),w=ease(.116,.789,d.p)
 const motion=ease(.563,.953,d.p)
 const side=input.x||0,along=input.z||0
 const power=clamp(hypot(side,along))
 const forwardX=sin(r.yaw),forwardZ=-cos(r.yaw)
 const u=side*(-forwardZ)+along*forwardX,v=along*forwardZ+side*forwardX
 const dtSpin=d.t-d.last
 const rotating=ease(0,.144,dtSpin)*(1-ease(.471,.847,dtSpin))
 const kick=ease(0,.743,dtSpin)
 d.spin+=dt*(3.183*rotating)
 const flow=r.broth.pans[s.i]
 flow.turn+=dt*2.614*rotating
 if(power>.098&&!d.snack)d.turn=atan2(u,-v)
 d.push=mix(d.push,power*motion,1-exp(-dt*6.536))
 d.stroke+=dt*(5.447+d.push*8.379+rotating*5.135)
 const aim=d.turn+tau*kick
 const curl=rotating*.038
 const velocity=(input.sprint?.267:.164)*motion/(max(1,hypot(side,along)))
 d.vx=mix(d.vx,u*velocity+curl*sin(aim),1-exp(-dt*7.8))
 d.vz=mix(d.vz,v*velocity-curl*cos(aim),1-exp(-dt*7.8))
 d.x+=dt*d.vx;d.z+=dt*d.vz
 const rad=hypot(d.x,d.z),limit=.066
 if(rad>limit){
    d.x*=limit/rad;d.z*=limit/rad
 }
 d.level=-.155+.017*sin(d.t*2.34)+.008*sin(d.stroke*1.643)+.025*rotating-.034*clamp(r.pitch-d.down,-.625,.7)
 r.facing+=wrap(aim-r.facing)*(1-exp(-dt*(rotating?32:11)))
 d.nibble=d.grasp=0
 if(d.snack){
    const {at,f:food}=d.snack,t=d.t-at
    const obj=morselAt(d,food,d.t)
    const a=atan2(obj.x-d.x,d.z-obj.z)
    const hold=ease(0,.38,t)*(1-ease(.789,1.352,t))
    r.facing+=wrap(a-r.facing)*hold
    d.grasp=ease(.066,.482,t)*(1-ease(.874,1.346,t))
    d.nibble=t
    if(t>=.846&&!d.snack.ate){
       d.snack.ate=true
       const title=flavours[food.id]
       r.interaction.recent.set(food.key,r.interaction.elapsed)
       r.emit('taste',{...title,shape:'broth'})
    }
    if(t>1.512)d.snack=null
 }
 if(!d.exit&&f<1)r.facing=d.enter+wrap(r.facing-d.enter)*f
 const push=.034*motion
 const X=s.x+mix(d.origin.x,d.x,f)-push*sin(r.facing)
 const Z=s.z+mix(d.origin.z,d.z,f)+push*cos(r.facing)
 p.x=X
 p.z=Z
 p.y=base+s.y+mix(-.062,d.level-.055,w)
 r.vel.x=d.vx;r.vel.z=d.vz;r.vel.y=0
 r.speed=hypot(d.vx,d.vz);r.pace=r.moving=r.turn=r.landing=r.sniff=r.rest=0
 r.jumpBuffer=0;r.coyote=.139;r.groundY=p.y;r.ground=true
 r.bend=r.savour=r.inhale=r.taste=0
 r.surprise=rotating*.581
 r.stand=1-w
 r.opening=0;r.manual=0
 d.weight=w
 d.strokePower=rotating
 if(d.exit&&d.p===0){
    b.splash(r,s,p.x-s.x,p.z-s.z,d.leap?1.078:.597)
    b.dive=null
    if(d.leap)r.jump()
 }
 return true
}


export function swimPose(r){
 const d=r.broth.dive
 if(!d)return null
 const u=d.weight
 const a=d.stroke
 const bite=d.snack?d.nibble:0
 const p=d.strokePower
 return {paddle:d,roll:.097*u*sin(a+.711)+.264*p,
    pitch:mix(1.386,-.057+.042*cos(a*2)+.167*d.grasp,u)-.481*sin(PI*u)*(d.exit?-1:1),
    yaw:-r.facing+.053*u*sin(a),stand:1-u,turn:.181*sin(a)*u,play:0,
    floor:d.p>.624?null:r.groundY,tailFloor:null,crockery:null,morsel:bite,pulling:catchSlice(d),
    taste:ease(.569,.83,bite)*(1-ease(1.112,1.452,bite)),lookUp:u*.226-.771*d.grasp}
}
