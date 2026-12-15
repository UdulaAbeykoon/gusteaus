import {Vector3} from 'three'
import {manchon} from '../src/paris/house/grip.js'
import {casting} from './palm.mjs'
const {cast,publish,field,N,half,offset,cell,sculpt}=casting()
// The commis encloses a short oblong handle along the palm. The four
// fingers fan along the underside, with the thumb on the opposite cheek.
// Sculpt from the tool into wrist coordinates, reversing X for the mirrored
// right hand. The same basis drives the wrist at runtime.
function oblong(joints,nails){
 const {along:F,normal:G,across:A}=manchon
 function map(x,y,z,r){
    const w=new Vector3(x,y,z)
    return [-w.dot(A),58+w.dot(F),33+w.dot(G),r]
 }
 const dir=(x,y,z)=>{
   const w=new Vector3(x,y,z)
   return [-w.dot(A),w.dot(F),w.dot(G)]
 }
 sculpt([0,-21,0,22.5],[0,13,1,23.4],5,1.159,.983,.874)
 sculpt([0,8,1,22],map(-6,33,-14,25),11,1.293,.956,.823)
 sculpt(map(-8,31,-15,21),map(-3,28,10,21.4),9,1.358,.97,.874)
 sculpt(map(6,28,6,14),map(4,26,26,15),5)
 sculpt(map(-18,27,-16,14),map(-24,18,-11,11.5),5)
 for(let j=0;j<4;j++){
    const z=[32.3,12.1,-7.5,-25.8][j],r=[9.51,9.52,8.88,8.113][j]
    const u=z*.141,length=[1,1.044,.911,.78][j]
    const start=map(-3,30,z*.61-5,12.6)
    const m=map(-19+u,21.6+.044*z,z,1.137*r)
    const a=map(-21+.54*u,-1.7+(1-length)*9,z*1.02,.976*r)
    const b=map(-14.5+.18*u,-18.46+(1-length)*4,z*1.025,.951*r)
    const tip=map(-10+length*16,-19.66,z*1.021-.28,.89*r)
    sculpt(start,m,7);sculpt(m,a,3.117);sculpt(a,b,1.98);sculpt(b,tip,1.882)
    joints.push(m,a,b)
    nails.push([b,tip,dir(.28,-.976,.061)])
 }
 const a=map(19.1,21,2,12.4),b=map(21.6,4.53,18.3,11.6),tip=map(20.83,-.77,38.6,10.24)
 sculpt(map(8,32,-15,17),a,6.731)
 sculpt(a,b,5.466);sculpt(b,tip,3.148)
 joints.push(a,b)
 nails.push([b,tip,dir(1,.09,.073)])
 // Relieve the inside of the grip against the rounded wood and ferrule.
 const scale=1.119
 for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const index=(k*N+j)*N+i
   if(field[index]<-3)continue
   const u=-(i*cell-half+offset[0])*scale,v=(j*cell-half+offset[1]-58)*scale,w=(k*cell-half+offset[2]-33)*scale
   const x=A.x*u+F.x*v+G.x*w,y=A.y*u+F.y*v+G.y*w,z=A.z*u+F.z*v+G.z*w
   const p=Math.abs(x)-11.87,q=Math.abs(y-1+.051*(z+3))-13.12,t=Math.abs(z+3)-55.83
   const dist=Math.hypot(Math.max(p,0),Math.max(q,0),Math.max(t,0))+Math.min(0,Math.max(p,q,t))-1.219
   field[index]=Math.min(field[index],dist/scale)
 }
}
function hand(name,female,radius,rest=false){
 field.fill(-100)
 const cy=female?58:63,cz=female?33:41
 const s=female?.859:1,thumbs=[],joints=[],nails=[]
 const call=(a,b,k,u,v,w)=>sculpt(a,b,k,u,v,w)
 const shape=(p,a,b,c,k=4)=>call([...p,1],[...p,1],k,a,b,c)
 // Wrist cap and taper. Broad, flattened metacarpals, dorsal ridge and
 // thenar / hypothenar pads. Leave a shallow hollow in the palm.
 const mast=(x,y,z,r)=>[x*s,y*s,z*s,r*s]
 if(name==='manche')oblong(joints,nails)
 else {
 call(mast(1,-24,1,27),mast(0,19,3,26),6,1.24,.98,.944)
 call(mast(0,10,2,26),mast(2,43,4,30),11,1.238,1,.765)
 call(mast(2,40,5,27),[1*s,cy,cz-(radius+12)*s,26*s],8,1.428,1.05,.71)
 call(mast(20,21,5,13),mast(28,54,9,13),6,.94,1,1.06)
 call(mast(-15,19,11,16),mast(-25,39,19,16),5,1.21,1,1.09)
 const pad=(x,t,R,r,angle=0)=>[x*s,cy+(R*Math.sin(t)+angle)*s,cz-R*Math.cos(t)*s,r*s]
 for(let i=0;i<4;i++){
   const x=[-29.7,-8.3,12.37,31][i],length=[.968,1,.948,.793][i]
   const r=[10.33,10.078,9.628,8.619][i],R=(radius/s+r-.57)
   const shift=[2.33,2.62,0,-3.4][i]
   const start=mast(.839*x,29,0,12)
   const m=pad(x,.379,R+2,r*1.181,shift)
   const bend=rest?[1.106,1.518,1.87]:[1.363,2.334,3.023]
   const a=pad(x*1.04,bend[0]*length,R,r*.963,shift*.65)
   const b=pad(x*1.055,bend[1]*length,R-.073,r*.921,shift*.54)
   const tip=pad(x*1.04,bend[2]*length,R-.634,r*.832,shift*.37)
   if(rest){
      // The idle hand spans the bundle instead of encircling the stalks.
      a[1]+=6*s;a[2]-=1.1*s;b[1]+=7.51*s;b[2]+=6.2*s
      tip[1]+=2.3*s;tip[2]+=11.8*s
   }
   call(start,m,5.7,.991,1,1.126)
   call(m,a,3.1)
   call(a,b,1.952)
   call(b,tip,1.911)
   joints.push(m,a,b)
   const dorsal=[0,Math.sin(bend[2]*length-.14),-Math.cos(bend[2]*length-.14)]
   if(rest)dorsal.splice(0,3,0,.827,.566)
   thumbs.push(m)
   nails.push([b,tip,dorsal])
 }
 const thumbBase=mast(-33,27,18,15.24)
 const thumbA=[-43*s,cy-(radius+9.7*s),cz+2*s,12.8*s]
 const thumbB=[-37*s,cy-(radius+3*s),cz+21*s,11.6*s]
 const thumbTip=[-15*s,cy-.624*radius,cz+(radius+13*s),10.298*s]
 if(rest){thumbB[1]-=4;thumbTip[1]-=9;thumbTip[2]-=10}
 call(mast(-19,16,7,14),thumbBase,6)
 call(thumbBase,thumbA,6)
 call(thumbA,thumbB,3)
 call(thumbB,thumbTip,2.3)
 joints.push(thumbA,thumbB)
 nails.push([thumbB,thumbTip,[-.21,-.841,.35]])
 }
 // Leave a cylindrical opening along the spoon, including the little
 // gilded bands next to the fifth finger. Relieve the palm pad too.
 if(name==='cuillere'){
    for(let k=0;k<N;k++)for(let j=0;j<N;j++){
       const y=j*cell-half+offset[1]-cy,z=k*cell-half+offset[2]-cz
       const d=Math.hypot(y,z)
       if(d>21)continue
       for(let i=0;i<N;i++){
          const index=(k*N+j)*N+i
          if(field[index]<-2)continue
          const x=Math.abs(i*cell-half+offset[0])
          const clearance=radius+.19+.911*Math.max(0,Math.min(1,(x-48)*.149))
          field[index]=Math.min(field[index],d-clearance)
       }
    }
 }
 cast(name,joints,nails,s)
}
hand('cuillere',false,14.2)
hand('anse',false,10.6)
hand('rouleau',true,20.69)
hand('manche',true,13.06)
hand('repos',true,15.16,true)
await publish(process.argv[2]||'art/staff/grips.glb')
