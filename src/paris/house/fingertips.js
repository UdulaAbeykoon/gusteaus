import {receiveGrip} from './cradle.js'
// All distances in the grip atlas are millimetres. After mesh compression
// the node still contains the transform back into this wrist space.
const declarations=`
varying vec3 handPoint;
uniform vec4 jointsOfHand[35];
float foldAt(vec3 p,vec4 center,vec3 axis,float pixel){
 vec3 q=p-center.xyz;
 float d2=dot(q,q)/(center.w*center.w);
 float face=1.-smoothstep(1.02,1.84,d2);
 float h=dot(q,axis)+.27*sin(1.22*p.y+.641*p.z)+.013*dot(q,q);
 float hinge=min(abs(h-1.321),abs(h+1.422));
 float blur=.171+pixel*.57;
 float line=1.-smoothstep(0.,blur+.182,abs(h));
 float secondary=1.-smoothstep(0.,blur+.153,hinge);
 return face*(line+.535*secondary)*(.187/(blur+.016));
}
`
const detail=`
 float nail=0.,cuticle=0.,cream=0.,knuckle=0.,ridge=0.,wrinkle=0.;
 vec3 p=handPoint;
 float pixel=max(length(dFdx(p)),length(dFdy(p)));
 float fade=1.-smoothstep(.62,2.186,pixel);
 if(fade>.001){
    for(int j=0;j<35;j+=7){
       vec4 c=jointsOfHand[j];
       vec3 q=(p-c.xyz)/c.w;
       vec3 axis=jointsOfHand[j+1].xyz,up=jointsOfHand[j+2].xyz;
       float f=dot(q,axis),x=dot(q,cross(axis,up)),z=dot(q,up);
       if(dot(q,q)<2.67&&z>.381){
          float pad=smoothstep(.425,.667,z);
          float shape=length(vec2(x/.716,f/.9))-.091*abs(x*f);
          float w=.027+pixel/c.w*.66;
          float plate=pad*(1.-smoothstep(.944-w,.944+w,shape));
          nail=max(nail,plate);
          cream=max(cream,plate*smoothstep(.533-w,.626+w,f+.16*x*x));
          float fold=1.-smoothstep(.008,w+.077,abs(shape-1.014));
          cuticle=max(cuticle,pad*fold*(1.-smoothstep(.388,.777,f)));
          ridge+=plate*sin(33.7*x+2.5*f)*fade;
       }
       for(int k=3;k<=5;k+=2){
          vec4 hinge=jointsOfHand[j+k];
          vec3 d=p-hinge.xyz;
          float dist=dot(d,d)/(hinge.w*hinge.w);
          if(dist<2.45){
             knuckle=max(knuckle,1.-smoothstep(.911,2.45,dist));
             wrinkle=max(wrinkle,foldAt(p,hinge,jointsOfHand[j+k+1].xyz,pixel));
          }
       }
    }
 }
 float fine=.385*sin(dot(p,vec3(4.32,-3.71,8.21))+.608*cos(2.99*p.z))+.26*cos(8.46*p.x-5.71*p.z)+.284*sin(5.793*p.y+4.306*p.x);
 float small=1.-smoothstep(.29,.86,pixel);
 float lip=.46+.54*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
 diffuseColor.rgb*=1.+.022*fine*small;
 diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.895,.924),knuckle*fade);
 vec3 tinted=diffuseColor.rgb*vec3(1.074,1.283,1.331)+vec3(.021,.016,.021);
 tinted=mix(tinted,vec3(.91,.643,.497),.51*cream);
 diffuseColor.rgb=mix(diffuseColor.rgb,tinted,nail*fade);
 diffuseColor.rgb*=1.-fade*(.218*cuticle+.237*wrinkle);
 float height=(.000261*nail-.000127*cuticle-.000093*wrinkle)*fade+(.000008*ridge+.000012*fine)*small;
 vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
 vec3 rx=cross(dy,normal),ry=cross(normal,dx);
 float det=dot(dx,rx);
 vec3 slope=sign(det)*(rx*dFdx(height)+ry*dFdy(height))/max(abs(det),1.e-10);
 normal=normalize(normal-slope*inversesqrt(1.+dot(slope,slope)*1.52));
 roughnessFactor=mix(roughnessFactor,.326,nail*fade);
 totalEmissiveRadiance+=diffuseColor.rgb*lip*.084;
`
export function fingertips(m,mesh,skin,mode,hold=false){
 const data=mesh.userData.palm
 if(data?.length!==140)return skin
 const polished=skin.clone()
 mesh.updateMatrix()
 const basis=mesh.matrix.clone()
 polished.customProgramCacheKey=()=>'mains'
 polished.onBeforeCompile=sh=>{
    sh.uniforms.jointsOfHand={value:new Float32Array(data)}
    sh.uniforms.wrist={value:basis}
    sh.vertexShader='uniform mat4 wrist;varying vec3 handPoint;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     handPoint=1000.*(wrist*vec4(position,1.)).xyz;
    `)
    sh.fragmentShader=declarations+sh.fragmentShader.replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     {${detail}}
    `)
 }
 if(hold){
    polished.customProgramCacheKey=()=>'mains-clasp'
    polished.onBeforeCompile=receiveGrip(mesh,polished.onBeforeCompile)
 }
 return m.light(polished,mode)
}
