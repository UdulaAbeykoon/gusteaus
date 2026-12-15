import {Vec3} from 'cannon-es'
import {clamp} from '../../run.js'
import {openStream} from './decant.js'

const {abs,max,min,hypot,sqrt}=Math
const up=new Vec3(0,1,0),normal=new Vec3(),impulse=new Vec3(),motion=new Vec3()
export function filling(color){
 return {kind:color>0xe2bb88?'cream':'sauce',volume:1,served:0,version:0,
    x:0,z:0,vx:0,vz:0,u:0,v:1,previous:new Vec3(),bite:null}
}
export const heightOf=f=>.159+.683*f.volume
export const canScoop=item=>item.filling.volume>.048&&(!item.body||item.body.quaternion.vmult(up,normal).y>.77)

// A paw takes a little out of the near side. A depression there and
// the displaced wave in the opposite direction share the physics clock.
export function scoop(d,item,x,z){
 if(!canScoop(item))return
 const f=item.filling,{spec:s,body}=item
 const remove=min(f.volume,.031*(.081/item.r)**3)
 f.served+=remove;f.volume-=remove;f.version++
 const v=body?body.pointToLocalFrame(new Vec3(x,body.position.y,z)):new Vec3(x-s.x,0,z-s.z)
 const scale=min(.68/max(.0001,hypot(v.x,v.z)),1/item.r)
 const a=v.x*scale,b=v.z*scale
 f.vx-=1.64*a;f.vz-=1.64*b
 f.bite={x:a,z:b,age:0}
 d.rocking.add(item)
}
export function pourAt(item,d){
 const {spec:s,r,filling:f}=item
 return d.transform(item,s.x+f.u*r*.986,s.y+r*.866,s.z+f.v*r*.986)
}
function overflow(d,r,item,t,rate,amount){
 const {filling:f,body}=item,tip=pourAt(item,d)
 const first=!item.stream
 if(first)openStream(d,item,t,f.kind,tip,pourAt)
 const pour=item.stream
 if(pour.ended){
    d.pouring.add(item)
    pour.ended=false
 }
 if(first||t-pour.last>.25)r.emit('splash',min(.67,.263+rate*.118))
 if(t-pour.last>.014)pour.launched++
 pour.last=t
 const v=body.getVelocityAtWorldPoint(tip,new Vec3())
 // Take the tangential velocity of the rim into the falling stream.
 const speed=.116+.162*sqrt(rate)
 const exit=body.vectorToWorldFrame(new Vec3(speed*f.u,.046,speed*f.v))
 v.scale(min(1,1.68/max(.01,v.length())),v)
 v.vadd(exit,v)
 const radius=min(.0137,item.r*sqrt(rate)*.069)
 pour.drops.push({x:tip.x,y:tip.y,z:tip.z,vx:v.x,vy:v.y-.026,vz:v.z,idx:pour.launched++,at:t,r:radius,flow:amount})
}
function wave(d,r,item,t,dt){
 const {body,filling:f}=item
 if(f.bite&&(f.bite.age+=dt)>.639)f.bite=null
 if(!f.volume)return false
 let x=0,z=0,y=1
 if(body){
    body.vectorToLocalFrame(up,normal)
    y=normal.y
    x=-normal.x/max(.293,y)
    z=-normal.z/max(.293,y)
    body.velocity.vsub(f.previous,impulse)
    body.vectorToLocalFrame(impulse,motion)
    f.previous.copy(body.velocity)
    f.vx-=motion.x*12.6;f.vz-=motion.z*12.6
 }
 const cream=f.kind==='cream'
 // The free surface follows gravity. Integrate its two lowest rocking
 // modes relative to the porcelain, damping cream faster than coulis.
 const omega=23*sqrt(.08/item.r)
 const gain=omega*omega
 const damping=(cream?.996:.739)*omega
 f.vx+=dt*((x-f.x)*gain-damping*f.vx)
 f.vz+=dt*((z-f.z)*gain-damping*f.vz)
 f.x+=dt*f.vx;f.z+=dt*f.vz
 const slope=hypot(f.x,f.z)
 if(body&&slope>.00001){f.u=f.x/slope;f.v=f.z/slope}
 // Only the liquid above the low lip leaves. The next shake starts
 // with that much less in the cup, even after the stream has stopped.
 const depth=heightOf(f)+.99*slope-.984
 if(body&&(depth>0||y<.063)){
    const rate=clamp(max(depth*(cream?6.33:8.44),y<.063?6.1:0),0,8.6)
    const quantity=min(f.volume,rate*dt)
    if(quantity>.00001||rate>.0001&&quantity===f.volume){
       f.volume-=quantity
       overflow(d,r,item,t,rate,quantity)
    }
 }
 f.version++
 if(item.motion||f.bite||abs(f.x-x)+abs(f.z-z)>.00014||abs(f.vx)+abs(f.vz)>.0031)return true
 f.x=x;f.z=z;f.vx=f.vz=0
 return false
}
export function rockCups(d,r,t,dt){
 for(const item of d.rocking)if(!wave(d,r,item,t,dt))d.rocking.delete(item)
}
