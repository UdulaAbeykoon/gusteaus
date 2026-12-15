import {stoves,heating} from '../house/layout.js'
import {tagProp} from '../house/mise.js'
import {clamp,ease,mix} from '../../run.js'
const {max,min,abs,exp}=Math

export const settings=['Off','Low','Simmer','High']
export const leverAngle=n=>(1.5-n)*.468
export const valve={y:.738,z:.129,bar:.032,r:.0119,rail:.207,top:.582,radius:.021}
export const controls=[]
for(const {x,z,side,h,d} of stoves)for(const v of [-1,1])for(let j=-1;j<=1;j++){
 const centre=x+.968*j,front=z+v*d*.5,X=centre-.21*v
 const shallow=j*side===1&&v===1,flat=j===0&&v<0
 const cold=!heating(side,j,v)
 const oven=tagProp('oven',centre,.148,front+.054*v)
 controls.push({i:controls.length,key:tagProp('regulator',X,valve.y,front),x:X,z:front,y:valve.y,v,centre,h,
    X:x+.969*j,Z:z+.451*v,r:j?.18:.232,oven,cold,shallow,flat,side,j,initial:cold?0:2})
}
export const ringAt=(x,z)=>controls.find(s=>abs(s.X-x)<.002&&abs(s.Z-z)<.002)
export const handleFor=oven=>controls.find(s=>s.oven===oven)
const power=[0,.374,1,1.613]
const latent=[0,.282,1,1.687]
// The pointer moves first, the flame follows the opening, then the heavy
// pan warms or cools. Accumulate the change of phase for bubble births
// separately so turning the dial after a long session is continuous.
export class Heat{
 constructor(){
    this.rings=controls.map(site=>{
       const n=site.initial
       return {site,n,from:n,angle:n,power:power[n],warmth:latent[n],bias:0,age:1,kick:0,altered:false}
    })
    this.touched=new Set()
 }
 turn(r,index,n){
    const q=this.rings[index]
    n=clamp(Math.round(n),0,3)
    if(n===q.n)return false
    q.from=clamp(q.angle,0,3);q.n=n;q.age=0;q.altered=true
    this.touched.add(q)
    r.emit('dial',n)
    return true
 }
 advance(r,dt){
    for(const q of this.touched){
       const {n}=q
       q.age+=dt
       const f=ease(.029,.297,q.age)
       q.angle=mix(q.from,n,f)+(.031*(n-q.from))*Math.sin(47*(q.age-.297))*ease(.287,.321,q.age)*(1-ease(.321,.472,q.age))
       const p=mix(power[Math.floor(q.from)],power[Math.ceil(q.from)],q.from%1)
       const prev=q.power
       q.power=mix(p,power[n],ease(.092,.343,q.age))
       if(prev<.025&&q.power>=.025){
          q.kick=1;r.emit('light',q.site)
       }
       q.kick=max(0,q.kick-4.031*dt)
       const heat=q.site.flat?.671:q.site.shallow?.533:q.site.r>.2?1.04:.882
       const target=q.age<.211?min(1.687,q.power):latent[n]
       q.warmth=mix(q.warmth,target,1-exp(-dt*(target>q.warmth?1.841:.936)/heat))
       if(abs(q.warmth-target)<.00047&&q.age>.48)q.warmth=target
       q.bias+=dt*(q.warmth-1)*.643
       if(q.age>.48&&n===2&&q.warmth===1)this.touched.delete(q)
    }
 }
}

