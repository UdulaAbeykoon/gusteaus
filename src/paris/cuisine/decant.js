import {Vec3} from 'cannon-es'
import {ease,clamp} from '../../run.js'

const {sqrt,hypot,sin,cos,max,min,abs}=Math
const vertical=new Vec3(0,1,0),g=9.81
const empty=(x,y,z,a,at,liquid)=>({x,y,z,a,at,liquid,volume:0,hits:[],beads:[],load:0,until:at,last:-1})
export function openStream(d,item,t,kind,tip,rim){
 const s=empty(tip.x,d.below(tip.x,tip.y+.011,tip.z,item),tip.z,0,t,kind)
 item.stream={drops:[],pools:[s],rim,last:-1,start:t,launched:0,ended:false}
 item.spill=s
 d.puddles.push(item)
 d.pouring.add(item)
}
export function lip(item,d){
 if(item.stream?.rim)return item.stream.rim(item,d)
 return d.transform(item,item.spec.x,item.spec.y+item.h,item.spec.z)
}
// The bottle and its stream share the fixed physics clock. Each sample
// inherits motion from the glass and follows a parabola until contact.
export function uncork(d,item,clock){
 if(!item.liquid||item.spill)return false
 const {body}=item,u=body.quaternion.vmult(vertical)
 if(u.y>.286)return false
 const v=lip(item,d)
 const floor=d.below(v.x,v.y+.021,v.z,item)
 if(u.y>.172||v.y>floor+.113){
    // The shoulder may settle against the rolling pin, or the glass
    // can lie on a counter with its neck hanging over empty air.
    // Check contact under the body before letting the wine trickle.
    const p=body.position
    if(body.velocity.lengthSquared()>.026||body.angularVelocity.lengthSquared()>1.39||
       p.y>d.below(p.x,p.y+.003,p.z,item)+.112||v.y<floor-.002)return false
 }
 const s=empty(v.x+.037*u.x,floor,v.z+.037*u.z,Math.atan2(u.x,u.z),clock,item.liquid)
 item.spill=s
 item.knocked=clock
 const oil=item.liquid==='oil'
 item.stream={drops:[],pools:[s],span:oil?1.324:.934,oil,start:clock,launched:0,ended:false}
 d.puddles.push(item)
 d.pouring.add(item)
 return true
}
function pour(item,d,t,dt){
 const f=item.stream,u=item.body.quaternion.vmult(vertical),p=(t-f.start)/f.span
 if(p>1)return
 // Intermittent air intake, tapering down to individual drips at the lip.
 const v=lip(item,d)
 const idx=f.launched++
 const time=clamp(p),breath=sin(22.4*time+.74*sin(17*time)+.24)
 const head=1-.49*time-.52*max(0,breath)**4*(f.oil?.46:1)
 const tilt=u.y>.172?1-.849*ease(.172,.283,u.y):1
 const strength=head*tilt*(1-ease(.721,1,time))*(1-ease(.241,.477,u.y))
 if(strength<.084||p>.797&&idx%8>3)return
 const speed=(f.oil?.296:.543)*(.448+.552*head)
 const r=item.r*(f.oil?.149:.135)*sqrt(strength)*(.651+.349*ease(0,.067,p))
 const velocity=item.body.getVelocityAtWorldPoint(v,new Vec3())
 // The fluid column cannot reverse instantly when glass bounces.
 const carry=min(1,.876/max(.01,velocity.length()))
 velocity.scale(carry,velocity)
 if(f.velocity)f.velocity.lerp(velocity,.228,velocity)
 f.velocity=velocity
 const vx=velocity.x+speed*u.x,vy=velocity.y+speed*u.y-.071,vz=velocity.z+speed*u.z
 f.drops.push({x:v.x,y:v.y-.0026,z:v.z,vx,vy,vz,idx,at:t,r,flow:strength*dt/f.span})
}
function splash(s,item,d,p,t,v,oil){
 const seed=p.idx*4.284+s.a*9
 const strength=min(1.67,.187+.67*v)*p.r*157
 if(t-s.last<.068||strength<.083)return
 s.hits.unshift({x:p.x,z:p.z,at:t,strength})
 s.hits.length=min(s.hits.length,4);s.last=t
 const count=min(9,Math.ceil(strength*(oil?1.96:5.56)))
 for(let i=0;i<count&&s.beads.length<70;i++){
    const a=seed+i*2.358
    const speed=(oil?.46:1)*(.146+.697*abs(sin(5.19*a)))*sqrt(strength)
    const vy=(.194+.784*abs(cos(7.63*a)))*(oil?.76:1)*sqrt(strength)
    const vx=sin(a)*speed+.411*p.vx,vz=cos(a)*speed+.411*p.vz
    const r=.00056+.00283*abs(sin(9.174*a))**3*sqrt(strength)
    let life=vy*2/g
    let height=d.below(p.x+vx*life,s.y+.005,p.z+vz*life,item)
    // Some droplets fly past the surface that caught their parent.
    if(height<s.y-.013){
       life=(vy+sqrt(vy*vy+2*g*(s.y-height)))/g
       height=d.below(p.x+vx*life,height+.005,p.z+vz*life,item)
    }
    s.beads.push({x:p.x,z:p.z,vx,vy,vz,r,life,height,at:t})
    s.until=max(s.until,t+life+.07)
 }
}
function land(d,item,p,t,y){
 const f=item.stream,a=Math.atan2(p.vx,p.vz)
 let best,dist=.075
 for(const s of f.pools){
    if(!s.load){
       Object.assign(s,{x:p.x,y,z:p.z,a,at:t})
       best=s;break
    }
    if(abs(s.y-y)>.0061)continue
    const gap=hypot(s.x-p.x,s.z-p.z)
    if(gap<dist){best=s;dist=gap}
 }
 if(!best){
    best=empty(p.x,y,p.z,a,t,f.pools[0].liquid)
    d.puddles.push({spill:best,b:item.b,secondary:true})
    f.pools.push(best)
 }
 const s=best
 s.load+=p.flow
 s.volume=f.rim?min(.159,item.r*1.812*sqrt(s.load)):(f.oil?.101:.164)*sqrt(min(1,(f.oil?1.548:1.72)*s.load))
 s.tested=-1
 splash(s,item,d,p,t,-p.vy,f.oil||f.rim)
}
export function decant(d,t,dt){
 for(const item of d.pouring){
    const f=item.stream,drops=f.drops
    let k=0
    for(const p of drops){
       const last=p.y
       p.x+=p.vx*dt;p.z+=p.vz*dt
       p.y+=(p.vy-.5*g*dt)*dt;p.vy-=g*dt
       const y=d.below(p.x,last+.001,p.z,item)
       if(p.y<=y+.00091&&p.vy<0){
          land(d,item,p,t,y)
       }else drops[k++]=p
    }
    drops.length=k
    if(!f.rim&&t-f.start<=f.span)pour(item,d,t,dt)
    else if(!k){
       f.ended=true
       d.pouring.delete(item)
    }
 }
}
