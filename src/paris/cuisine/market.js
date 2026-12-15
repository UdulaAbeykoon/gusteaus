import {rounds} from './rondelles.js'
import * as T from 'three'
import {grid} from '../house/grid.js'
import {clamp,mix,ease} from '../../run.js'
import {agaric,mottling,buttonSkin} from './agaric.js'
import {flavours,slices,block,mushroom} from './stations.js'
import atlas from '../../../art/crudites.png'
import {foodTexture} from '../foodTexture.js'
const {sin,cos,PI,pow,min,max,sqrt,abs}=Math
const skins=[0x47842b,0xc5280f,0x52133f,0xde671b,0xf8b625,0x97244f]
const tau=2*PI
const cache=new Map()

let vegetablePhoto
export function rawCuts(){
 if(!vegetablePhoto){
    vegetablePhoto=foodTexture(atlas)
    vegetablePhoto.colorSpace=T.SRGBColorSpace;vegetablePhoto.anisotropy=8
 }
 return vegetablePhoto
}
const produceSkins=new WeakMap()
export function freshCut(m){
 if(produceSkins.has(m))return produceSkins.get(m)
 const photo=rawCuts()
 const surface=new T.MeshStandardMaterial({roughness:.376,vertexColors:true})
 surface.customProgramCacheKey=()=>'vegetable-cuts-1'
 surface.onBeforeCompile=s=>{
    s.uniforms.pantryPhoto={value:photo}
    s.vertexShader='attribute float pith; varying float freshPith; varying vec2 marketUV; varying vec3 producePoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmarketUV=uv; producePoint=position;freshPith=pith;')
    s.fragmentShader=mottling+'varying float freshPith;uniform sampler2D pantryPhoto;varying vec2 marketUV; varying vec3 producePoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec2 st=marketUV;
       float inside=smoothstep(.32,.953,freshPith);
       vec3 food=texture2D(pantryPhoto,st).rgb;
       float seed=dot(food,vec3(.263,.658,.079));
       vec3 flesh=food*vec3(.873,.899,.818);
       float a=atan(producePoint.z,producePoint.y);
       float mottle=.081*sin(9.*a+13.*producePoint.x)+.077*cos(17.*a+1.86*sin(89.*producePoint.x));
       float rough=cos(1683.*producePoint.x+32.*a)*sin(1194.*producePoint.z+53.69*a);
       float pore=rough*(1.-smoothstep(.15,2.,length(fwidth(producePoint*1200.))));
       if(freshPith>=-.5)diffuseColor.rgb*=mix(vec3(.952+mottle+.117*pore),flesh,inside);
       ${buttonSkin}
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       roughnessFactor=freshPith<-.5?seed:mix(.396+pore*.083,.279+.114*seed,inside);
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
       vec3 ax=cross(sy,normal),ay=cross(normal,sx);
       float det=dot(sx,ax);
       float h=inside*.000177*seed+.00004*pore;
       vec3 slope=sign(det)*(ax*dFdx(h)+ay*dFdy(h))/max(abs(det),1.e-10);
       normal=normalize(normal-slope*inversesqrt(1.+dot(slope,slope)*3.3));
    `)
 }
 const skin=m.light(surface,'actor')
 produceSkins.set(m,skin)
 return skin
}

function radius(id,t){
 const u=clamp(t)*2-1,round=sqrt(max(.017,1-u*u))
 if(id===1||id===5)return .23+.77*pow(round,.754)
 if(id===3)return .344+.652*pow(t,.68)
 if(id===2)return (.55+.45*round)*(1-.357*t*t)
 return .963+.113*cos(3.64*t)-.399*pow(abs(u),9)
}
const white=[1,1,1]
// Round over the freshly exposed edge by a fraction of a millimetre.
// Neighbouring slices use the very same parameter at the cut plane.
export function produce(id,j,count=slices,last=j+1){
 if(id===mushroom)return agaric(2,3)
 const key=[id,j,count,last].join('/')
 if(cache.has(key))return cache.get(key)
 const f=flavours[id]
 const colour=new T.Color(skins[id]).toArray()
 const t0=j/count,t1=last/count
 const L=f.length*(t1-t0)
 const centerX=[255,765,1276,255,764,1277][id]
 const centerY=[256,257,255,767,766,764][id]
 const D=[245,245,243,243,244,244][id]
 const steps=12+4*(last-j-1)
 const rows=10+steps,n=56
 const colors=[],uv=[],pith=[]
 const shape=grid(n,rows,(u,v)=>{
   const a=tau*u,row=Math.round(v*rows)
   const wedge=clamp((row-5)/steps),t=mix(t0,t1,wedge)
   const end=(row<5&&j===0)||(row>rows-5&&last===count)
   const section=row<5||row>rows-5
   const arc=1+.015*cos(5*a+1.4*t)+.0087*sin(7*a-2.1*t)+.005*cos(3*a+.5*t)
   const band=min(row,rows-row)
   const p=band===0?.0001:band===1?.656:band===2?.877:band===3?.946:band===4?.993:1
   const R=f.r*radius(id,t)*arc*p
   const tip=(id===1||id===5?.0029:id===3?.0019:.0069)*(row<5?-1:1)
   const x=L*(wedge-.5)+(row===5?.00046:row===rows-5?-.00046:row===4?.000071:row===rows-4?-.000071:0)+(end?tip*sqrt(1-p*p):0)
   const y=cos(a)*R,z=sin(a)*R
   const light=.9+.096*cos(a)
   const face=section&&!end
   colors.push(...(face?white:colour).map(x=>x*light))
   pith.push(face?1:0)
   uv.push((centerX+cos(a)*p*D)/1536,1-(centerY+sin(a)*p*D)/1024)
   return [x,y,z]
 })
 shape.setAttribute('pith',new T.Float32BufferAttribute(pith,1))
 shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 shape.computeBoundingBox();shape.computeBoundingSphere()
 cache.set(key,shape)
 return shape
}

export function layCarrots(k){
 const mat=freshCut(k.m),shape=produce(3,2)
 k.carrots=rounds.map(coin=>{
    const {x,y,z,width,scale,pose}=coin
    const parts=[]
    parts.free=true
    k.collect(parts,()=>k.put(shape,0xffffff,x,y,z,width,scale,scale,mat,pose))
    return {coin,parts,removed:false}
 })
}
export function boardJoinery(k){
 const {m,shade,edge,box,ring,drum}=k,{x,z,w,h,d,y}=block
 shade(x,y-h,z,w*1.463,d*1.464,true)
 edge(0xf7c38e,x,y-h*.5,z,w,h,d,m.block)
 for(let i=0;i<9;i++){
   const X=x+(i-4)*(w-.042)/9
   box([0xf7c899,0xe9ba83,0xffcb97,0xfad1a1][i%4],X,y-.00123,z,(w-.042)/9-.00018,.00259,d-.004,m.block)
 }
 for(const s of [-1,1]){
    edge(0xd79b63,x+s*(w*.5-.019),y-h*.499,z,.021,h+.00034,d,m.block)
    for(const t of [-1,1])drum(0xba7b34,x+s*(w*.5-.019),y+.00007,z+t*d*.376,.004,.00049,m.gold)
 }
 ring(0xc4934a,x-w*.5-.008,y-.012,z,.028,.027,m.gold)
 for(let i=0;i<68;i++){
   const t=i*2.399
   box(i%2?0xe0b384:0x9f7753,x+.107*sin(t),y+.00017,z+.056*cos(1.1*t),.00031,.000043,.044+.056*abs(sin(5*t)),m.block,[0,.321*sin(3*t),0])
 }
}
