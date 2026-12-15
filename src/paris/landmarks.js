import * as T from 'three'
import {random} from './map.js'
import {white,ink,copper,amber} from './kit.js'
import {plumbing} from './plumbing.js'
import {chimneyRow,dormers} from './lucarne.js'
import {geraniums} from './geranium.js'
import {shopRow} from './rue.js'
import {detailKit} from './details.js'
import {passage} from './passage.js'
const TAU=Math.PI*2
export function landmarks(scene,map,k,scans,pot){
 const {box,bar,cone,oval,lump,tube,sparkle,lamp,sign,range}=k
 const {garland,bow,rooms}=detailKit(scene,k,scans)
 const rng=random(9110)
 const gold=0xf8b060,towerLit=new T.MeshStandardMaterial({roughness:.39,metalness:.39,emissive:0xd06923,emissiveIntensity:.74})
 // Gilt dome and rooftop rotunda.
 const dome=map.dome
 tube(0xc5a385,dome.x,dome.top+2.46,dome.z,5.63,4.97)
 oval(0x486661,dome.x,dome.top+4.95,dome.z,5.46,5.53,5.46,'bronze')
 for(let j=0;j<20;j++){
   const a=TAU*j/20,dx=Math.cos(a),dz=Math.sin(a)
   tube(0xcdad87,dome.x+dx*5.67,dome.top+2.49,dome.z+dz*5.67,.32,4.98)
   for(let k=0;k<7;k++){
     const pt=t=>[dome.x+dx*Math.cos(t)*5.49,dome.top+4.99+Math.sin(t)*5.58,dome.z+dz*Math.cos(t)*5.49]
     bar(gold,pt(k*.22),pt((k+1)*.22),.078,'bronze')
   }
 }
 tube(gold,dome.x,dome.top+11.16,dome.z,1.11,2.18,towerLit)
 cone(gold,dome.x,dome.top+13.5,dome.z,1.27,3.08,'bronze')
 sparkle(dome.x,dome.top+14.9,dome.z,4.5,1.48)
 // Opening rooftop. The narrow route is one of several ways out.
 rooms()
 box(0x6c7082,-3.53,27.634,80,4.65,.356,14.9)
 box(white,-3.53,27.839,80,4.88,.226,15.03,scans.snow)
 const beams=[[[-1.68,26.059,76.52],[-1.109,26.059,76.52]],[[-1.82,25.269,76.52],[-1.176,26.059,76.52]]]
 for(const [a,b] of beams)bar(ink,a,b,.053)
 lamp(-1.153,25.474,76.52,.881)
 bar(0x824c39,[-1.23,27.479,72.65],[-1.23,27.479,87.35],.22,'bronze')
 for(let i=0;i<42;i++)cone(0xb4d2f8,-1.21,27.259-rng()*.19,73.4+i*.324,.052+rng()*.06,.34+rng()*.69,'china',[Math.PI,0,0])
 chimneyRow(k,scans)
 dormers(k,scans,map,{bow,garland})
 geraniums(k,scans)
 plumbing(k,scans)
 const cord=passage(scene,map,k,scans,{garland,bow})
 shopRow(map,k,scans,garland,bow)
 // Small gardens with layers of snow over dark fir branches.
 for(const [gx,gz] of [[-80,20],[80,-20],[20,-120]]){
  for(let j=0;j<18;j++){
   const a=j*2.4,r=(gx===20?22:5)+rng()*4.65,x=gx+Math.cos(a)*r,z=gz+Math.sin(a)*r
   const h=3.3+5*rng()
   tube(0x4a352a,x,1.02,z,.167,2.047)
   for(let i=0;i<5;i++){
    const y=h*(.316+i*.139),w=h*(.28-i*.033)
    cone(0x204039,x,y,z,w,h*.52)
    cone(white,x,y+.42,z,w*.93,h*.47,scans.snow)
    for(let j=0;j<7;j++){
     const a=j*TAU/7+i*.4
     sparkle(x+Math.cos(a)*w*.9,y-.66,z+Math.sin(a)*w*.9,.58,1.6)
    }
   }
  }
 }
 return cord
}
