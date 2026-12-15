import * as T from 'three'
import {grid} from '../house/grid.js'
import {lathe} from '../house/turning.js'
import {ease} from '../../run.js'
import {drawingLimit} from './rosette.js'
const {sin,cos,hypot,PI,sqrt}=Math
const tau=PI*2
const palette=[[0x31721c,0x99bf31],[0xffefd1,0xfff3df],[0x261118,0x713e1c],[0xffc912,0xfff459]]
const chip=new T.IcosahedronGeometry(1,0)
const bead=new T.SphereGeometry(1,14,8),leaf=new T.CylinderGeometry(1,1,1,7)
const item=new T.Object3D(),color=new T.Color()
const fraction=x=>x-Math.floor(x)
const dye=(s,i=0)=>palette[s][+(cos(i*486.647)>0)]
function piece(batch,n,x,y,z,w,h,d,ax,ay,az,hex){
 item.position.set(x,y,z)
 item.scale.set(w,h,d)
 item.rotation.set(ax,ay,az,'YXZ')
 item.updateMatrix()
 batch.setMatrixAt(n,item.matrix)
 batch.setColorAt(n,color.setHex(hex))
}
function fill(batch,n){
 batch.count=n;batch.visible=n>0
 batch.instanceMatrix.needsUpdate=true
 if(batch.instanceColor)batch.instanceColor.needsUpdate=true
}
function instance(g,m,parent,n){
 const b=new T.InstancedMesh(g,m,n)
 b.frustumCulled=false;b.receiveShadow=true;b.visible=false
 parent.add(b)
 return b
}
// A low rounded ridge, with end droplets. The strand is broken between
// strokes. Curved joins use central tangents to keep reflections smooth.
function ribbon(parent,m){
 const sides=10,vertices=drawingLimit*sides
 const geom=new T.BufferGeometry()
 const positions=new T.BufferAttribute(new Float32Array(vertices*3),3)
 const normals=new T.BufferAttribute(new Float32Array(vertices*3),3)
 const tris=new T.BufferAttribute(new Uint16Array(vertices*6),1)
 geom.setAttribute('position',positions)
 geom.setAttribute('normal',normals)
 geom.setIndex(tris)
 const mat=m.light(new T.MeshStandardMaterial({roughness:.291,color:0xffefdc,side:T.DoubleSide}),'actor')
 const stripe=new T.Mesh(geom,mat)
 stripe.name='Filet de crème';stripe.frustumCulled=false;stripe.receiveShadow=true
 stripe.visible=false;parent.add(stripe)
 const caps=instance(bead,m.china,parent,drawingLimit)
 return dots=>{
    let count=0,n=0
    for(let i=0;i<dots.length;i++){
       const p=dots[i]
       const a=dots[i-1]?.line===p.line?dots[i-1]:p
       const b=dots[i+1]?.line===p.line?dots[i+1]:p
       const r=.00319+.00028*sin(i*.221)+.000161*cos(i*.495)
       const h=.00104+.00024*sin(i*.17)
       if(a===p||b===p){
          const size=a===p&&b===p?1.319:1.071
          piece(caps,n++,p.x,.0007+(p.y||0),p.z,r*size,h*size,r*size,0,0,0,0xffefdc)
       }
       const len=hypot(b.z-a.z,b.x-a.x)
       const nx=len?(b.z-a.z)/len:1,nz=len?(a.x-b.x)/len:0
       for(let j=0;j<sides;j++){
          const angle=(.5-j/(sides-1))*PI*1.121
          const x=nx*sin(angle),y=cos(angle),z=nz*sin(angle)
          const k=i*sides+j
          positions.setXYZ(k,p.x+r*x,.00065+y*h+(p.y||0),p.z+r*z)
          const height=y*r/h,size=1/hypot(x,height,z)
          normals.setXYZ(k,x*size,height*size,z*size)
          if(j&&a!==p){
             tris.array[count++]=k-sides-1;tris.array[count++]=k-sides;tris.array[count++]=k-1
             tris.array[count++]=k-sides;tris.array[count++]=k;tris.array[count++]=k-1
          }
       }
    }
    fill(caps,n)
    geom.setDrawRange(0,count)
    positions.needsUpdate=normals.needsUpdate=tris.needsUpdate=true
    stripe.visible=count>0
 }
}
function flakes(parent,m){
 const flakes=instance(leaf,m.silk,parent,drawingLimit*2)
 return (dots,s)=>{
    flakes.geometry=s===2?chip:leaf
    let n=0
    for(let i=0;i<dots.length;i++){
       const p=dots[i],a=i*2.39996
       const rad=.00253+.00184*cos(4.691*i)
       const w=s===2?.00129:s===3?.00085:.00115
       const h=s===2?.00291:s===3?.0076:.0057
       const r=1+.21*sin(7.82*i)
       for(const k of [1,-1]){
          piece(flakes,n++,p.x+rad*cos(a)*k,.00047+.00041*r+(p.y||0),p.z+rad*sin(a)*k,w*r,h*r,w*r,
            PI*.51+.223*sin(i),a+k*1.162,.06,dye(s,n))
       }
    }
    fill(flakes,n)
 }
}
// Make a local copy only for the dip. The spoon pushes aside the film
// just where it breaks the surface and lifts a small wave. Use the same
// profile as the broth, preserving the original marks on the order.
export function floatMarks(dots,spoon,out){
 const contact=1-ease(.011,.043,spoon.y)
 if(!contact||hypot(spoon.x,spoon.z)>.145)return dots
 const r=.09445
 let touched=false
 out.length=dots.length
 for(let i=0;i<dots.length;i++){
    const a=dots[i],v=out[i]??={}
    const x=a.x-spoon.x,z=a.z-spoon.z
    const distance=x*x+z*z
    const k=contact*(1-ease(.071,.531,distance/(r*r)))
    const motion=k*Math.exp(-distance*1631)
    v.x=a.x+x*.496*motion
    v.z=a.z+z*.496*motion+.00436*motion
    v.y=0;v.line=a.line
    if(k){
       const d=hypot(v.x-spoon.x,v.z-spoon.z)/r
       v.y=.001163*k*Math.exp(-9.631*d*d)*sin(11.17*d)
       touched=true
    }
 }
 return touched?out:dots
}
// Allocate buffers only for the bowls that receive a custom garnish. A
// finished plate stays completely static from service to the first sip.
export function decoration(parent,m){
 let previous=null,version=-1,cream,herbs
 const group=new T.Group()
 group.name='Dressage';group.visible=false;parent.add(group)
 let moving=false
 const marks=[]
 function paint(dots){
    if(previous.spice===1)cream(dots)
    else herbs(dots,previous.spice)
 }
 function set(art){
    group.visible=!!art
    if(!art){previous=null;return}
    if(previous===art&&version===art.version)return
    previous=art;version=art.version;moving=false
    if(art.spice===1){
       if(herbs)herbs([],0)
       cream??=ribbon(group,m)
    }else{
       if(cream)cream([])
       herbs??=flakes(group,m)
    }
    paint(art.dots)
 }
 set.wake=tip=>{
    if(!previous)return
    const path=floatMarks(previous.dots,tip,marks)
    if(path===marks||moving)paint(path)
    moving=path===marks
 }
 return set
}

// The scoop tapers to a pouring point. Its long axis is also the grip
// axis in the hand solver, so the tool follows both wrists in 3D.
const radius=v=>.0221*Math.pow(Math.max(0,sin(PI*v)),.829)*(.391+1.089*v)
const curve=v=>-.00334*sin(PI*v)-.00464*v
function spoon(k){
 const {m,put,ring}=k
 const shell=grid(44,58,(u,v)=>{
    const theta=tau*u,t=PI*v,s=sin(t)
    const x=radius(v)*cos(theta),k=sin(theta)
    const dip=.0131*s*Math.pow(Math.abs(k),1.43)
    return [x,.084*v,curve(v)-dip+.0012*k]
 })
 put(shell,0xd3dfe3,0,0,0,1,1,1,m.inox)
 for(const side of [-1,1]){
    const rim=Array.from({length:28},(_,j)=>[side*radius(j/27),.084*j/27,curve(j/27)])
    k.curve(rim,.00106,0xeddbba,0,0,0,m.inox,1,null,65)
 }
 put(lathe([[0,.073],[.0035,.078],[.0042,.085],[.0035,.089]]),0xceae8b,0,0,-.004,1,1,1,m.gold)
 const handle=lathe([[.0011,.08],[.004,.081],[.0058,.088],[.004,.102],
    [.0058,.126],[.0092,.147],[.0099,.233],[.0118,.247],[.0094,.25],[0,.252]])
 put(handle,0xe3c6ab,0,0,0,1,1,1,m.inox)
 for(const y of [.114,.118,.132,.232,.237])ring(0xffb352,0,y,0,y<.125?.0052:y<.2?.0079:.0102,y<.125?.0052:y<.2?.0079:.0102,m.gold)
}
export function saucier(parent,m,build){
 const tool=build(parent,m,'Cuillère à décor',spoon)
 const bits=instance(leaf,m.silk,tool,48)
 const sauce=build(tool,m,'Crème fraîche',k=>{
    const milk=grid(30,51,(u,t)=>{
       const v=.928*t+.011
       const offset=2*u-1,r=radius(v)
       return [offset*(r*.839+.00027),.084*v,curve(v)+(.00063-.00217*t)*Math.sin(PI*t)-.00275*offset*offset*sin(PI*t)]
    })
    k.put(milk,0xfff3df,0,0,0,1,1,1,k.m.china)
    k.oval(0xffefd9,0,.001,-.00032,.00172,.003,.00169,k.m.china)
 })
 const stream=build(parent,m,'Trait de crème',k=>{
    const milk=lathe([[0,0],[.0032,.001],[.00166,.059],[.00121,.462],[.00151,.938],[.0023,1],[0,1]],13)
    k.put(milk,0xffefdf,0,0,0,1,1,1,k.m.china)
 })
 const drops=instance(leaf,m.china,parent,15)
 let last=-1
 return a=>{
    tool.visible=!!a?.visible&&a.kind==='sauce'
    drops.visible=stream.visible=false
    if(!tool.visible)return
    const p=a.pos,s=a.spice
    tool.position.copy(p);tool.quaternion.copy(a.q)
    const cream=s===1
    if(s!==last){
       last=s
       sauce.visible=cream
       bits.geometry=drops.geometry=s===2?chip:leaf
       for(let i=0;i<48;i++){
          const t=i*2.39996,r=sqrt((i+.5)/48)
          const w=s===2?.0021:.00126
          const v=.538+r*.379*sin(t)
          piece(bits,i,r*radius(v)*.864*cos(t),.084*v,curve(v)-.0026*r+.001,w,s===2?.003:.0069,w,
             .1*sin(i),.134,t,dye(s,i))
       }
       fill(bits,cream?0:48)
    }
    if(a.draw<=.017)return
    if(cream){
       stream.visible=true
       stream.position.set(p.x,a.down,p.z)
       const r=Math.pow(a.draw,.37)
       stream.scale.set(r,p.y-a.down,r)
    }else{
       let n=0
       for(let i=0;i<15;i++){
          const u=fraction(a.time*7.41+i*.176)
          if(u>a.draw)continue
          const w=s===2?.00147:.00116
          piece(drops,n++,p.x+.0041*u*cos(i*45.22),p.y-u*u*a.rise,p.z+.0041*u*sin(i*45.22),
             w,s===2?.0027:.00512,w,i*4.39,u*7.13,tau*u,dye(s,i))
       }
       fill(drops,n)
    }
 }
}
