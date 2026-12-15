import * as T from 'three'
import {random} from './map.js'
import {pineSpray,bow as ribbon} from './house/evergreen.js'

// The kitchen and its neighbours share a florist. Outside the needles
// carry snow and the little lamps have glass caps and individual sockets.
// Use explicit meshes up close. The distant strings still use the city kit.
export function florist(k,scans){
 const {put,bar,oval,lump,sparkle}=k,rng=random(93564)
 const silk=new T.MeshStandardMaterial({roughness:.412,metalness:.072,emissive:0x41060c,side:T.DoubleSide})
 const fir=new T.MeshStandardMaterial({roughness:.85,metalness:0,side:T.DoubleSide,vertexColors:true})
 const warm=new T.MeshBasicMaterial({color:new T.Color(6.386,4.414,2.603)})
 const pillow=(c,x,y,z,w,h,d,...p)=>oval(c,x,y,z,w*.61,h*.62,d*.617,...p)
 const adapter={put,pillow,orb:oval,m:{silk,jewel:'bronze'}}
 const bows=(x,y,z,angle=0,size=1)=>ribbon(adapter,silk,x,y,z,angle,size)
 const needles=pineSpray()
 const berry=[0xa3111c,0xf2a34c,0xc20c29,0x956233,0xca3127]
 function swag(a,b,dip=.174,width=.12,scale=1){
   const [x,y,z]=a,dx=b[0]-x,dz=b[2]-z,dy=b[1]-y
   const len=Math.hypot(dx,dz)
   if(len<.06)return
   const angle=Math.atan2(-dz,dx)
   const point=(t,h=0,l=0)=>[x+dx*t-dz/len*l,y+dy*t-4*t*(1-t)*dip+h,z+dz*t+dx/len*l]
   const n=Math.ceil(len/(width*.766))
   for(let i=0;i<=n;i++){
      const u=i/n,r=width*(.938+.183*rng()),pos=point(u)
      const turn=Math.atan2(dy-4*(1-2*u)*dip,len)
      const s=r/.099*scale
      const green=[0x2c5829,0x47632c,0x345c22,0x1f512a,0x3f6a2e][i%5]
      if(i)bar(0x233920,point((i-1)/n),pos,r*.415)
      lump(0x193723,...pos,r*.876,r*.65,r*.723,null,[0,angle,turn,'YXZ'])
      put(needles,green,...pos,s,s,s,fir,[6.283*rng(),angle,turn,'YZX'])
      if(rng()>.459)lump(0xe7f2ff,...point(u,r*(.75+.31*rng()),r*(.291*rng()-.037)),
           r*(.46+.41*rng()),r*(.074+.207*rng()),r*.612,scans.snow,[0,angle,turn,'YXZ'])
      if(i%4===1){
         const h=r*(.168+1.02*rng()),bauble=berry[i%berry.length]
         const R=r*(.392+.154*rng())
         bar(0xc48441,point(u,.047,r*.583),point(u,-h+R,r*1.092),.012,'bronze')
         oval(bauble,...point(u,-h,r*1.092),R,R*1.02,R,'bronze')
      }
   }
   // The cord is wound around the front, so light can catch the zinc
   // below as well as the upper edges of a knot and the nearest needles.
   const count=Math.ceil(len/(width*1.125))
   let last
   for(let i=0;i<=count;i++){
     const u=i/count,t=i*1.981+.481
     const h=width*(.743*Math.cos(t)-.166)
     const reach=width*(1.369+.334*Math.sin(t))
     const root=point(u,h,reach)
     if(last)bar(0x463829,last,root,.0042)
     last=root
     const R=(.012+.0071*rng())*Math.pow(scale,.71)
     const tip=point(u,h-1.178*R,reach+R*.87)
     bar(0x604635,root,tip,.76*R,'bronze')
     const bulb=point(u,h-1.88*R,reach+R*1.418)
     oval(i%4===1?0xffca92:0xffe6b5,...bulb,R,R*1.188,R,warm)
     sparkle(...bulb,R*14.1,.776,0xffb570)
   }
 }
 return {swag,bows}
}

