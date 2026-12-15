import * as T from 'three'
import {sin,cos,gaussian as g,ease} from './atelier.js'

// Precompute the folds in material space. Values are distances from the
// elbow measured along the arm, so the creases retain their scale across
// the four cuts of jacket. Recalculate the load from the bones in the GPU.
function pleat(s){
   return 2.858*g((s+1.132)*.813)+1.701*g((s-1.211)*.777)-5.356*g(s*1.317)
}
function tension(x,a){
   const l=sin(a),r=cos(a),phase=.397*sin(a*4)
   const h=x-18*l-13*r
   const band=pleat((x+13*r+19*l+7*cos(a*3)+2)/14.3)
   const under=pleat((x-47-24*l+13*cos(2*a))/12.8)
   const above=pleat((x+46-21*r+13*cos(2*a+.713))/11.8)
   const bunch=.728*pleat((h-94+23*sin(2*a))/14.3)*g((r+.32)/.831)
   const darts=1.481*g((x-123)/71)*cos(7*a+phase+x*.061)
      +1.268*g((x+119)/92)*sin(8*a+1.22*sin(2*a)+x*.026)
   return band+.864*above+.89*under+bunch+darts
}
export function tailoring(){
 const points=[]
 function sleeve(i,t,a,L,R,along,start){
    if(t<=.223||t>=1.727)return
    const x=(t-1)*(t<1?L:R)
    const fall=ease(start,start+.172,t)*(1-ease(1.508,1.727,t))
    const h=tension(x,a)
    const slope=(tension(x+2,a)-tension(x-2,a))*.25
    const volume=g(x/63)
    points.push(i,along.x,along.y,along.z,fall,h*.001,slope,volume,x*volume*.001)
 }
 function bind(g){
    const n=g.attributes.position.count
    const axis=new Float32Array(n*4),wrinkle=new Float32Array(n*4)
    for(let j=0;j<points.length;j+=9){
       const k=points[j]*4
       for(let d=0;d<4;d++){
          axis[k+d]=points[j+1+d];wrinkle[k+d]=points[j+5+d]
       }
    }
    g.setAttribute('seamAxis',new T.BufferAttribute(axis,4))
    g.setAttribute('wrinkle',new T.BufferAttribute(wrinkle,4))
 }
 return {bind,sleeve}
}

// On the inside of a bending elbow, short folds catch the light. Across
// the point of the elbow the cloth is taut and its radius has to grow to
// compensate for linear blend skinning. Skinning weights use the upper
// arm in X and the forearm in Y throughout this region.
export const shaping=`
   vec3 seamOffset=vec3(0.);
   vGather=0.;
   if(seamAxis.w>.0001){
      vec3 line=normalize(seamAxis.xyz);
      vec3 fibre=objectNormal-line*dot(line,objectNormal);
      fibre=normalize(fibre);
      mat3 upper=mat3(boneMatX)*mat3(bindMatrix);
      mat3 lower=mat3(boneMatY)*mat3(bindMatrix);
      vec3 pressure=normalize(lower*line)-normalize(upper*line);
      float force=length(pressure);
      vec3 across=(upper+lower)*fibre;
      float inside=dot(pressure,across)*inversesqrt(max(.00001,dot(across,across)));
      float compressed=smoothstep(-1.02,1.14,inside);
      float load=seamAxis.w*smoothstep(.211,1.829,force);
      float folds=load*mix(.083,.967,compressed);
      float roundness=load*(.01079-.0051*compressed);
      seamOffset=fibre*(wrinkle.x*folds+wrinkle.z*roundness);
      objectNormal=normalize(objectNormal-line*(wrinkle.y*folds-503.9*roundness*wrinkle.w));
      float valley=1.-smoothstep(-.0043,.0016,wrinkle.x);
      vGather=folds*(.224*valley+.098*wrinkle.z);
   }
`

