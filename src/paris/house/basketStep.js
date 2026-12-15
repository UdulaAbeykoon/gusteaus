import * as T from 'three'
import {base} from './layout.js'
import {coeurMesh} from './produce.js'
import {tipBasket} from '../cuisine/basket.js'
import {ease,clamp,mix} from '../../run.js'
const {max,min,floor,ceil,abs,cos,sin,hypot}=Math

// Sample the actual instanced fruit shoulders and weave once. One field
// stores the fixed layer. Each removable tomato adds a small patch.
// The rat still walks on a single collider. Its toes follow the relief.
function tread(list,x,z,span){
 const pitch=.00084,n=ceil(2*span/pitch)+3
 const x0=x-span-pitch,z0=z-span-pitch
 const tex=new Float32Array(n*n)
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 for(const part of list){
    if(!part.mesh||part.material.transparent)continue
    const g=part.mesh.geometry
    if(g!==coeurMesh&&!g.userData.willow)continue
    const v=g.attributes.position,ix=g.index.array
    const move=(q,i)=>{
       q.fromBufferAttribute(v,i).applyMatrix4(part.start)
       q.x=(q.x-x0)/pitch;q.z=(q.z-z0)/pitch
    }
    for(let k=0;k<ix.length;k+=3){
       move(a,ix[k]);move(b,ix[k+1]);move(c,ix[k+2])
       const lx=max(0,ceil(min(a.x,b.x,c.x))),rx=min(n-1,floor(max(a.x,b.x,c.x)))
       const lz=max(0,ceil(min(a.z,b.z,c.z))),rz=min(n-1,floor(max(a.z,b.z,c.z)))
       if(lx>rx||lz>rz)continue
       b.sub(a);c.sub(a)
       const det=b.x*c.z-b.z*c.x
       if(abs(det)<1e-7)continue
       for(let j=lz;j<=rz;j++)for(let i=lx;i<=rx;i++){
          const u=((i-a.x)*c.z-(j-a.z)*c.x)/det
          const v=((j-a.z)*b.x-(i-a.x)*b.z)/det
          if(u<0||v<0||u+v>1)continue
          const idx=j*n+i
          tex[idx]=max(tex[idx],a.y+b.y*u+c.y*v)
       }
    }
 }
 return (x,z)=>{
    const u=(x-x0)/pitch,v=(z-z0)/pitch
    if(u<0||u>=n-1||v<0||v>=n-1)return 0
    const i=floor(u),j=floor(v),k=j*n+i
    return mix(mix(tex[k],tex[k+1],u-i),mix(tex[k+n],tex[k+n+1],u-i),v-j)
 }
}
export function basketStep(r,pieces){
 const b=r.supportBlock
 if(!r.ground||r.walling||b?.kind!=='basket')return
 const key=b.prop.key,{x:X,z:Z}=b
 const R=b.prop.args[3]||.179,floor=b.y0
 const bowl=pieces.get(key),fruits=r.interaction.dynamics.baskets.get(key)
 const layer=bowl.pad??=tread(bowl.list,X,Z,R*1.041)
 const still=[]
 for(const item of fruits){
    if(!item.stowed)continue
    const record=pieces.get(item.spec.key)
    still.push(record.pad??=tread(record.list,record.x,record.z,record.args[3]*1.138))
 }
 const event=r.interaction.fixtures.events.get(key)
 const rock=event?.roll?tipBasket(event.roll,r.clock-event.at,R):null
 const rx=rock?.rx||0,rz=rock?.rz||0,lift=rock?.lift||0
 const ax=sin(rx),bx=cos(rx),az=sin(rz),bz=cos(rz)
 const atRest=(x,z)=>{
    let y=layer(x,z)
    for(let i=0;i<still.length;i++)y=max(y,still[i](x,z))
    return y+base-floor
 }
 function pad(x,z){
    if(!rx&&!rz)return max(floor,floor+atRest(x,z))
    // Invert the two rotations about the foot of the bowl. During
    // the kick the lip can move almost two centimetres horizontally.
    const u=x-X,v=z-Z
    let y=.691*R
    for(let i=0;i<2;i++){
       const px=(u+az*y)/bz,pz=(v-ax*(px*az+y*bz))/bx
       y=max(0,atRest(X+px,Z+pz))
    }
    return floor+lift+((y+az*u)/bz+ax*v)/bx
 }
 const p=r.pos
 const lipX=X-.624*R*az,lipZ=Z+.624*R*ax*bz
 const dist=hypot(p.x-lipX,p.z-lipZ)
 const sx=sin(r.facing),sz=-cos(r.facing)
 // The pelvis rides a smoothed envelope through the gaps between
 // tomatoes. Only the toes use the sharp local mesh below.
 const rim=R*.659+floor+lift+rz*(p.x-X)-rx*(p.z-Z)
 const broad=(x,z)=>max(pad(x,z),pad(x-.021,z),pad(x+.021,z),pad(x,z+.021),pad(x,z-.021))
 const front=broad(p.x+sx*.056,p.z+sz*.056),rear=broad(p.x-sx*.056,p.z-sz*.056)
 const back=max(rim,broad(p.x,p.z))
 const middle=mix(back,max(rim,.5*(front+rear)),.233)
 const edge=ease(.751*R,.888*R,dist)
 const height=mix(middle,rim,edge)
 const pitch=clamp((front-rear)/.19,-.212,.212)*(1-edge)
 return {basket:true,height,pitch,pad,rise:0,
   near(x,z){return hypot(x-lipX,z-lipZ)<R+.019},
   place(q,t){
      const len=hypot(q.x-lipX,q.z-lipZ),reach=R*.963
      if(len<.001)return
      const edge=ease(.804*R,.913*R,len)
      const s=(reach/len-1)*edge*(1-ease(.56,.89,t)*r.moving)
      q.x+=(q.x-lipX)*s;q.z+=(q.z-lipZ)*s
   },
   surface(x,z,below){
      const y=pad(x,z)
      return y>floor+.001?y:min(below,floor)
   }
 }
}
