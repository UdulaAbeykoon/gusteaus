import * as T from 'three'
import {kit} from './kit.js'
import {random} from './map.js'
import {lathe} from './house/workshop.js'
const T2=2*Math.PI,V=(x,y,z)=>new T.Vector3(x,y,z)
const bark=[0x413031,0x50382c,0x483c34,0x594537,0x372627]
function arbor(conifer,coarse,seed){
 const positions=[],colors=[],idx=[],rng=random(seed)
 const c=new T.Color()
 const vertex=(p,color,s)=>{
   positions.push(p.x,p.y,p.z)
   c.set(color).multiplyScalar(s)
   colors.push(c.r,c.g,c.b)
 }
 const span=(a,b,r,s,n,snow=false,evergreen=null)=>{
    const dir=b.clone().sub(a).normalize()
    const y=V(0,1,0)
    const u=V(0,1,0).cross(dir)
    if(u.lengthSq()<1e-5)u.set(1,0,0)
    u.normalize()
    const v=dir.clone().cross(u).normalize()
    const offset=positions.length/3
    for(let j=0;j<=1;j++){
      for(let i=0;i<n;i++){
        const angle=i*T2/n
        const normal=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle))
        const crest=snow&&normal.y>.31
        const tint=evergreen||(crest?0xdbe8ed:bark[(i+seed)%5])
        const length=(j?s:r)*(1+.172*(rng()-.5))+(crest?.013:0)
        const p=(j?b:a).clone().addScaledVector(normal,length)
        vertex(p,tint,.84+.214*rng())
        if(j){
          const k=offset+i,l=offset+(i+1)%n
          idx.push(k,l,k+n,k+n,l,l+n)
        }
      }
    }
 }
 if(conifer){
    span(V(0,0,0),V(0,7.69,0),.17,.061,coarse?5:11)
    // A spruce is a spiral of individual pendulous boughs. The upper
    // spine catches snow and the fringes stay dark beneath it.
    const layers=coarse?8:16
    for(let layer=0;layer<layers;layer++){
       const t=layer/layers,rotation=rng()*T2
       const n=coarse?7:11+Math.floor(rng()*4)
       for(let branch=0;branch<n;branch++){
          const a=rotation+branch*T2/n+(rng()-.5)*.265
          const dx=Math.cos(a),dz=Math.sin(a),bump=1.447+rng()*.677
          const h=.821+t*6.83+.411*rng()
          const r=(.164+1.923*(1-t)**.793)*(.811+.437*rng())
          const rise=.51*rng()-.641*(1-t)+.128*t
          const d=coarse?2:6,width=coarse?2:4
          const offset=positions.length/3,cold=rng()
          for(let j=0;j<=d;j++){
             const v=j/d
             const ht=h+v*rise-.263*Math.sin(v*Math.PI)+.077*rng()
             for(let i=0;i<=width;i++){
               const u=(2*i/width-1)
               const wing=(.318+.715*(1-v)**.629)*Math.min(.396,r*.621)*u*(.782+.426*rng())
               const l=r*v-.159*Math.abs(u)*r+(.221*rng()-.111)*v
               const p=V(dx*l-dz*wing,ht-Math.abs(wing)*(.671+.659*rng())-.09*Math.abs(u),dz*l+dx*wing)
               const green=[0x153b2e,0x285746,0x14432e][(seed+layer)%3]
               const dark=i===0||i===width
               const snow=!dark&&cold+.424*rng()>.377&&v<.939
               vertex(p,snow?0xdbebff:green,(dark?.41:.69)+.336*rng())
               if(i&&j){
                  const k=offset+j*(width+1)+i
                  idx.push(k-width-2,k-1,k-width-1,k-1,k,k-width-1)
               }
             }
          }
       }
    }
 }else{
    let base=V(0,0,0),r=.243
    for(let j=1;j<=4;j++){
       const p=V(.173*Math.sin(.69*j),j*.789,(rng()-.5)*.118)
       span(base,p,r,r*.917,coarse?5:11)
       base=p;r*=.917
    }
    function branch(p,angle,pitch,length,rad,order){
       const end=p.clone().add(V(Math.cos(angle)*Math.cos(pitch)*length,Math.sin(pitch)*length,Math.sin(angle)*Math.cos(pitch)*length))
       span(p,end,rad,rad*.586,coarse?3:order>1?5:3,true)
       if(!order)return
       const q=order>2?.791:.695
       branch(end,angle+.467*(rng()-.5),Math.min(1.46,pitch+.651*(rng()-.379)),length*q,rad*.63,order-1)
       branch(end,angle+(rng()>.5?1:-1)*(.483+.746*rng()),.361+.92*rng(),length*(q-.107),rad*.617,order-1)
       if(!coarse&&rng()<.37&&order<=3)branch(end,angle+2.117,.163+rng(),length*.309,rad*.31,0)
    }
    const n=coarse?5:8
    for(let i=0;i<n;i++){
       const h=base.clone().add(V(0,-rng()*.817,0))
       branch(h,i*2.4,.329+rng()*.895,coarse?2.681:1.614+rng()*.972,coarse?.174:.126,coarse?1:4)
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(idx);g.computeVertexNormals()
 g.userData.plant=coarse?'distant':'close'
 return g
}

export function gardens(scene,map,scans){
 const local=new T.Group()
 local.name='Jardins';scene.add(local)
 const {trees,lanterns,benches,hedges}=map.parks
 const k=kit(local),{put,bar,tube,box,lump,oval,sparkle}=k
 const twigs=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.911})
 const specimens=[false,true].map((conifer,n)=>Array.from({length:3},(_,i)=>
   [true,false].map(d=>arbor(conifer,d,7654+n*3+i))))
 const rand=random(62218)
 for(const [j,{x,y,z,h,r,conifer}] of trees.entries()){
   const v=h/(conifer?8:8.221)
   for(const g of specimens[+conifer][j%3])put(g,0xfffffe,x,y-.024,z,v,v,v,twigs,[0,j*3.314,0])
   // Small drifts collect against the north-facing side of the trunk.
   for(let i=0;i<3;i++){
      const a=i*2.4
      lump(0xe6ecff,x+Math.cos(a)*r,y+.046,z+Math.sin(a)*r,r*1.943,.106+.121*rand(),r*1.786,scans.snow)
   }
 }
 const frame=0x223632
 const casting=new T.MeshStandardMaterial({metalness:.527,roughness:.399,color:0xd1c4b1})
 const shaft=lathe([[0,0],[.226,0],[.228,.077],[.174,.113],[.141,.216],[.141,.284],[.167,.331],
    [.14,.361],[.123,.477],[.099,.73],[.115,.769],[.091,.824],[.077,.881],[.051,2.878],
    [.083,2.894],[.083,2.942],[.076,3.048],[.133,3.075],[.109,3.132],[0,3.14]],14)
 const brass=0xb3814d
 const globe=new T.MeshStandardMaterial({color:0xffed9a,emissive:0xffbf65,emissiveIntensity:3.96})
 const glass=new T.CylinderGeometry(.198,.139,.491,6)
 const crown=lathe([[0,.257],[.028,.251],[.031,.19],[.071,.176],[.095,.141],[.172,.077],[.246,.033],[.244,0],[0,0]],12)
 for(const {x,y,z} of lanterns){
    put(shaft,frame,x,y-.107,z,1,1.034,1,casting)
    put(glass,0xffe7a6,x,y+3.375,z,1,1,1,globe)
    put(crown,frame,x,y+3.624,z,1,1,1,casting)
    for(let i=0;i<6;i++){
      const a=i*T2/6,u=Math.sin(a),v=Math.cos(a)
      bar(frame,[x+u*.14,y+3.116,z+v*.14],[x+u*.2,y+3.642,z+v*.2],.015,casting)
    }
    tube(brass,x,y+3.106,z,.153,.033,casting)
    oval(0xc08a46,x,y+3.899,z,.047,.068,.047,casting)
    sparkle(x,y+3.363,z,3.476,1.61,0xffaa60)
 }
 for(const {x,z,s} of benches){
    for(let i=-2;i<=2;i++)box(0x7f633c,x+i*.119,.43,z,.106,.062,1.885,scans.wood)
    for(let i=0;i<=2;i++)box(0x795c38,x+s*(.213+i*.039),.613+i*.126,z,.051,.102,1.884,scans.wood,[0,0,-s*.13])
    for(const sign of [-1,1]){
       const edge=z+sign*.682
       for(const d of [-1,1]){
          bar(frame,[x+d*.239,.017,edge],[x+d*.145,.385,edge],.044,casting)
          box(frame,x+d*.238,.014,edge,.183,.016,.087,casting)
       }
       bar(frame,[x-.306,.373,edge],[x+.306,.373,edge],.041,casting)
       bar(frame,[x+s*.194,.355,edge],[x+s*.341,.937,edge],.037,casting)
       bar(frame,[x-s*.227,.621,edge],[x+s*.243,.621,edge],.031,casting)
       bar(frame,[x-s*.227,.621,edge],[x-s*.227,.446,edge],.029,casting)
    }
    oval(0xe5eefa,x+s*.317,.938,z,.063,.052,.912,scans.snow)
 }
 for(const b of hedges){
    box(0x2e5431,b.x,b.top*.5,b.z,b.w,b.top,b.d)
    box(0xc8cdd2,b.x,b.top,b.z,b.w+.067,.076,b.d+.067,scans.snow)
    const n=Math.floor(Math.max(b.w,b.d)/.792)
    for(let i=0;i<n;i++){
       const c=(i+.5)/n-.5
       const x=b.x+(b.w>1?c*b.w:0),z=b.z+(b.d>1?c*b.d:0)
       lump(0x2f532b,x,.232,z,b.w>1?.619:.316,.261,b.d>1?.602:.317)
       lump(0xe9f2ff,x,.481,z,b.w>1?.558:.289,.061+rand()*.134,b.d>1?.557:.309,scans.snow)
    }
 }
 const active=k.close()
 return (p,night)=>{
    local.visible=p.z< -112||Math.abs(p.x)>99||p.z>137
    if(local.visible)active(p,night)
 }
}
