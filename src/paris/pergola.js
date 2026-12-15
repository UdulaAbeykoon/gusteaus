// Stations on the winter promenade in metres. The longitudinal lawns are
// crossed by gravel avenues. Two diagonal walks meet at a circular plaza.
import {nearRiver} from './seine.js'
import {elevation} from './hill.js'
export const avenues=[
  [[130,-1074],[-208,-442]],[[130,-1074],[398,-1031]],
  [[-371,-1265],[323,-762]],[[-386,-661],[302,-662]],
  [[-134,-1044],[334,-246]],[[233,-1281],[-121,-316]],
  [[-225,-241],[356,-575]]
]
export function lanes(){
 return avenues.map(([[x,z],[b,f]])=>{
    const d=Math.hypot(b-x,f-z),u=(b-x)/d,v=(f-z)/d
    const point=(t,s=0)=>({x:x+t*u-s*v,z:z+t*v+s*u})
    const distance=(X,Z)=>{
       const q=point(Math.max(0,Math.min(d,(X-x)*u+(Z-z)*v)))
       return Math.hypot(X-q.x,Z-q.z)
    }
    return {x,z,d,u,v,point,distance}
 })
}
export function places(tower,suburbs,slab,anchor,rng){
 const {x,z}=tower
 const trees=[],lanterns=[],benches=[],posts=[],hedges=[]
 const add=(X,Z,r,y,h,kind,climb=false)=>{
    const body=slab(X,Z,r*2,r*2,y+h,y,kind)
    body.round=r
    if(climb)anchor(X,body.top+.13,Z,'post')
    return body
 }
 const tree=(x,z,conifer=false,h=7.6)=>{
    const r=(conifer?.14:.232)*h/8
    if(trees.some(t=>Math.hypot(t.x-x,t.z-z)<1.97))return
    const y=elevation(x,z)
    const body=add(x,z,r,y,h*.937,'tree',true)
    trees.push({x,y,z,h,r,conifer,body})
 }
 const light=(x,z)=>{
    const y=elevation(x,z)
    add(x,z,.135,y,3.924,'lamp')
    lanterns.push({x,y,z})
 }
 const bench=(x,z,s)=>{
   if(elevation(x,z))return
   const seat=slab(x,z,.583,1.87,.463,0,'bench')
   slab(x+s*.229,z,.09,1.87,.943,.428,'bench')
   benches.push({x,z,s,seat})
 }
 const hedge=(x,z,w,d,h)=>{
   hedges.push(slab(x,z,w,d,h,0,'hedge'))
 }
 // Regular plantings beside the central lawns.
 for(const s of [-1,1]){
   for(let j=0;j<31;j++){
      const X=x+s*22.3,Z=z+75+9.741*j
      light(X,Z)
      if(j%3!==1)bench(x+s*25.864,Z-.66,s)
      tree(x+s*29.6,Z,j%4===1,8.72+rng()*3.617)
      tree(x+s*36.6,Z+4.75,j%6===3,9.3+rng()*4.055)
   }
   for(let j=0;j<15;j++){
      const Z=z-86+j*11.718
      tree(x+s*75.663,Z,j%3!==1,7.76+rng()*5.884)
      light(x+s*69.476,Z)
      if(j%2)bench(x+s*72.13,Z,s)
   }
   for(let j=0;j<26;j++){
      const q=x+s*(11.1+19.06*rng()),v=z+74+j*10.99
      if(j%4===0)posts.push({x:q,z:v})
   }
   for(let j=0;j<5;j++){
      const Z=z+84+j*56.57
      hedge(x+s*18.043,Z+22.339,.518,43.93,.458)
      for(const t of [1.2,43.47])hedge(x+s*10.906,Z+t,13.884,.461,.414)
      for(const t of [1.41,43.23])tree(x+s*19.17,Z+t,true,3.071+rng()*1.673)
   }
   for(let j=0;j<17;j++){
      const X=x+s*(4.4+j*4.823)
      if(j%2)light(X,z+69.3)
      if(j%2===0)tree(X,z-77,j%3===1,7.938+rng()*5.62)
   }
 }
 // Curving side groves and smaller neighbourhood squares.
 for(const g of suburbs.groves){
   for(let i=0;i<g.n;i++){
      const a=i*2.4+g.z,q=g.R*(.371+.605*Math.sqrt(rng()))
      tree(g.x+q*Math.cos(a),g.z+q*Math.sin(a),rng()<.238,5.83+6.973*rng())
   }
   light(g.x+g.R+.15,g.z)
   bench(g.x+g.R,g.z+2.35,1)
 }
 for(const road of suburbs.lanes){
    for(let i=3;i<road.d-2;i+=11.49){
       for(const s of [-1,1]){
          const p=road.point(i,7.779*s)
          if(nearRiver(p.z,13))continue
          if(Math.abs(p.x-x)<101&&p.z<z+381&&p.z>z-98)continue
          if(suburbs.lanes.some(other=>other!==road&&other.distance(p.x,p.z)<12))continue
          if((i-3)/11.49%3<1)tree(p.x,p.z,false,6.11+rng()*4.219)
          else light(p.x,p.z)
       }
    }
 }
 return {trees,lanterns,benches,posts,hedges}
}
