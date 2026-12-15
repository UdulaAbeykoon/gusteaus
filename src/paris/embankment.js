import * as T from 'three'
import {kit,white} from './kit.js'
import {masonry} from './masonry.js'
import {gaslights,bevel,turn,coil,reed,gilts,pearl,dark,moss,ash} from './candelabra.js'
import {fame} from './renommee.js'
import {bateau} from './bateau.js'
import {arches} from './arches.js'
import {seine,crossings,flight,rampStep,rampLength} from './seine.js'
const {centre:X,z:Z,bank,half,quay}=seine,PI=Math.PI
const bollard=turn(28,[[0,0],[.171,0],[.184,.041],[.179,.063],[.134,.092],[.101,.236],[.129,.273],[.173,.289],[.179,.316],[.162,.339],[0,.352]])
function embankments(k,m,map){
 const {put,range,box,bar,oval,tube}=k
 const {ashlar,bronze,granite,gilding}=m
 for(const s of [-1,1]){
    const z=Z+s*bank,l=Z+s*half
    for(let i=-14;i<=14;i++){
      const x=48*i
      range(417)
      box(0x70666a,x,quay-.8,Z+s*(half+bank)*.5,48,1.6,bank-half,granite)
      box(0x8d806e,x,quay-.93,l+s*.146,48,1.854,.326,ashlar)
      box(0xa79885,x,-4.746,z+s*.32,48,9.492,.64,ashlar)
      box(0xbcb398,x,-1.497,z,48,.194,.339,ashlar)
      box(0x776453,x,-1.65,z,48,.128,.216,ashlar)
      box(0x847666,x,-5.963,z,48,.891,.289,ashlar)
      box(0xab9985,x,-5.498,z,48,.093,.354,ashlar)
      for(const dx of [-18,-6,6,18]){
         box(0xbca78e,x+dx,-3.377,z,1.073,5.716,.782,ashlar)
         box(0xcab89f,x+dx,-1.791,z,1.172,.236,.876,ashlar)
         box(0x8c7a68,x+dx,-5.872,z,1.332,1.05,.958,ashlar)
      }
    }
    range(94)
    for(let i=-46;i<=46;i++){
       const x=8.41*i
       if(crossings.some(c=>Math.abs(x-c.x)<c.w*.5+2.3))continue
       box(0x493635,x,quay-.816,l-s*.033,.081,1.336,.046,bronze)
       for(const side of [-1,1]){
          bar(moss,[x,quay-.893,l-.113*s],[x+.159*side,quay-.545,l-.124*s],.024,bronze)
          oval(gilts,x+.161*side,quay-.566,l-.124*s,.043,.041,.024,gilding)
       }
       put(reed,moss,x,quay-.594,l-s*.178,.193,.187,.33,bronze)
    }
 }
 for(const {a,sign:s,z,c} of map.banks.ramps){
    const w=flight.width,L=rampLength
    range(131)
    for(let i=1;i<=flight.n;i++){
       const [dx,y]=rampStep(i)
       const u=a+s*dx
       box(ash,u,y-.087,z,flight.run,.174,w,ashlar)
       box(pearl,u-s*flight.run*.456,y-.033,z,.046,.041,w+.023,ashlar)
       if(i===20)box(ash,c,y-.112,z,flight.opening,.224,w,ashlar)
    }
    for(let j=0;j<2;j++){
       const v=z-s*w*.5,A=a+s*j*(flight.run*20+flight.opening)
       const B=A+s*flight.run*20
       const Y=quay*(1-j*.5),H=Y- .5*quay
       const dist=Math.hypot(flight.run*20,quay*.5)
       // Vertical side plate and a sandstone parapet with a bronze hand rail.
       const plate=new T.Shape()
       plate.moveTo(0,0);plate.lineTo(B-A,0);plate.lineTo(B-A,H-quay+.018);plate.lineTo(0,Y-quay+.018);plate.lineTo(0,0)
       const cheek=new T.ExtrudeGeometry(plate,{depth:w*.99,bevelEnabled:false})
       cheek.translate(0,0,-w*.495)
       put(cheek,0xa08d76,A,quay,z,1,1,1,ashlar)
       bar(dark,[A,Y+.854,v],[B,H+.854,v],.038,bronze)
       bar(pearl,[A,Y+.102,v],[B,H+.102,v],.151,ashlar,'box')
       for(let i=0;i<=8;i++){
         const u=A+(B-A)*i/8,y=Y+(H-Y)*i/8
         tube(dark,u,y+.497,v,.026,.69,bronze)
         tube(gilts,u,y+.777,v,.031,.066,gilding)
       }
       if(!j){
          bar(dark,[B,H+.854,v],[B+s*flight.opening,H+.854,v],.038,bronze)
          box(ash,c,quay*.753,z,flight.opening,-quay*.493,w,ashlar)
       }
    }
    box(0x988677,c+s*(L*.5+1.418),quay*.5,z,2.843,-quay,w,ashlar)
 }
 for(const {x,z} of map.banks.rings){
    range(118)
    put(bollard,dark,x,quay,z,1,1,1,bronze)
    put(coil,gilts,x,quay+.257,z,.14,.14,.29,gilding,[PI/2,0,0])
    oval(white,x,quay+.348,z,.147,.012,.141,m.snow)
    for(let i=0;i<6;i++)tube(0x8c6b4f,x+.157*Math.cos(i*PI/3),quay+.058,z+.157*Math.sin(i*PI/3),.013,.019,gilding)
 }
 range(0)
}
export function embankment(scene,map,scans,pegase){
 const root=new T.Group()
 root.name='Quais';scene.add(root)
 const k=kit(root,45)
 const snow=new T.MeshStandardMaterial({roughness:.81})
 const m={...masonry(scans),snow}
 embankments(k,m,map)
 gaslights(k,m,map)
 arches(k,m)
 const ship=bateau(root,map,scans)
 fame(k,m,map,pegase)
 const update=k.close()
 return (p,night,t)=>{
   root.visible=Math.abs(p.z-Z)<306||p.y>84
   if(!root.visible)return
   ship(p,night,t)
   m.globe.emissiveIntensity=2.719+night*2.936
   update(p,night)
 }
}
