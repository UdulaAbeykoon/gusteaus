import * as T from 'three'
import {shaping} from './pleating.js'
import {seed,sin,cos,TAU} from './atelier.js'

// Twelve centimetres of diagonal cotton twill. The height and dye are
// separate channels so the sleeve still catches the key as it turns.
function twill(){
 const n=512,rnd=seed(2089),pixels=new Uint8Array(4*n*n)
 const strands=Array.from({length:n},()=>rnd()-.5)
 for(let y=0,p=0;y<n;y++){
    for(let x=0;x<n;x++){
       const a=x*TAU/4,b=y*TAU/4
       const over=sin((a-b)*.25+.24)
       const strand=strands[(x>>2)]+strands[(y>>2)+128]
       const rib=(.55+.43*over)*cos(a)+(.55-.43*over)*cos(b)
       const fluff=18*(rnd()-.5)+strand*17
       const slub=sin((3*b+a)/16)*3
       pixels[p++]=128+42*rib+14*over+slub+fluff
       pixels[p++]=128+34*rib+24*over+slub+fluff*1.62
       pixels[p++]=0;pixels[p++]=255
    }
 }
 const cloth=new T.DataTexture(pixels,n,n)
 cloth.wrapS=cloth.wrapT=T.RepeatWrapping
 cloth.minFilter=T.LinearMipmapLinearFilter
 cloth.magFilter=T.LinearFilter
 cloth.generateMipmaps=true
 cloth.anisotropy=4
 cloth.needsUpdate=true
 return cloth
}
// Integrate the check across a pixel footprint. Pin checks are sub-pixel
// at the far end of the aisle and previously shimmered during a run.
const check=`
vec2 intervalAverage(vec2 p,vec2 width){
  vec2 a=p-.5*width,b=p+.5*width;
  vec2 ia=1.-abs(mod(a,2.)-1.);
  vec2 ib=1.-abs(mod(b,2.)-1.);
  return (ib-ia)/width;
}
`
const jackets=new WeakMap()
export function uniform(m){
 if(jackets.has(m))return jackets.get(m)
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.795,side:T.DoubleSide,bumpMap:twill(),bumpScale:.179})
 cloth.customProgramCacheKey=()=>'vestes-twill-3'
 cloth.onBeforeCompile=sh=>{
   sh.vertexShader='attribute vec4 seamAxis,wrinkle;varying float vGather;\n'+sh.vertexShader
      .replace('#include <skinbase_vertex>','#include <skinbase_vertex>\n'+shaping)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n transformed+=seamOffset;')
   sh.fragmentShader='varying float vGather;\n'+check+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 st=vBumpMapUv;
     vec2 phase=st*12.;
     vec2 width=clamp(fwidth(phase),vec2(.002),vec2(16.));
     vec2 weave=intervalAverage(phase,width);
     float threads=texture2D(bumpMap,st).g;
     if(st.x<-.9){
        float b=.5+.5*weave.x*weave.y;
        diffuseColor.rgb=mix(vec3(.011,.010,.015),diffuseColor.rgb,b);
     }
     float shade=.871+.228*threads;
     if(st.x<15.)diffuseColor.rgb*=.849*shade*(1.-vGather);
     if(st.x>9.9&&st.x<14.){
        float p=(st.x-10.)*36.;
        float band=1.-smoothstep(.002,.009+width.y/19.,abs(st.y-.701));
        float thread=cos(6.2831853*p)*(1.-smoothstep(.24,.69,width.x*3.));
        diffuseColor.rgb*=1.-band*(.14+.242*thread);
     }
   `)
 }
 const fabric=m.light(cloth,'actor')
 jackets.set(m,fabric)
 return fabric
}

