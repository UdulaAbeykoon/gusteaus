import {DynamicDrawUsage,Matrix4,Vector3} from 'three'
import {ease,clamp,mix} from '../run.js'

// The live skin and the contact tests use the same surface. Bind once in
// palm space, with a short blend across each web and at the flexion crease.
// Update in place so the plate, cable and ground solvers see the new pads
// without a synchronous trip back from the GPU.
export function flexors(palm,fore){
 const skin=palm.children.find(o=>o.name.startsWith('Pad'))
 const fingers=palm.children.filter(o=>o.userData.span).map((o,i)=>{
   const end=o.children[0]
   o.rotation.reorder('YXZ')
   o.updateMatrix();end.updateMatrix()
   const bind=o.matrix.clone().invert(),distal=o.matrix.clone().multiply(end.matrix).invert()
   return {o,end,bind,distal,angle:o.rotation.y,span:o.userData.span,base:new Matrix4(),tip:new Matrix4()}
 })
 const {geometry}=skin
 geometry.computeBoundingSphere()
 geometry.boundingSphere.radius*=1.54
 const {position,normal}=geometry.attributes
 position.setUsage(DynamicDrawUsage);normal.setUsage(DynamicDrawUsage)
 const rest=position.array.slice(),original=normal.array.slice()
 const pt=new Vector3(),max=position.count
 const n=fingers.length
 const alpha=new Float32Array(max)
 const index=new Uint32Array(max+1),ids=[],factors=[]
 const weights=new Float32Array(n),along=new Float32Array(n)
 const joints=fingers.flatMap(f=>[f.base.elements,f.tip.elements])
 for(let i=0;i<max;i++){
    index[i]=ids.length
    let sum=0,affinity=0
    for(let j=0;j<n;j++){
       const {bind,span}=fingers[j]
       pt.fromBufferAttribute(position,i).applyMatrix4(bind)
       const u=-pt.z/span
       along[j]=u
       const d=pt.x*pt.x+Math.max(0,-pt.z-span)**2
       const near=ease(-.147,.337,u)
       // Sharply separate neighbouring finger weights after the split.
       const weight=near*Math.exp(-d*mix(9430,28190,ease(.004,.386,u)))
       weights[j]=weight
       sum+=weight
       affinity=Math.max(affinity,near*ease(.041,.017,Math.abs(pt.x)))
    }
    if(affinity<.001||sum<.000001){alpha[i]=1;continue}
    let amount=0
    for(let j=0;j<n;j++){
       const weight=affinity*weights[j]/sum
       const hinge=ease(.316,.697,along[j])
       const a=weight*(1-hinge),b=weight*hinge
       if(a>.0007){ids.push(2*j);factors.push(a);amount+=a}
       if(b>.0007){ids.push(2*j+1);factors.push(b);amount+=b}
    }
    alpha[i]=1-amount
 }
 index[max]=ids.length
 const matrixIndex=new Uint8Array(ids),influence=new Float32Array(factors)
 const P=position.array,N=normal.array
 const support=fore?.03119:.03346
 const flattened=new Float32Array(max)
 for(let i=0;i<max;i++){
    // Preserve a soft transition between the loaded pad and the palm.
    flattened[i]=ease(-.014,-support,rest[i*3+1])
 }
 let prevSpread,prevCurl,prevFold,prevAsym,prevLoad
 return (spread,curl,fold,asym,load,touch,hook)=>{
    if(!hook&&!touch&&spread===prevSpread&&curl===prevCurl&&fold===prevFold&&asym===prevAsym&&load===prevLoad)return
    prevSpread=touch||hook?undefined:spread;prevCurl=curl;prevFold=fold;prevAsym=asym;prevLoad=load
    for(let i=0;i<n;i++){
       const {o,end,angle,base,tip,bind,distal}=fingers[i]
       const inner=1-Math.abs(i-(n-1)*.5)*.173
       o.rotation.y=angle*spread
       o.rotation.x=curl*(.636+.41*inner)-asym*(i-.5*n+.5)+(touch?.[i]||0)
       end.rotation.x=fold*(.298+.782*inner)+asym*(i-.5*n+.5)*.371
       if(hook){
          o.rotation.x=mix(o.rotation.x,hook.base[i],hook.pressure)
          end.rotation.x=mix(end.rotation.x,hook.tip[i],hook.pressure)
       }
       o.updateMatrix();end.updateMatrix()
       base.multiplyMatrices(o.matrix,bind)
       tip.multiplyMatrices(o.matrix,end.matrix).multiply(distal)
    }
    for(let i=0,j=0;i<max;i++,j+=3){
       const x=rest[j],y=rest[j+1],z=rest[j+2]
       const a=original[j],b=original[j+1],c=original[j+2]
       const initial=alpha[i]
       let u=x*initial,v=y*initial,w=z*initial,nx=a*initial,ny=b*initial,nz=c*initial
       for(let q=index[i];q<index[i+1];q++){
          const m=joints[matrixIndex[q]],k=influence[q]
          u+=k*(m[0]*x+m[4]*y+m[8]*z+m[12])
          v+=k*(m[1]*x+m[5]*y+m[9]*z+m[13])
          w+=k*(m[2]*x+m[6]*y+m[10]*z+m[14])
          nx+=k*(m[0]*a+m[4]*b+m[8]*c)
          ny+=k*(m[1]*a+m[5]*b+m[9]*c)
          nz+=k*(m[2]*a+m[6]*b+m[10]*c)
       }
       const pressure=load*flattened[i]
       if(pressure>.0001){
          u+=nx*.00194*pressure
          w+=nz*.00246*pressure
          const h=v+support
          const soft=clamp((h+.0029)/.0058)
          v=mix(v,h>.0029?v:-support+.0029*soft*soft,load)
          const pad=1-pressure*(1-soft)
          nx*=pad;nz*=pad;ny-=pressure*(1-soft)*.286
       }
       if(hook?.radius){
          // A narrow band of pad tissue flattens against the insulation.
          // Preserve the rest of the sculpt, including the nail beds.
          const y=v-hook.y,z=w-hook.z,d=Math.hypot(y,z)
          const t=hook.radius+.00043
          if(d<t+.0009&&d>.001){
             const q=clamp((d-t+.0009)/.0018)
             const amount=(t+.0009*q*q-d)*hook.pressure/d
             v+=y*amount;w+=z*amount
             const k=hook.pressure*(1-q)
             nx*=1-k;ny=mix(ny,-y/d,k);nz=mix(nz,-z/d,k)
          }
       }
       P[j]=u;P[j+1]=v;P[j+2]=w
       N[j]=nx;N[j+1]=ny;N[j+2]=nz
    }
    position.needsUpdate=normal.needsUpdate=true
 }
}


// Loaded contact on a curved rim. A palm balancing on a single tip
// can satisfy an ordinary vertical solve while the rest hangs in space.
// Find the lowest supporting plane at the centre of pressure, within
// ankle limits, then let the full-resolution pad set the final height.
export function palmContact(hand,fore){
 const skin=hand.children.find(o=>o.name.startsWith('Pad'))
 const a=skin.geometry.attributes.position
 const sample=new Vector3(),step=13
 const rest=a.array.slice()
 const digits=hand.children.filter(o=>o.userData.span)
 const tips=digits.map(o=>new Vector3(0,0,-.849*o.userData.span).applyQuaternion(o.quaternion).add(o.position))
 const zone=new Int8Array(a.count).fill(-1)
 const level=new Float64Array(digits.length),touch=new Float32Array(digits.length)
 for(let i=0;i<a.count;i+=step){
    sample.fromBufferAttribute(a,i)
    let min=.016
    for(let j=0;j<tips.length;j++){
       const t=tips[j],d=Math.hypot(sample.x-t.x,sample.z-t.z)
       if(d<min){zone[i]=j;min=d}
    }
 }
 const field=new Float32Array(3*(1+Math.ceil(a.count/step)))
 const centre=fore?.068:.057,limit=fore?.614:.398
 let tilt=0,roll=0,valid=false
 return (p,weight)=>{
    if(weight<.00001){valid=false;return}
    hand.updateWorldMatrix(false,false)
    let n=0
    for(let i=0;i<a.count;i+=step){
       sample.fromArray(rest,i*3)
       if(sample.y>-.007)continue
       const arm=(-sample.z-centre)*p.size,lat=sample.x*p.size
       sample.applyMatrix4(hand.matrixWorld)
       const y=p.dishAt(sample.x,sample.z)-sample.y
       field[n++]=arm;field[n++]=lat;field[n++]=y
    }
    let best=1,X=0,Y=0
    const consider=(x,y)=>{
       const length=x*x+y*y
       if(length>limit*limit)return
       const strain=(fore?.00142:.00059)*length
       let level=-1
       for(let i=0;i<n;i+=3){
          const rise=field[i+2]-field[i]*x-field[i+1]*y
          if(rise+strain>=best)return
          if(rise>level)level=rise
       }
       if(level+strain<best){best=level+strain;X=x;Y=y}
    }
    consider(0,0)
    for(let i=0;i<7;i++){
       const x=X,y=Y,h=.202/(1<<i)
       for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++)if(k||j)consider(x+k*h,y+j*h)
    }
    const f=!valid||p.hard?1:1-Math.exp(-p.dt*51.96)
    tilt=mix(tilt,Math.atan(X),f);roll=mix(roll,Math.atan(Y),f)
    hand.rotateX(tilt*weight);hand.rotateZ(roll*weight)
    // Flex the distal pads downhill individually, preserving support
    // on the heel. A finger may rest across the lip of a different slice.
    hand.updateWorldMatrix(false,false)
    let lowest=1
    level.fill(1)
    for(let i=0;i<a.count;i+=step){
       sample.fromArray(rest,i*3)
       if(sample.y>-.011)continue
       sample.applyMatrix4(hand.matrixWorld)
       const gap=sample.y-p.dishAt(sample.x,sample.z)
       if(gap<lowest)lowest=gap
       if(zone[i]>=0&&gap<level[zone[i]])level[zone[i]]=gap
    }
    for(let j=0;j<touch.length;j++){
       const lever=p.size*.856*digits[j].userData.span
       const turn=level[j]===1?0:clamp((lowest-level[j])*.866/lever,-.238,0)
       touch[j]=mix(touch[j],turn*weight,f)
    }
    valid=true
    return touch
 }
}

