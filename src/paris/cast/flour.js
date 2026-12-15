import {DataTexture,RedFormat,LinearFilter,LinearMipmapLinearFilter} from 'three'
import {seed,clamp,exp,sq} from './atelier.js'

// Project individual dry flakes in bind space. The lashes, skin and
// small locks around the temples all pick up the same pattern, even
// when a blink or a smile moves the powdered patch.
export function icing(){
 const size=512,random=seed(193021)
 const mask=new Uint8Array(size*size)
 const splat=(x,y,r,gain)=>{
    const reach=1.71*r
    const l=Math.max(0,Math.floor(x-reach)),r1=Math.min(size,Math.ceil(x+reach))
    const b=Math.max(0,Math.floor(y-reach)),t=Math.min(size,Math.ceil(y+reach))
    for(let j=b;j<t;j++)for(let i=l;i<r1;i++){
       const u=(sq(x-i)+sq(y-j))/(r*r)
       if(u>3)continue
       const p=j*size+i
       mask[p]=Math.min(255,mask[p]+255*gain*exp(-u))
    }
 }
 const spread=()=>random()+random()+random()+random()-2
 for(const [x,y,w,h,n] of [[-4,78,21,12,1742],[19,92,27,10,804],[54,84,28,19,913],
    [83,78,26,52,969],[65,51,16,38,363],[-37,94,22,17,603],
    [-74,61,29,54,997],[-5,40,38,21,237],[8,117,28,44,313]]){
    const a=2*x+256,b=2*y+12
    splat(a,b,Math.min(w,h)*1.287,.076)
    for(let j=0;j<n;j++){
       const x=a+2*w*spread()
       const y=b+2*h*spread()+.268*(x-a)
       const large=random()>.987
       const r=large?2.4+4*random():.51+1.093*random()**3
       splat(x,y,r,large?.116+.287*random():.411+.622*random())
    }
 }
 const map=new DataTexture(mask,size,size,RedFormat)
 map.magFilter=LinearFilter
 map.generateMipmaps=true;map.minFilter=LinearMipmapLinearFilter
 map.needsUpdate=true
 const level={value:0}
 return {
    weight(amount){level.value=clamp(amount)},
    apply(material){
       const base=material.onBeforeCompile,key=material.customProgramCacheKey()
       material.customProgramCacheKey=()=>key+'-sucre'
       material.onBeforeCompile=(sh,gpu)=>{
          base.call(material,sh,gpu)
          sh.uniforms.dusting={value:map}
          sh.uniforms.powderLevel=level
          sh.vertexShader='varying vec3 vPuff;\n'+sh.vertexShader.replace('#include <begin_vertex>',
             '#include <begin_vertex>\nvPuff=vec3((position.xy+vec2(128.,6.))/256.,position.z);')
          sh.fragmentShader='varying vec3 vPuff;uniform sampler2D dusting;uniform float powderLevel;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
             if(powderLevel>.001){
               float ice=texture2D(dusting,vPuff.xy).r*powderLevel*smoothstep(18.,72.,vPuff.z);
               diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.117,1.061,.963),ice);
             }`)
       }
    }
 }
}

