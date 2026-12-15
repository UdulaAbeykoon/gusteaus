import * as T from 'three'
import {flambé} from './crepes.js'
import {ease} from '../../run.js'

// A seamless turbulence field shared between the two burners. Hardware
// trilinear interpolation provides smooth advection without a feedback
// buffer, so the shape is stable across frame rates and camera cuts.
let gas
function curl(){
 if(gas)return gas
 const n=44
 const values=new Uint8Array(n**3*4)
 let r=396291
 for(let i=0;i<values.length;i++){
    r^=r<<13;r^=r>>>17;r^=r<<5
    values[i]=r>>>24
 }
 const tex=new T.Data3DTexture(values,n,n,n)
 tex.format=T.RGBAFormat
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return gas=tex
}
// Integrate the emission in a volume above the liquid. The root of
// each flame follows the annulus of orange sauce. Cooler, intermittent
// plumes taper as the rising flow curls toward the centre of the pan.
export function ignition(parent){
 const s={time:{value:0},field:{value:curl()},heat:{value:0},draft:{value:0}}
 const mat=new T.ShaderMaterial({
    uniforms:s,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
       varying vec3 eye,frag;
       void main(){
         eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
         frag=position;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
    fragmentShader:`
       uniform float time,heat,draft;
       uniform highp sampler3D field;
       varying vec3 eye,frag;
       vec3 emission(vec3 p){
          if(p.y<.0||p.y>.51)return vec3(0.);
          float height=.341*heat;
          float h=p.y/max(.007,height);
          if(h>1.54)return vec3(0.);
          float flow=time*.777;
          // A lateral pull sends the flare over the opposite edge.
          p.x+=p.y*(draft*.319+.018)-.021*sin(28.*p.y-flow*9.);
          p.z+=.024*h*sin(17.*time-29.6*p.y);
          vec3 coord=vec3(p.x,p.y*.449-flow*.713,p.z)*.436;
          vec4 a=texture(field,coord+vec3(0.,.0,.057*time));
          vec4 b=texture(field,coord*2.117-vec3(.085*time,.091*time,.0));
          vec4 c=texture(field,coord*4.041+vec3(0.,-.139*time,.0));
          vec4 n=(a-.5)+.501*(b-.5)+.203*(c-.5);
          vec2 v=p.xz+(.044+.112*h)*n.xy;
          v+=.017*vec2(sin(p.z*36.+h*11.+time*8.33),cos(p.x*24.-h*5.1+time*10.46));
          float r=length(v);
          float jet=exp(-h*.892);
          float spread=.082*jet+.013*h;
          float lateral=abs(r-spread)/(.034+.017*jet);
          float heightMap=h+.427*lateral+.33*n.w-.546*n.z;
          float streak=sin(3.1*atan(v.x,v.y)+4.3*n.y+4.*time-5.*h);
          heightMap+=.147*streak;
          float source=smoothstep(0.,.016,p.y)*(1.-smoothstep(.139,.173,r));
          float surface=1.-smoothstep(.745,.944,heightMap);
          float filaments=smoothstep(.027,.293,n.z+.079+n.x*.141);
          float glow=surface*(.047+.953*filaments)*source;
          float wisp=1.-smoothstep(.018,.109,abs(heightMap-.784));
          glow+=.487*wisp*source*smoothstep(-.19,.294,n.z);
          float foot=exp(-abs(r-.085)*62.51)*(1.-smoothstep(.002,.123,p.y))*source;
          vec3 base=vec3(.034,.572,5.919)*(.34+.66*filaments);
          vec3 colour=mix(vec3(7.53,1.326,.087),vec3(1.87,.143,.011),smoothstep(.358,1.13,h));
          colour=mix(vec3(.246,.281,1.912),colour,smoothstep(.036,.117,p.y-.078*n.w));
          colour+=vec3(2.16,1.312,.156)*filaments*surface*smoothstep(.041,.087,p.y);
          return glow*colour+1.34*base*foot;
       }
       void main(){
          vec3 ray=normalize(frag-eye);
          vec3 side=sign(ray)*vec3(.212,.257,.212);
          vec3 len=(side-frag)/(ray+1.e-8);
          float dz=max(0.,min(min(len.x,len.y),len.z))/28.;
          vec3 start=frag+vec3(0.,.257,0.);
          float seed=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          vec3 lit=vec3(0.);
          for(int i=0;i<28;i++)lit+=emission(start+ray*dz*(float(i)+seed));
          gl_FragColor=vec4(lit*(dz*2.187),smoothstep(.0,.231,heat));
       }`
 })
 const box=new T.Mesh(new T.BoxGeometry(.424,.514,.424),mat)
 box.name='Flambée'
 parent.add(box);box.visible=false;box.renderOrder=3
 return (t,tilt,pan)=>{
    const power=t>=0?flambé(t):0
    box.visible=power>.002
    if(!box.visible)return
    s.time.value=t;s.heat.value=power;s.draft.value=tilt
    box.position.copy(pan.position)
    box.position.y+=.277
    box.position.x-=tilt*.0202
 }
}

