import {base} from '../house/layout.js'
import {footPhase,strikePosition} from '../../hero/gait.js'
import {ease} from '../../run.js'
const {cos,sin,hypot,abs,max,min,atan2}=Math
// The liquid outline, height and edge clipping are identical for the
// opaque floor, the reflection pass and each individual paw contact.
export const poolEdge=a=>.814+.083*sin(3*a+.028)+.063*cos(5*a-.541)+.067*sin(8*a+.674)+.042*cos(13*a+.274)+.014*sin(19*a)
export function onCounter(s,d,item,x,z,c,h){
 return abs(d.below(s.x+x*c+z*h,s.y+.007,s.z+z*c-x*h,item)-s.y)<.012
}
export const rays=132
// Measure the first obstruction along each radius once. The wine can
// follow a long ledge while stopping just shy of its irregular lip.
function edges(s,d,item){
 const c=cos(s.a),h=sin(s.a),limits=new Float32Array(rays)
 const size=s.liquid==='oil'?.101:.164
 for(let i=0;i<rays;i++){
    const a=i*(Math.PI*2/rays)
    const x=.654*cos(a),z=sin(a)*(sin(a)<0?.601:1.346)
    const reach=poolEdge(a)*size
    let limit=reach
    for(let j=1;j<=9;j++){
       const step=reach/9
       if(!onCounter(s,d,item,x*j*step,z*j*step,c,h)){
          let lo=(j-1)*step,hi=j*step
          for(let k=0;k<5;k++){
             const mid=.5*(lo+hi)
             if(onCounter(s,d,item,x*mid,z*mid,c,h))lo=mid
             else hi=mid
          }
          limit=max(0,lo-.00093)
          break
       }
    }
    limits[i]=limit
 }
 return limits
}
export function extent(s,angle){
 const f=rays*(angle/(2*Math.PI)+1),i=Math.floor(f)
 const edge=poolEdge(angle)*s.w
 if(!s.limits)return edge
 const left=s.limits[i%rays],right=s.limits[(i+1)%rays]
 return min(edge,left+(right-left)*(f-i))
}
export function poolSize(item,d,t){
 const s=item.spill
 if(s.tested===t)return s
 if(!s.limits&&s.volume)s.limits=edges(s,d,item)
 const size=s.volume*ease(-.147,s.liquid==='oil'?1.763:1.06,t-s.at)**.234
 s.w=s.d=size;s.tested=t
 return s
}
export function atSpill(x,y,z,s,pad=.012){
 const dx=x-s.x,dz=z-s.z
 if(abs(y-s.y)>.028||abs(dx)+abs(dz)>.369||!s.w)return false
 const c=cos(s.a),h=sin(s.a)
 const u=(dx*c-dz*h)/.654
 const w=dx*h+dz*c,v=w/(w<0?.601:1.346)
 return hypot(u,v)<=extent(s,atan2(v,u))+pad
}
const surfaces=new Set(['tile','counter','range','prep','board','linen','skirt','plate','wood','pass'])
export const maxTraces=120
const pad=(fore,side)=>({fore,side,kind:'',load:0,last:null,x:999,z:999})
export class Residue{
 constructor(){
    this.feet=[pad(true,-1),pad(true,1),pad(false,-1),pad(false,1)]
    this.reset()
 }
 reset(){
    this.traces=[];this.dust=0;this.wine=this.oil=0
    this.wipe=0;this.bath=0
    this.cream=this.coulis=0
    this.flourAt=-10
    for(const f of this.feet)Object.assign(f,pad(f.fore,f.side))
 }
 charge(kind,load=1){
    for(const f of this.feet){
       f.kind=kind;f.load=load;f.last=null
    }
 }
 advance(r,dt){
    const a=r.interaction,{fixtures,dynamics}=a
    const t=a.elapsed,p=r.pos
    // A fresh wet step can evaporate before an older flour print.
    let keep=0
    for(const p of this.traces)if(p.until>t)this.traces[keep++]=p
    this.traces.length=keep
    const tap=fixtures.washing
    const bath=tap||r.broth.inside
    const towel=a.current?.kind==='towel'
    this.wipe=towel&&a.current.type!=='nap'?a.current.t:0
    this.bath=tap?this.bath+dt:0
    const inHouse=r.room==='kitchen'||r.room==='dining'
    const time=r.clock-fixtures.flour
    if(!inHouse||r.chef.mounted){
       this.cream=this.coulis=0
       if(this.dust>0||this.wine||this.oil||this.feet.some(f=>f.load)){
          this.dust=this.wine=this.oil=0
          this.charge('',0)
       }
       return
    }
    // A daub stays on the muzzle after the first lick, even when
    // the rat is interrupted just after it reaches the mouth.
    const c=a.current
    const food=c?.type==='taste'&&c.taken&&!c.collect?c.crumb?.kind:null
    const decay=dt*(bath?3.38:towel?2.07:.0781)
    this.cream=max(0,this.cream-decay)
    this.coulis=max(0,this.coulis-decay)
    if(!bath&&(food==='cream'||food==='sauce')){
       const dab=ease(.719,.889,c.t)
       if(food==='cream'){this.cream=max(dab,this.cream);this.coulis=min(1-dab,this.coulis)}
       else{this.coulis=max(dab,this.coulis);this.cream=min(1-dab,this.cream)}
    }
    if(time>.086&&time<.424&&this.flourAt!==fixtures.flour){
       this.flourAt=fixtures.flour
       this.charge('flour');this.dust=1
    }
    if(towel){
       this.charge('',0)
       this.wine=this.oil=0
    }else if(bath)this.charge(tap?'water':'stock',tap?.867:.947)
    if(this.dust)this.dust=max(0,this.dust-dt*(bath?2.691:towel?1.46:.023+r.speed*.043))
    const planted=r.ground&&!r.walling&&!r.supportBlock?.moving&&surfaces.has(r.surface)
    let wine=0,oil=0
    const spills=dynamics.puddles
    for(const f of this.feet){
       const {side,fore}=f
       f.load=max(0,f.load-dt*(f.kind==='water'?.201:.058))
       if(!planted||bath||towel||fore&&r.stand>.724){f.last=null;continue}
       if(!f.load&&!spills.length)continue
       const stride=footPhase(r.pace,r.stride,fore,side,true)
       const fresh=stride.index!==f.last&&(stride.contact||f.last!==null)
       f.last=stride.contact||f.last!==null?stride.index:null
       if(!fresh&&r.speed>.031)continue
       const [x,z]=strikePosition(stride,p.x,p.z,r.facing,fore,side)
       let picked=false
       for(const item of spills){
          const s=item.spill
          if(hypot(x-s.x,z-s.z)>.246)continue
          if(!atSpill(x,p.y-base,z,poolSize(item,dynamics,r.clock)))continue
          f.kind=s.liquid;f.load=1
          picked=true;break
       }
       if(!f.load||picked||r.speed<.031||!fresh||hypot(f.x-x,f.z-z)<.052)continue
       const below=r.support(x,p.y+.003,z)
       const b=below.solid
       if(!b||b.moving||abs(below.floor-p.y)>.024||!surfaces.has(below.kind))continue
       const edge=b.round?b.round-hypot(x-b.x,z-b.z):min(x-b.l,b.r-x,z-b.n,b.s-z)
       if(edge<.022)continue
       const wet=f.kind==='water'||f.kind==='stock'
       const duration=wet?5.68:18.43
       const offset=below.kind==='counter'?.00131:.00083
       this.traces.push({x,y:below.floor+offset,z,fore,side,a:r.facing+side*.169,kind:f.kind,
          alpha:f.load,at:t,duration,until:t+duration})
       if(this.traces.length>maxTraces)this.traces.shift()
       f.x=x;f.z=z
       f.load=max(0,f.load-(wet?.089:.054))
    }
    for(const f of this.feet){
       if(f.kind==='wine')wine=max(wine,f.load)
       if(f.kind==='oil')oil=max(oil,f.load)
    }
    this.wine=wine;this.oil=oil
 }
}
