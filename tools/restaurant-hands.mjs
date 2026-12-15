import {Vector3} from 'three'
import {bandGrip,stemGrip,carteGrip,spoonGrip} from '../src/paris/house/grasp.js'
import {casting} from './palm.mjs'

const {cast,publish,field,N,cell,half,offset,sculpt}=casting(202,121,[0,65,24],9160)
function hollow(distance){
 for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const index=(k*N+j)*N+i
    if(field[index]<-2)continue
    const r=distance(i*cell-half+offset[0],j*cell-half+offset[1],k*cell-half+offset[2])
    field[index]=Math.min(field[index],r-.11)
 }
}
function model(pose){
 const support=pose==='plateau',knob=pose==='anse'
 const glass=pose==='flute'||knob,paper=pose==='carte',spoon=pose==='potage'
 const cap=pose==='calot',open=pose==='main',gesture=pose==='parle',point=pose==='ligne'
 field.fill(-100)
 const joints=[],nails=[]
 const join=(a,b,k=4)=>sculpt(a,b,k)
 // Wrist, thenar muscle and the four tapered metacarpals of the palm.
 sculpt([1,-28,0,26],[0,17,.5,26],6,1.174,1,.898)
 sculpt([0,14,0,26],[0,54,-1.5,27],9,1.303,1,.682)
 sculpt([0,43,-1,24],[0,68,1,22],5,1.641,.931,.587)
 sculpt([23,23,6,14],[13,53,9,11],8)
 sculpt([26,19,4,13],[28,37,14,12],5)
 sculpt([-19,16,6,12],[-27,54,4,11],6)
 for(let i=0;i<4;i++){
    const x=[28.4,8.8,-11.1,-29.1][i],r=[9.43,9.83,9.21,8.18][i],dx=x/31
    const m=[x,[73,77,74,66][i],4+1.7*dx*dx,r*1.144]
    let f,a,b,tip,dorsal
    const line=(y,z,xx=x,rad=1)=>[xx,y,z,r*rad]
    if(support){
       const l=[.937,1,.894,.761][i]
       a=line(m[1]+32*l,7.7,x*1.212)
       b=line(a[1]+22*l,10.3,x*1.319,.932)
       tip=line(b[1]+18*l,14.3-r*.23,x*1.44,.885)
       dorsal=[.081*dx,.164,-.99]
    }else if(cap){
       // Follow the rise of the cotton band, each fingertip flattening
       // against a slightly different part of the oval.
       const last=[142,148,142,128][i]
       a=line([103,107,103,94][i],[18.2,16.1,16.4,19.3][i],x*1.055)
       b=line(last-16,[22.1,17.5,18.5,21.8][i],x*1.103,.946)
       tip=line(last,[23.95,19.46,20.24,24.66][i],x*1.152,.888)
       dorsal=[.221*dx,.174,-.969]
    }else if(glass){
       a=line([103,105,99,88][i],[15,14,12,11][i],x*1.041)
       b=line([111,114,113,105][i],[32,34,32,23][i],x*1.015,.97)
       tip=line([103.6,103.55,102.67,102.45][i],[48,54,49,39][i],x*.946-2,.891)
       dorsal=[0,.89,.51]
    }else if(paper){
       a=line([104,106,105,99][i],[14,17,16,15][i],x*1.038)
       b=line([109,111,109,107][i],[33,38,38,31][i],x*1.038,.967)
       tip=line([104.6,104.6,104.2,103.61][i],[53,61,57,47][i],x*.997,.891)
       dorsal=[0,.99,.195]
    }else if(spoon){
       a=line([100,101,97,86][i],[14,13,12,14][i],x*1.063)
       b=line([108,111,104,98][i],[31,30,29,25][i],x*1.11+(i===0?-2:-1),.95)
       tip=line([97,103,98,91][i],[50,52,42,38][i],x*.935-(i===0?5:3),.871)
       dorsal=[-.08,.932,.38]
    }else{
       const l=[.975,1,.931,.821][i]
       const curl=gesture?.271+.099*i:point?i===0?.113:1.021+i*.151:open?.221+.153*i:.437+.141*i
       const radius=open?1.2:gesture?1.6:.76
       const spread=dx*radius
       a=line(m[1]+34*l*Math.cos(curl*.61),m[2]+34*l*Math.sin(curl*.61),x+spread*3.42)
       b=line(a[1]+22.86*l*Math.cos(curl*1.468),a[2]+22.86*l*Math.sin(curl*1.468),x+spread*4.17,.956)
       tip=line(b[1]+17*l*Math.cos(curl*1.924),b[2]+17*l*Math.sin(curl*1.924),x+spread*5.04,.877)
       dorsal=[.126*dx,Math.sin(curl*1.924),-Math.cos(curl*1.924)]
    }
    const start=[x*.726,35,dx*dx-3,r*1.231]
    join(start,m,4.63);join(m,a,3.31);join(a,b,2.291);join(b,tip,1.963)
    nails.push([b,tip,dorsal]);joints.push(m,a,b)
 }
 const base=[34,34,17.57,14]
 const a=cap?[37,46,37,12.28]:support?[49,49,12,12.42]:glass?[33,53,38,12.61]:spoon?[38,50,34,12.52]:paper?[34,54,37,12.51]:gesture?[48,57,29,12.17]:[41,59,33,12.67]
 const b=cap?[34,59,52,11.59]:support?[57,68,10,11.67]:glass?[26,68,46,11.76]:spoon?[28,64,48,11.62]:paper?[29,71,49,11.61]:gesture?[52,81,36,11.28]:[41,79,39,11.61]
 const tip=cap?[29,83,51,10.58]:support?[61,84,11,10.11]:glass?[18,80.82,48,10.346]:spoon?[16,76.316,55,10.357]:paper?[18,81.58,54,10.36]:gesture?[55,99,38,10.64]:[38,95,42,10.41]
 join([19,21,9,14],base,7);join(base,a,5.35);join(a,b,4.35);join(b,tip,3.44)
 nails.push([b,tip,[.876,-.148,.525]]);joints.push(a,b)
 if(glass)hollow((x,y,z)=>Math.hypot(y-stemGrip.y*1000,z-stemGrip.z*1000)-(knob?5.3:stemGrip.r*1000))
 if(support)hollow((x,y,z)=>22.71-z+Math.min(0,Math.abs(x)*.21-2.615)*Math.max(0,1-Math.abs(y-60)/32))
 if(cap)hollow((x,y,z)=>{
    // Flatten the pulp on the outside of the band, except the thumb
    // which rotates into the inside and supports the rolled bottom hem.
    const h=y-bandGrip.drop+.071*x
    const radial=Math.hypot(bandGrip.radius-z,x/1.103)
    const R=(h<43?79.51:77.14)*bandGrip.head
    const inner=71.35*bandGrip.head
    return Math.max(-h,inner-radial,radial-R)
 })
 if(paper)hollow((x,y,z)=>Math.max(Math.abs(y-carteGrip.y*1000)-carteGrip.half*1000,carteGrip.z*1000-z))
 if(spoon){
    const d=new Vector3(...spoonGrip.dir).normalize()
    hollow((x,y,z)=>{
       x-=spoonGrip.x*1000;y-=spoonGrip.y*1000;z-=spoonGrip.z*1000
       const t=Math.max(-spoonGrip.back*1000,Math.min(spoonGrip.length*1000,d.x*x+d.y*y+d.z*z))
       return Math.hypot(x-d.x*t,y-d.y*t,z-d.z*t)-spoonGrip.r*1000
    })
 }
 cast(pose,joints,nails)
}
for(const name of ['flute','carte','potage','main','parle','ligne','douce','plateau','anse','calot'])model(name)
await publish('art/guests/mains.glb')
