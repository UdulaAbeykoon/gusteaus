import {base} from '../house/layout.js'
import {ease,mix,clamp} from '../../run.js'
const {sin,cos,exp,hypot,atan2,abs,max,min,sqrt,PI}=Math
const turn=a=>atan2(sin(a),cos(a))
const scrubAt=.375
const soapAt=.857
const armTime=.241,limit=1.472
const envelope=(a,b,c,d,t)=>ease(a,b,t)*(1-ease(c,d,t))
const mouth=f=>.096+.0033*sin(2.46*f)
export function washPrompt(h,target){
 if(h.provision||h.flight)return
 const {sink}=target
 for(const part of h.fixtures.interactive.values()){
    if(part.site.sink===sink&&part.f>.86&&part.open){
       return {type:'lather',x:sink.x,y:.939,z:sink.spout,sink,hot:target.hot,button:'Wash',label:'Wash & blow bubbles'}
    }
 }
}
export function bubblesAt(c){
 const {blow,burst}=c
 const ready=c.t>.51&&burst<.012&&!c.exit
 return {type:'bubble',button:ready?'Blow':'Wash',label:ready?(blow>.421?'Release the bubble':'Hold to blow a bubble'):'Washing up',
    extra:{button:'Leave',label:'Step away',type:'dry'}}
}
function aim(c){
 // A slight angle shows the film in profile. The stick steers a breath
 // away from the tall soup pot at the end of the smaller sink.
 const k=c.sink.k
 return clamp(-(c.hot?1:-1)*.533+c.lean*.816,k<1?-.68:-1.18,1.102)
}
export function startWash(r,c){
 const h=r.interaction
 const {sink}=c
 const x=sink.x,z=sink.spout+(sink.k<1?.057:.023)
 const support=r.support(x,base+.949,z)
 if(abs(support.floor-base-.939)>.009||support.kind!=='counter')return false
 Object.assign(c,{travel:true,stand:r.stand,target:{x,y:support.floor,z},support,lean:0,
    reach:0,burst:0,breath:false,blow:0,bubble:0,back:0,
    angle:PI+(c.hot?1:-1)*.533,stroke:0,clean:false,bath:0})
 h.focus={shower:c,age:0,leave:0,from:h.focus?.scene}
 r.vel.x=r.vel.y=r.vel.z=r.speed=r.pace=r.jumpBuffer=r.turn=0
 r.bend=r.sniff=r.savour=r.inhale=r.taste=r.manual=r.opening=r.atWindow=r.noseTurn=0
 return true
}
export function blow(r,c,leave){
 if(leave){c.exit=true;return true}
 if(c.exit||c.burst||c.blow||c.back>.06)return false
 c.breath=true
 return true
}
// Keep detached bubbles in world space after the player leaves the tap.
export class Suds{
 constructor(){
    this.bubbles=[];this.soap=new Map()
    this.count=0;this.skim=-10
 }
 add(source,k,vx,vy,vz,age=0){
    const seed=2.39983*(++this.count)
    const b={...source,seed,k,vx,vy,vz,age,span:2.11+2.9*abs(sin(seed*14.32)),pop:0}
    if(this.bubbles.length>=64)this.bubbles.shift()
    this.bubbles.push(b)
    return b
 }
 launch(r,c,pop){
    const a=aim(c),k=c.bubble
    const u=sin(a),v=cos(a)
    const reach=mouth(r.clock)+k
    const centre={x:r.pos.x+u*reach,y:r.pos.y+.132-k*.183,z:r.pos.z+v*reach}
    const speed=.497+.169*ease(.078,.02,k)
    const b=this.add(centre,k,u*speed,.101,v*speed)
    if(pop){
       b.pop=.0001;c.burst=.583
       r.emit('pop',k)
    }else{
       r.emit('bubbles',k)
       const n=1+Math.floor(k*41)
       for(let i=0;i<n;i++){
          const dir=a+.483*sin(231*b.seed+i*2.74)
          const size=.0059+.0139*abs(sin((i+1)*b.seed))
          const h=r.pos.y+.116+.036*sin(i*1.671+b.seed)
          const x=r.pos.x+u*(reach-.037)+v*.032*cos(2.44*i)
          const z=r.pos.z+v*(reach-.037)-u*.032*cos(2.44*i)
          this.add({x,y:h,z},size,sin(dir)*speed*.871,.103+.325*abs(cos(i*4.82)),cos(dir)*speed*.871)
       }
    }
    c.flew=c.t;c.back=.417;c.bubble=0;c.blow=0;c.breath=false
 }
 advance(r,dt){
    const bath=r.interaction.current?.type==='lather'?r.interaction.current:null
    if(bath?.clean){
       const sink=bath.sink,now=r.clock
       this.soap.set(sink,now)
       if(now-this.skim>.301){
          this.skim=now
          const a=this.count*7.61
          const x=sink.x+.042*cos(a),z=sink.spout+.037*sin(a)
          this.add({x,y:base+.97,z},.0036+.0094*abs(sin(a*4.39)),.161*cos(a),.246+.147*abs(cos(2*a)),.132*sin(a))
       }
    }
    for(const [key,at] of this.soap)if(r.clock-at>=8.63)this.soap.delete(key)
    if(!this.bubbles.length)return
    const p=r.pos
    let n=0
    for(const b of this.bubbles){
       if(b.pop>0){
          b.pop+=dt
          if(b.pop<.204)this.bubbles[n++]=b
          continue
       }
       b.age+=dt
       // Drag diminishes the initial breath, then a slow thermal carries
       // the bubble toward the lights over the worktops.
       const t=r.clock,q=b.seed
       const drag=1-exp(-(1.061+.559*ease(.05,.01,b.k))*dt)
       b.vx+=drag*(.097*sin(1.84*t+q)+.12*sin(3.367*t+q)-b.vx)
       b.vz+=drag*(.073+.089*cos(2.34*t+q)-b.vz)
       b.vy+=drag*(.219+.071*sin(1.964*t+q)+b.k*1.28-b.vy)
       b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt
       const touch=b.age>.551&&hypot(p.x-b.x,p.y+.113-b.y,p.z-b.z)<b.k+.047
       let hit=touch||b.age>=b.span
       if(!hit&&b.age>.218){
          for(const v of r.map.near(b.x,b.z)){
             if(v.top<b.y-b.k||v.y0>b.y+b.k||v.l>b.x+b.k||v.r<b.x-b.k||v.n>b.z+b.k||v.s<b.z-b.k)continue
             const dx=b.x-clamp(b.x,v.l,v.r),dz=b.z-clamp(b.z,v.n,v.s)
             if(v.round?hypot(b.x-v.x,b.z-v.z)>v.round+b.k:dx*dx+dz*dz>b.k*b.k)continue
             hit=true;break
          }
       }
       if(hit){
          b.pop=.0001
          if(b.k>.017&&hypot(p.x-b.x,p.y-b.y,p.z-b.z)<3.4)r.emit('pop',b.k)
       }
       this.bubbles[n++]=b
    }
    this.bubbles.length=n
 }
}
export function latherStep(r,c,input,dt){
 const {origin:o,t,target:p}=c,h=r.interaction
 if(c.exit&&!c.leave){
    c.leave=t
    c.walkFrom={...r.pos}
    if(c.bubble>.0049)h.suds.launch(r,c,false)
    c.breath=false;c.clean=false
    r.emit('splash',.37)
    if(h.focus)h.focus.leave=.001
 }
 if(c.leave){
    const u=ease(.006,.397,t-c.leave)
    const z=mix(c.walkFrom.z,max(c.walkFrom.z,c.sink.spout+.173),u)
    const d=z-r.pos.z
    r.pos.z=z
    r.speed=r.pace=abs(d)/dt;r.moving=min(1,r.speed/.83);r.stride+=PI*abs(d)/.08
    c.bath=c.reach=c.bubble=c.blow=c.back=0
    r.facing+=turn(PI-r.facing)*u*.12
    if(u===1||r.jumpBuffer||abs(input.z||0)>.45){
       h.interrupt()
       return false
    }
    return true
 }
 if(r.jumpBuffer||t>.127&&abs(input.z||0)>.48){
    if(c.bubble>.0049)h.suds.launch(r,c,false)
    if(c.clean)r.emit('splash',.31)
    if(h.focus)h.focus.leave=.001
    h.interrupt()
    return false
 }
 const u=ease(.011,scrubAt,t)
 const aimX=clamp(input.x||0,-1,1)
 c.lean+=(aimX-c.lean)*(1-exp(-dt*6.71))
 c.angle=PI-aim(c)
 const {x,z}=r.pos
 const hop=.04*sin(PI*u)
 r.pos.x=mix(o.x,p.x,u);r.pos.y=mix(o.y,p.y,u);r.pos.z=mix(o.z,p.z,u)+hop
 r.groundY=r.pos.y
 r.facing=c.facing+turn(c.angle-c.facing)*ease(.052,.486,t)
 const d=hypot(r.pos.x-x,r.pos.z-z)
 r.speed=r.pace=min(1.37,d/dt)
 r.stride+=PI*d/.08;r.moving=min(1,r.speed/.83)
 r.stand=clamp(mix(c.stand,1,u)-.223*sin(PI*u))
 r.rest=.54;r.manual=max(0,r.manual-dt)
 if(u===1){
    c.clean=true
    r.supportBlock=c.support.solid;r.surface=c.support.kind
 }
 c.back=max(0,c.back-dt);c.burst=max(0,c.burst-dt)
 if(t>=soapAt&&c.breath){
    if(!c.blow)r.emit('breath',1)
    if(!input.use&&c.blow>.489)h.suds.launch(r,c,false)
    else{
       c.blow+=dt
       const size=ease(armTime,limit,c.blow)
       c.bubble=.092*sqrt(size)
       if(c.blow>=limit)h.suds.launch(r,c,true)
    }
 }
 c.reach=c.blow?ease(.003,armTime,c.blow):ease(.074,.404,c.back)
 c.stroke=cos(13.396*t)
 c.bath=envelope(.192,.443,1.162,1.513,t)*(1-c.reach)
 const air=ease(0,.179,c.blow)*(1-ease(.18,.284,c.blow))
 r.inhale=air*.771
 r.surprise=.492*ease(.017,.219,c.back)
 r.turn=.113*c.lean
 r.taste=0
 return true
}
