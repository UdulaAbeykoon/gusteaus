import * as T from 'three'
import {white,ink,amber,copper} from './kit.js'
import {random} from './map.js'
import {returnWindow} from './retour.js'
const tau=Math.PI*2
export function detailKit(scene,k,materials){
 const rng=random(53)
 const {box,bar,oval,lump,cone,tube,sparkle}=k
 const glass=new T.MeshStandardMaterial({color:0x6e88af,transparent:true,opacity:.159,depthWrite:false,metalness:.52,roughness:.128,envMapIntensity:2.01})
 const warmWall=new T.MeshStandardMaterial({map:materials.wood.map,emissiveMap:materials.wood.map,emissive:0xff9849,emissiveIntensity:1.09})
 const wax=new T.MeshStandardMaterial({emissive:0xeb6e19,emissiveIntensity:.64,roughness:.73})
 const soft=new T.MeshStandardMaterial({roughness:.88,emissive:0x22050a})
 // Pine, needles, berries and bulbs follow the same draped support.
 function garland(a,b,dip=.25,thick=.11,detail=1){
    const [x,y,z]=a,[X,Y,Z]=b,n=Math.ceil(Math.hypot(X-x,Y-y,Z-z)*9)
    const curve=t=>[x+t*(X-x),y+t*(Y-y)-4*t*(1-t)*dip,z+t*(Z-z)]
    let prev=a
    for(let i=0;i<=n;i++){
      const t=i/n,pt=curve(t),[u,v,w]=pt
      if(i>0)bar(0x233428,prev,pt,.057)
      prev=pt
      const rot=rng()*tau
      for(let j=0;j<detail*3;j++){
        const h=rot+j*1.78,dx=Math.cos(h)*thick,dy=Math.sin(h)*thick,dz=Math.sin(h*1.2)*thick
        lump([0x1b452a,0x2d4f2c,0x516c32,0x435b35][i%4],u+dx*.76,v+dy*.64,w+dz*.71,.044*detail,.128*detail,.067*detail,null,[h,1,h])
      }
      if(i%3===0){
       const u1=u+Math.sin(i*.67)*thick,v1=v+Math.cos(i*.6)*thick
       const w1=w+.091*Math.sin(i*.96)
       oval(i%2?0xffe89b:0xffc058,u1,v1,w1,.039,.062,.036,'lit')
       sparkle(u1,v1,w1,.756,.94,0xffaf58)
      }else if(i%5===0){
       oval(i%4?0xb51619:0xe89638,u+.086,v-.147,w+.079,.077,.089,.077,'bronze')
       oval(white,u+.086,v-.074,w+.078,.051,.018,.052,materials.snow)
      }
    }
 }
 function bow(x,y,z,angle=0,scale=1){
    const v=(a,b,c)=>[x+(a*Math.cos(angle)+c*Math.sin(angle))*scale,y+b*scale,z+(c*Math.cos(angle)-a*Math.sin(angle))*scale]
    for(const s of [-1,1]){
      oval(0x981021,...v(.146*s,.057,0),.173*scale,.113*scale,.088*scale,soft,[0,angle,s*.314,'YXZ'])
      bar(0xae1022,v(0,0,0),v(.214*s,-.336,0),.088*scale,soft,'box')
      oval(0xd63a29,...v(.14*s,.123,.034),.14*scale,.027*scale,.051*scale,soft,[0,angle,s*.232,'YXZ'])
    }
    oval(0xe19b47,x,y,z,.077*scale,.099*scale,.095*scale,'bronze')
 }
 // Recessed miniature rooms are visible through the glass, even from oblique angles.
 function rooms(){
   returnWindow(k,materials)
   box(0xf1c49a,-5.62,25.069,80,.471,4.97,14,materials.brick)
   for(const [y,h] of [[22.997,.836],[26.837,1.418]])box(0xd2a582,-3.67,y,80,3.32,h,14,materials.brick)
   for(const [i,z] of [74.68,78.18,81.64,85.14].entries()){
     if(i===0){
        box(0xbba394,-2.318,24.795,75.84,.608,3.154,5.68,materials.brick)
        continue
     }
     if(i===1)continue
     const color=[0xf8c898,0xc4784d,0xcfa86c,0xe5af79][i]
     for(const s of [-1,1]){
       box(0xfedbb5,-3.74,24.814,z+1.327*s,3.451,2.98,.814,materials.brick)
       box(0x743b29,-1.939,24.889,z+s*.921,.25,2.91,.172,materials.wood)
       box(0x96553a,-1.815,24.889,z+s*.828,.053,2.81,.063)
       box(0x3f251c,-2.067,24.779,z+s*.787,.216,2.706,.086)
       for(let j=0;j<4;j++){
        const dx=Math.sin(j*2.58)*.099
        oval(j%2?0xb9382b:0xe58233,-2.27+dx,24.949,z+s*(.774-j*.063),.092,1.39,.087,wax,[s*(-.025+j*.022),0,0])
       }
     }
     box(color,-5.23,24.889,z,.086,2.876,2.398,warmWall)
     box(0xe6c291,-4.81,24.116,z,.851,.986,2.12,materials.wood)
     for(const y of [24.669,25.449]){
       box(0x945437,-4.911,y,z,.68,.064,1.79)
       for(let j=0;j<7;j++){
        const u=z+(j-3)*.23
        tube([0x536850,0xca6242,0xece2b5,0x995235][j%4],-4.67,y+.218,u,.083,.355,'china')
        tube(0x96683b,-4.67,y+.416,u,.052,.128,'bronze')
       }
     }
     tube(0x663732,-3.78,25.865,z,.028,.63)
     cone(0xcf7c31,-3.78,25.591,z,.343,.26,'bronze')
     oval(0xffdd8b,-3.78,25.449,z,.193,.167,.186,'lit')
     sparkle(-3.76,25.419,z,3.497,.942,0xff9938)
     for(const y of [23.459,26.19])box(0x623228,-1.926,y,z,.297,.191,2.014,materials.wood)
     box(0x90a4c2,-1.922,24.829,z,.013,2.62,1.69,glass)
     box(0x66412e,-1.835,24.799,z,.136,2.674,.085,materials.wood)
     for(const y of [24.229,25.259])box(0x805037,-1.835,y,z,.135,.086,1.75,materials.wood)
     box(0x935134,-1.805,23.469,z,.663,.182,2.318,materials.wood)
     oval(white,-1.65,23.576,z,.286,.119,1.199,materials.snow)
     sparkle(-1.678,24.939,z,4.76,.45,0xff8432)
     if(i===3){
       box(0x81422b,-1.594,23.772,z,.421,.392,1.71,materials.wood)
       garland([-1.351,23.979,z-.91],[-1.351,23.979,z+.91],.092,.154,1.23)
       bow(-1.24,23.889,z,Math.PI/2,.99)
     }
   }
   for(const z of [76.36,79.91,83.4,86.36])box(0x80503e,-1.948,24.825,z,.147,2.792,.325,materials.wood)
   for(const z of [72.99,76.47,79.95,83.43]){
     garland([-1.419,26.812,z],[-1.419,26.812,z+3.43],.51,.116,1.1)
     bow(-1.24,26.729,z,Math.PI/2,1.47)
   }
   for(let j=0;j<11;j++){
     const z=73.11+j*1.36
     box(0x774736,-1.669,27.249,z,.707,.209,.19,materials.wood)
     bar(0x5c3a2e,[-1.95,26.839,z],[-1.389,27.249,z],.073,materials.wood,'box')
   }
 }
 return {garland,bow,rooms}
}
