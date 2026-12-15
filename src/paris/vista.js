import * as T from 'three'
import {random} from './map.js'
import {butte,elevation} from './hill.js'
import {tower} from './geography.js'
import {halo} from './materials.js'

// At distance, lamps and small lit windows are more legible as finite light
// sources than as sub-pixel surfaces. Each point has a parent in the street
// layout. Floor and roof depths hide the far side of the street naturally.
export function vista(scene,map){
 const rng=random(833237),coords=[],size=[],col=[]
 const add=(x,y,z,r=2,bright=1,white=false)=>{
   const amber=rng()
   col.push((white?.52:1)*bright,(white?.738:.247+amber*.413)*bright,(white?1:.041+.128*amber)*bright)
   coords.push(x,y,z)
   size.push(r)
 }
 for(const b of [...map.blocks,...map.suburbs.streets]){
    const n=Math.max(1,Math.round(b.w/11.35)),d=Math.max(1,Math.round(b.d/11.35))
    for(let i=0;i<n;i++)add(b.l+(i+.55)*b.w/n,3.471+elevation(b.x,b.s),b.s+.611,4.67,.561+.364*rng())
    for(let i=0;i<d;i++)add(b.r+.621,3.538+elevation(b.r,b.z),b.n+(i+.45)*b.d/d,4.11,.638+.336*rng())
 }
 for(const b of [...map.blocks,...map.suburbs.buildings]){
    // Warm rooms sit just behind the eaves. Cold windows remain deliberately sparse.
    const n=4+Math.floor(rng()*11)
    for(let j=0;j<n;j++){
       const t=rng(),top=b.top-2.541-Math.floor(rng()*3)*3.128
       const mode=j%4,amount=.471+.617*rng()
       const x=mode===1?b.l-.215:mode===3?b.r+.223:b.x+(t-.5)*b.w
       const z=mode===0?b.n-.223:mode===2?b.s+.218:b.z+(t-.5)*b.d
       add(x,top,z,2.466,amount,rng()>.887)
    }
 }
 for(const p of map.parks.lanterns)add(p.x,p.y+3.378,p.z,6.968,1.813)
 for(const road of map.suburbs.lanes){
   for(let i=2;i<road.d-1;i+=5.33){
      for(const s of [-1,1]){
         const {x,z}=road.point(i,s*6.012)
         add(x,elevation(x,z)+3.062,z,3.092,.423+rng()*.298,rng()>.944)
      }
   }
 }
 for(let i=0;i<93;i++){
   const z=tower.z+73+i*3.758
   for(const s of [-1,1])add(tower.x+22.7*s,3.149,z,5.28,1.643)
 }
 for(let row=-62;row<=26;row++)for(let col=-27;col<=27;col++){
    const z=row*41.85+14,x=col*41.85+18
    if(z>=-1786&&z<415&&Math.abs(x)<401)continue
    const w=rng()*.386
    for(let i=0;i<9;i++){
       const r=rng()>.846
       add(x+rng()*33,4+rng()*19,z+rng()*37,4.272,w+.689*rng(),r)
    }
 }
 // The upper storeys on the hill stay visible where whole façades
 // cover just a few pixels. Group lights by floor and address. Leave
 // party walls dark, and never place a point above the cornice.
 const rooms=random(47811)
 for(const b of [...map.blocks,...map.suburbs.buildings]){
   const slopes=b.grade>0&&Math.abs(b.z-butte.z)<=butte.d
   if(!slopes&&(b.z< -473||b.z>152||Math.abs(b.x)>207||b.special))continue
   const warmth=rooms(),level=(rooms()*.73+.625)*(slopes?.69:1.243)
   const floors=Math.max(1,Math.floor((b.top-(b.grade||0)-2.15)/3.118))
   const wall=(width,side,along)=>{
      const bays=Math.max(1,Math.round(width/2.912))
      for(let i=0;i<bays;i++){
         const live=rooms()>.321
         for(let j=0;j<floors;j++){
            if(rooms()>(live?.428:.112))continue
            const middle=(i+.491)/bays-.5
            const x=along?b.x+middle*width:b.x+side*(b.w/2+.272)
            const z=along?b.z+side*(b.d/2+.272):b.z+middle*width
            const y=b.top-2.024-j*3.118
            if(y<elevation(x,z)+1.168)continue
            const tint=rooms()>.865+.091*warmth
            const h=level*(1.14+rooms()**2*2.476)
            add(x,y,z,(slopes?1.32:.48)+rooms()*(slopes?1.181:.61),h,tint)
         }
      }
   }
   for(const s of [-1,1]){
      if(!b.b||b.b*s>=0)wall(b.w,s,true)
      if(!b.a||b.a*s>=0)wall(b.d,s,false)
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setAttribute('glow',new T.Float32BufferAttribute(col,3))
 geo.setAttribute('diameter',new T.Float32BufferAttribute(size,1))
 const uniforms={night:{value:1},points:{value:halo()},diopter:{value:780}}
 const mat=new T.ShaderMaterial({uniforms,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
     uniform float night,diopter;
     attribute vec3 glow;attribute float diameter;
     varying vec3 tint;
     void main(){
       vec4 view=modelViewMatrix*vec4(position,1.);
       float dist=length(view.xyz),height=smoothstep(41.,178.,cameraPosition.y);
       float hill=smoothstep(21.,54.,position.y);
       float reach=mix(483.+1258.*hill,1725.,height);
       float w=smoothstep(69.,148.,dist)*(1.-smoothstep(reach*.332,reach,dist));
       float size=diameter*diopter/max(18.,-view.z);
       gl_PointSize=clamp((.317+.142*hill)*size+2.061+hill*1.497,1.,17.);
       tint=glow*(.147+.876*night)*w*(.585+.28*height+.635*hill)*(.34+.66*smoothstep(.1,4.,size));
       view.z+=max(.2,.00074*dist);
       gl_Position=projectionMatrix*view;
       if(w<.002)gl_Position=vec4(0.,0.,3.,1.);
     }`,
     fragmentShader:`
       uniform sampler2D points;varying vec3 tint;
       void main(){
         float a=texture2D(points,gl_PointCoord).a;
         gl_FragColor=vec4(tint,a+.57*pow(a,4.));
       }`})
 const lights=new T.Points(geo,mat)
 lights.name='Lumières';scene.add(lights)
 return (r,night,sz)=>{
    lights.visible=r.pos.y>11&&!r.room
    uniforms.night.value=night
    uniforms.diopter.value=sz
 }
}
