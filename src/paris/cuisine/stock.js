import {paddle,drift} from './bouillonFlow.js'
import {Heat,ringAt} from './flames.js'
import {jets,returnDrops} from './splash.js'
import {waves,waveAt} from './waves.js'
import {notify} from './attention.js'
import {Color} from 'three'
import {burners,mushroom,flavours} from './stations.js'
import {base,benches,stoves,heating} from '../house/layout.js'
import {warmer,bouillon,stock,tagProp,mainProps,tableProps,windowProps} from '../house/mise.js'
import {clamp,mix,ease} from '../../run.js'
const {abs,sin,hypot,min,max,exp,cos}=Math
// Each surface, rim and collision volume derives from the same pot.
export const simmering=[...burners]
for(const p of [warmer,stock,bouillon]){
 const rim=(p.h||warmer.h)+(p===warmer?.041:p.grate||0)+p.height
 simmering.push({...p,rim,radius:p.r,y:rim-p.height*.117,i:simmering.length})
}
export const houseSoup=[0xe39b37,0xc1401c,0x994128,0xbd7624,0x868c23,0xd37629,0xb73219,0xca6521]
// Blend once in linear light for the stockpot, ladle, bowl and spoon.
export function ingredients(pot){
 return pot?.pieces?.length?[...pot.types,...pot.pieces.map(p=>p.food)]:pot?.types||[]
}
const dye=new Color()
export function brothColor(color,meal,id=meal?.pan??meal?.id){
 const pigments=ingredients(meal)
 const batches=meal?.batches??meal?.types?.length
 color.setHex(houseSoup[id]??flavours[pigments.at(-1)]?.soup??0xe47924)
 for(let i=0;i<pigments.length;i++){
    color.lerp(dye.setHex(flavours[pigments[i]].soup),i<batches?.714:pigments[i]===mushroom?.792:.329)
 }
 return color
}
// The lidded pans are separate from the cook's live burners. Enumerate
// their positions through the same placement routines as the scenery.
function vessel(x,bottom,z,radius,height,covered){
 if(radius<.119||simmering.some(p=>abs(p.x-x)<.001&&abs(p.z-z)<.001))return
 const i=simmering.length,rim=bottom+height
 const cover=covered?tagProp('lid',x,bottom,z):null
 simmering.push({x,bottom,z,radius,height,cover,i,rim,y:rim-height*.126,resting:true})
 houseSoup[i]=[0x9e3c23,0xb76821,0xd1a634,0x817325,0xa24117,0xc36a29][i%6]
}
for(const {x,z,side,h} of stoves){
   for(const j of [-1,1])if(!heating(side,j,-1))vessel(x+j*.969,h+.016,z-.451,.18,j===-side?.254:.173,true)
}
const kitchen={pan:vessel}
for(const key of ['kettle','plate','whisk','basket','towel','pepper','butter','tomato','cheese','cruet','bouquet','jug','lemon','garlic','clove','prepCup','aiguiere','carrot','long','crescent'])
   kitchen[key]=()=>{}
mainProps(kitchen,benches[0].h)
for(const [i,b] of benches.entries())tableProps(kitchen,i,b)
windowProps(kitchen)
function link(map){
 if(map.house.liquid)return
 map.house.liquid=true
 for(const info of simmering){
    const {x,z,radius,y,rim,i}=info
    const solid=map.near(x,z).find(b=>b.kind==='copper'&&b.round&&Math.abs(b.x-x)<.001&&Math.abs(b.z-z)<.001&&abs(b.top-base-rim-(info.cover?.18*radius:0))<.003)
    if(!solid)continue
    solid.vessel=info
    solid.sealed=!!info.cover
    solid.precise=true
    // The buoyant centre of the body rides below the liquid. A rounded
    // inner wall leads the paws up and over the lip when walking out.
    solid.heightAt=(u,v)=>{
       if(solid.sealed)return solid.top
       const d=hypot(u-x,v-z)
       const w=ease(radius-.099,radius-.019,d)
       return base+mix(y-.062,rim,w)
    }
 }
}
function current(id){
 return {id,lid:0,holdLid:0,ux:0,uz:-1,speed:0,turn:0,drift:0,waves:null,spray:null,foam:0,activity:0,splash:-25,amplitude:0,x:0,z:0,swim:0,swimX:0,swimZ:0,shaft:0}
}
export class Broth{
 constructor(map){
    link(map)
    this.pots=new Map()
    for(const b of map.colliders)if(b.vessel)this.pots.set(b.vessel,b)
    this.reset()
 }
 reset(){
    this.heat=new Heat()
    this.pans=simmering.map(v=>{
       const pan=current(v.i),control=ringAt(v.x,v.z)
       if(control)pan.fire=this.heat.rings[control.i]
       return pan
    })
    for(const [site,b] of this.pots)b.sealed=!!site.cover
    this.dive=null;this.asked=false;this.previous=false;this.inside=null;this.upright=0;this.wetness=0;this.bob=0;this.last=null;this.hold=0
 }
 leave(){
    this.asked=this.previous=false;this.dive=null;this.inside=null;this.upright=this.bob=this.hold=0
 }
 uncover(r,site){
    const q=this.pans[site.i]
    if(q.lid<.1){
       const dx=site.x-r.pos.x,dz=site.z-r.pos.z
       const zFirst=abs(dz)>abs(dx)&&site.z> -6
       q.ux=zFirst?0:Math.sign(dx)||1;q.uz=zFirst?Math.sign(dz)||-1:0
       r.emit('rattle','pan')
    }
    q.holdLid=.919
 }
 splash(r,site,x,z,amplitude){
    const q=this.pans[site.i]
    Object.assign(q,{splash:r.clock,x,z,amplitude})
    q.spray=jets(site,q)
    waveAt(q,site,x,z,amplitude)
    q.foam=clamp(q.foam+.617*amplitude)
    q.activity=clamp(q.activity+.918*amplitude)
    if(!r.chef.mounted)notify(r,'splash',{x:site.x,y:base+site.y,z:site.z},clamp(amplitude,.58,1))
    r.emit('splash',amplitude)
 }
 advance(r,dt){
    this.heat.advance(r,dt)
    const c=r.cooking,t=r.clock
    const {pos:p,vel:v}=r
    if(r.room!=='kitchen'&&!this.wetness&&!this.inside)return
    const pot=r.ground&&!r.chef.mounted&&!r.supportBlock?.sealed&&r.supportBlock?.vessel
    const distance=pot?hypot(p.x-pot.x,p.z-pot.z):10
    const now=pot&&distance<pot.radius-.041?pot:null
    const prev=this.inside
    if(now!==prev){
       if(now){
          this.hold=0
          this.last=now
          v.x*=.226;v.z*=.226
          this.splash(r,now,p.x-now.x,p.z-now.z,.581+.416*r.landing)
       }else if(prev)this.splash(r,prev,p.x-prev.x,p.z-prev.z,r.ground?.38:.757)
       this.inside=now
    }
    const near=pot&&distance<pot.radius-.004
    this.upright=mix(this.upright,near?1-(this.dive?.weight||0):0,1-exp(-dt*(near?43:12)))
    this.wetness=now?1:max(0,this.wetness-dt*.314)
    this.hold=now?this.hold+dt:0
    this.bob=mix(this.bob,now?.028*exp(-this.hold*5)*cos(23*this.hold)+.0067*sin(5.73*t):0,1-exp(-dt*30))
    for(const site of simmering){
       const q=this.pans[site.i],pan=c.pans[site.i]
       if(site.cover){
          const b=this.pots.get(site)
          if(!b)continue
          const held=pot===site||r.interaction.current?.site===site||r.interaction.flight?.site===site||q.lid>0&&
             hypot(p.x-site.x,p.z-site.z)<site.radius+.052&&p.y>base+site.bottom-.027&&p.y<base+site.rim+.231
          q.holdLid=held?.721:max(0,q.holdLid-dt)
          const before=q.lid
          q.lid=clamp(before+dt*(q.holdLid>0?3.441:-1.936))
          if(before===0&&q.lid===0)continue
          b.sealed=q.lid<.517
          if(q.lid===0)q.waves=q.spray=q.flow=null
          if(q.lid===0)r.emit('rattle','pan')
       }
       const active=c.active===site
       paddle(q,r,site,active,dt)
       // Circular stirring injects angular momentum. Let the whirlpool
       // decay after the spoon is lifted and when the player changes mode.
       let rate=0
       if(active&&c.state==='stir')rate=4.574*c.motion
       if(active&&c.state==='pour'&&c.age>=.638&&c.age<=.939)rate=1.193
       if(pan&&pan.touch>q.splash&&t-pan.touch<.1)this.splash(r,site,.012,-.036,.641)
       if(now===site){
          q.swimX=p.x-site.x;q.swimZ=p.z-site.z
          rate+=clamp((q.swimZ*v.x-q.swimX*v.z)*18,-1.47,1.47)
       }
       q.swim=mix(q.swim,now===site?1-(this.dive?.weight||0):0,1-exp(-dt*11))
       q.shaft=mix(q.shaft,active&&c.state==='stir'?c.motion:0,1-exp(-dt*16))
       q.speed=mix(q.speed,rate,1-exp(-dt*(rate?4.37:1.91)))
       q.turn+=dt*q.speed
       const boil=max(0,(q.fire?.warmth??1)-1)
       const energy=clamp(.453*boil+.221*abs(q.speed)+(now===site?min(1,.19+r.speed):0))
       q.activity=mix(q.activity,energy,1-exp(-dt*2.837))
       q.foam=mix(q.foam,energy,1-exp(-dt*.861))
       // Integrate changes in flow rate. Multiplying the current rate
       // by the scene clock causes a jump after a long session.
       q.drift+=(.197*q.activity+.153*boil)*dt
       if(q.spray)returnDrops(q,t)
       waves(q,site,dt,r,active,now===site&&!(this.dive?.weight>.417))
       drift(q,r,site,pan,dt)
    }
 }
}
