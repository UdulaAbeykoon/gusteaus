import * as T from 'three'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'
const smooth=(a,b,x)=>{
 const u=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return u*u*(3-2*u)
}
// Reuse the joint hierarchy and cloth maps. Cut a low toque, a rounded coat
// and a wider silhouette directly into a second bind-space geometry.
export function veteran(source,m){
 const copy=clone(source)
 copy.traverse(o=>{
    if(!o.isSkinnedMesh)return
    o.material=o.material.clone()
    o.geometry=o.geometry.clone()
    const a=o.geometry.attributes.position
    const position=new T.BufferAttribute(new Float32Array(a.count*3),3)
    for(let i=0;i<a.count;i++){
       let x=a.getX(i),y=a.getY(i)+1,z=a.getZ(i)
       const coat=smooth(.54,.823,y)*(1-smooth(1.18,1.448,y))*(1-smooth(.198,.369,Math.abs(x)))
       const face=smooth(1.437,1.602,y)*(1-smooth(1.739,1.813,y))
       const hat=smooth(1.751,1.85,y)
       x*=1+.193*coat+.077*face+.079*hat
       z+=coat*z*.279
       if(y>1.771)y=1.771+(y-1.771)*.513
       position.setXYZ(i,x,y-1,z)
    }
    o.geometry.setAttribute('position',position)
    // Keep the authored split normals. Recomputing into the compressed
    // signed-byte normal attribute would quantize the face sums to zero.
 })
 // In the GLB the head axes are rotated relative to the face. Attach the
 // spectacles in bind world space, then preserve the solved transform.
 const world=new T.Group(),head=copy.getObjectByName('Head')
 world.add(copy);world.updateMatrixWorld(true)
 const glasses=new T.Group()
 const rim=m.light(new T.MeshStandardMaterial({color:0x503517,metalness:.796,roughness:.21}))
 const lens=m.light(new T.MeshStandardMaterial({color:0xb5c3d0,opacity:.136,transparent:true,roughness:.132,metalness:.366,depthWrite:false}))
 const piece=(g,x,y,z,mat=rim)=>{
   const o=new T.Mesh(g,mat)
   o.position.set(x,y,z);glasses.add(o)
   return o
 }
 for(let s of [-1,1]){
   const x=s*.052
   piece(new T.TorusGeometry(.042,.0029,6,32),x,1.669,.157).rotation.y=s*.202
   piece(new T.CircleGeometry(.041,34),x,1.669,.157,lens).rotation.y=s*.202
   piece(new T.CylinderGeometry(.0023,.0026,.143,7),s*.112,1.674,.078).rotation.set(1.538,-s*.287,0,'YXZ')
 }
 piece(new T.TorusGeometry(.0145,.0026,6,15,Math.PI),0,1.673,.167)
 world.add(glasses);head.attach(glasses)
 copy.removeFromParent()
 return copy
}
// The commis wears a close-fitting linen cap, a dark wrap apron and
// a charcoal neckerchief. Remap her silhouette in the original bind space.
export function commis(source){
 const copy=clone(source)
 copy.traverse(o=>{
    if(!o.isSkinnedMesh)return
    o.material=o.material.clone()
    o.geometry=o.geometry.clone()
    const a=o.geometry.attributes.position
    const p=new T.BufferAttribute(new Float32Array(a.count*3),3)
    for(let i=0;i<a.count;i++){
       let x=a.getX(i),y=(a.getY(i)+1)*.875,z=a.getZ(i)
       const waist=smooth(.551,.714,y)*(1-smooth(1.111,1.34,y))*(1-smooth(.17,.35,Math.abs(x)))
       const cheek=smooth(1.317,1.428,y)*(1-smooth(1.512,1.564,y))
       const cap=smooth(1.523,1.627,y)
       x*=1+.132*waist+.059*cheek-.123*cap
       z*=1+.143*waist-.099*cap
       x+=.037*cap
       if(y>1.526)y=1.526+(y-1.526)*.548
       p.setXYZ(i,x,y/.875-1,z)
    }
    o.geometry.setAttribute('position',p)
 })
 return copy
}
// Blink timing differs across the four cooks. Work in the original
// character coordinates so lashes and cheek colour follow the skinned head.
export function tailoring(mat,time,role){
 const woman=role===1||role===3
 mat.customProgramCacheKey=()=>'uniform-'+role
 mat.onBeforeCompile=s=>{
   s.uniforms.kitchenClock=time
   s.vertexShader='varying vec3 vTailor;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vTailor=(position+vec3(0.,1.,0.))*${woman?'.875':'1.'};`)
   s.fragmentShader='varying vec3 vTailor;uniform float kitchenClock;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float h=vTailor.y,front=vTailor.z;
    vec3 dye=diffuseColor.rgb;
    float vL=dot(dye,vec3(.39,.53,.08));
    ${role===2?`
       float beard=smoothstep(1.465,1.514,h)*(1.-smoothstep(1.751,1.811,h))*(1.-smoothstep(.23,.49,dye.r));
       float salt=clamp(.113+vL*3.26,.018,.667);
       dye=mix(dye,vec3(.946,.839,.738)*salt,beard*.849);
       if(h<1.014&&h>.407&&abs(vTailor.x)<.295&&dye.r>dye.b*1.441)dye=vec3(.14,.228,.31)*(.038+vL);
       if(h>1.326&&h<1.51&&dye.r>dye.g*2.327)dye=vec3(.114,.358,.247)*vL;
    `:`if(h<1.014&&h>.407&&abs(vTailor.x)<.292&&dye.r>dye.b*2.487)dye=vec3(.733,.049,.034)*vL;`}
    ${role===3?`
       float flesh=smoothstep(.043,.164,dye.r-dye.b);
       if(h>1.51&&vL>.194){
          float band=1.-smoothstep(.008,.01,abs(h-1.577));
          dye*=mix(vec3(.912,.926,1.),vec3(.044,.082,.118),band);
       }
       if(h>1.301&&h<1.558&&vL<.185)dye*=vec3(.389,.451,.529);
       if(h<1.025&&h>.423&&abs(vTailor.x)<.247&&vL<.098){
          float apron=1.-smoothstep(.019,.092,vL);
          float weave=.892+.097*cos(224.*vTailor.x+11.*h)+.045*cos(h*525.);
          dye=mix(dye,vec3(.171,.287,.385)*(.143+vL)*weave,apron);
       }
       dye*=mix(vec3(1.),vec3(.729,.549,.361),flesh);
    `:''}
    vec2 pt=vec2(abs(vTailor.x),h);
    vec2 eye=(pt-vec2(${woman?'.038,1.443':role===2?'.05,1.677':'.046,1.677'}))/vec2(${woman?'.027,.019':'.023,.02'});
    if(front>${woman?'.084':'.075'}&&length(eye)<1.22){
       float t=kitchenClock+${[.443,2.364,1.562,4.281][role]};
       float blink=sin(t*1.059+.462*sin(t*1.743));
       float eyelid=smoothstep(.992,1.,blink);
       float p=eye.y+.072*eye.x;
       float edge=1.-1.88*eyelid+.174*eye.x*eye.x;
       float cover=(1.-smoothstep(.867,1.167,length(eye)))*smoothstep(edge-.074,edge+.051,p);
       vec3 skin=${woman?'vec3(.879,.432,.269)':'vec3(.757,.311,.176)'};
       dye=mix(dye,skin*(.867+.213*p),cover);
       dye=mix(dye,vec3(.066,.021,.017),cover*(1.-smoothstep(.008,.227,abs(p-edge))));
    }
    // Warm, subtly crosswoven cotton on the double-breasted coats.
    vec2 cloth=vec2(vTailor.x+.513*front,h-.33*front);
    vec2 fibre=cloth*vec2(2977.,4329.);
    float weave=dot(vec2(.011,.018),cos(fibre)*(1.-smoothstep(vec2(.8),vec2(3.1),fwidth(fibre))));
    float linen=smoothstep(.191,.632,vL)*(1.-smoothstep(.036,.136,abs(dye.r-dye.b)));
    dye*=mix(vec3(1.),vec3(1.015,1.,.93)*(1.+weave),linen);
    diffuseColor.rgb=dye;
   `)
 }
}
