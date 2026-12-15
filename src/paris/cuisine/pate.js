import * as T from 'three'
import {crepeShape} from './crepeShape.js'
import {ease,clamp} from '../../run.js'
import atlas from '../../../art/crepes.png'
import {foodTexture} from '../foodTexture.js'
let photo
function beurre(m){
 if(!photo){
    photo=foodTexture(atlas)
    photo.colorSpace=T.SRGBColorSpace;photo.anisotropy=8
 }
 const cooked={value:new T.Vector3(1,1,1)}
 const mat=new T.MeshStandardMaterial({roughness:.429,vertexColors:true})
 mat.customProgramCacheKey=()=>'beurre-noisette-1'
 mat.onBeforeCompile=s=>{
    s.uniforms.frizzle=cooked;s.uniforms.wafer= {value:photo}
    s.vertexShader='varying vec2 crispUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncrispUV=uv;')
    s.fragmentShader='uniform sampler2D wafer; uniform vec3 frizzle; varying vec2 crispUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       bool first=crispUV.y>.5;
       vec2 a=crispUV;
       vec3 toast=texture2D(wafer,a).rgb;
       vec2 other=vec2(1.-a.x,.5-a.y)+vec2(0.,.5);
       vec3 darker=texture2D(wafer,other).rgb;
       vec3 batter=vec3(.89,.668,.337);
       float baked=first?frizzle.x:.76*frizzle.x+.24*frizzle.y;
       float caramel=first?0.:.269*frizzle.y;
       vec3 brown=mix(toast,darker,caramel);
       float crumb=dot(toast,vec3(.2126,.7152,.0722));
       float lace=smoothstep(.678,1.,length((a-vec2(.5,first?.75:.25))*vec2(2.1,4.294)));
       float shade=1.-.32*lace*frizzle.x;
       diffuseColor.rgb*=mix(batter*(.945+.091*crumb),brown*vec3(.973,.886,.785),baked)*shade;
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       roughnessFactor=mix(.188,.371+.105*crumb,baked)-frizzle.z*.126;
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       vec3 dx1=dFdx(-vViewPosition),dy1=dFdy(-vViewPosition);
       vec3 ax1=cross(dy1,normal),ay1=cross(normal,dx1);
       float det1=dot(dx1,ax1);
       float height=crumb*(.000093+.000241*baked);
       vec3 grad=sign(det1)*(ax1*dFdx(height)+ay1*dFdy(height))/max(abs(det1),1.e-11);
       normal=normalize(normal-grad*inversesqrt(1.+dot(grad,grad)*3.7));
    `)
 }
 return {material:m.light(mat,'actor'),cooked}
}
export function pancake(parent,m,plate=false){
 const dough=crepeShape(plate?46:64)
 const {material,cooked}=beurre(m)
 const mesh=new T.Mesh(dough.g,material)
 mesh.name='Dentelle de froment'
 mesh.castShadow=mesh.receiveShadow=true
 parent.add(mesh)
 if(plate)dough.form({flip:1,fold:1})
 return {mesh,update(pan,glaze){
    const {air=0,fold=0,flip=0,fill=1,rim=0,tip=0,sear=1,droop=0}=pan
    mesh.visible=fill>.003
    if(!mesh.visible)return
    dough.form({air,fold,flip,fill,rim,flow:tip,sear,angle:pan.angle||0,droop})
    cooked.value.set(ease(.016,.941,sear),ease(.3,1,flip),clamp(glaze))
 }}
}
