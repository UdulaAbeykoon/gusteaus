import * as T from 'three'
import {clamp,ease,mix} from '../run.js'
import {random} from './map.js'
import {sheetAt} from './track.js'

// Flecks of ice pick up part of the velocity of a passing foot. The rest
// of that impulse throws them out across the metal. Integrate the particles
// in world space so they do not follow a subsequent jump or camera turn.
export function spindrift(scene,noise){
 const slots=896,rng=random(1834)
 const pos=new Float32Array(3*slots),vel=new Float32Array(3*slots)
 const data=new Float32Array(4*slots),ttl=new Float32Array(slots)
 const g=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(2,2)
 g.index=plane.index;g.setAttribute('position',plane.attributes.position)
 for(const [label,a,stride] of [['pivot',pos,3],['velocity',vel,3],['phase',data,4]]){
   g.setAttribute(label,new T.InstancedBufferAttribute(a,stride).setUsage(T.DynamicDrawUsage))
 }
 const uniforms={noiseMap:{value:noise},motion:{value:new T.Vector3()},exposure:{value:.0051},height:{value:900}}
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec3 pivot,velocity;
   attribute vec4 phase;
   uniform vec3 motion;
   uniform float exposure,height;
   varying vec2 st;
   varying vec3 state;
   varying float gain;
   void main(){
     if(phase.x<=.0){gl_Position=vec4(0.,0.,2.,1.);return;}
     vec4 v=viewMatrix*vec4(pivot,1.);
     vec3 u=mat3(viewMatrix)*(velocity-motion);
     vec2 dir=u.xy-u.z*v.xy/min(-.071,v.z);
     float speed=length(dir);
     vec2 axis=speed>.002?dir/speed:vec2(0.,1.);
     vec2 tangent=vec2(axis.y,-axis.x);
     // Integrate a short shutter interval. Conserve energy as the tip
     // stretches and keep subpixel snow grains stable on mobile screens.
     float r=phase.y;
     float size=max(r,-.86*v.z/height);
     float run=min(.013,exposure*speed)*mix(.59,.16,phase.z);
     float radius=mix(size,r*(1.7-phase.x),phase.z);
     gain=min(1.,pow(r/size,2.))*sqrt(radius/(radius+run));
     gain*=smoothstep(.045,.222,-v.z);
     v.xy+=axis*position.y*(radius+run)+tangent*position.x*radius;
     gl_Position=projectionMatrix*v;
     st=position.xy;
     state=phase.xzw;
   }`,
  fragmentShader:`
   uniform sampler2D noiseMap;
   varying vec2 st;
   varying vec3 state;
   varying float gain;
   void main(){
     float r=dot(st,st);
     if(r>1.)discard;
     float fade=smoothstep(.02,.67,state.x);
     float n=texture2D(noiseMap,(st*2.53+state.z*214.+state.x)/256.).r;
     float shape=1.-smoothstep(.071,.97,r);
     vec3 ice=mix(vec3(.219,.291,.451),vec3(.811,1.04,1.305),state.z);
     vec3 powder=mix(vec3(.137,.192,.327),vec3(.445,.586,.949),n);
     float f=shape*shape*(.017+.182*n);
     gl_FragColor=vec4(mix(ice,powder,state.y),gain*fade*mix( .652*shape,f,state.y));
   }`
 })
 const batch=new T.Mesh(g,mat)
 batch.name='Snow and ice displaced by the paws'
 batch.frustumCulled=false;batch.renderOrder=6;batch.visible=false;scene.add(batch)
 const previous=new T.Vector3()
 let index=0,collect=0,land=0,count=0
 function emit(x,y,z,vx,vy,vz,time,powder,size){
   const i=index++%slots,p=3*i,q=4*i
   if(!ttl[i])count++
   pos[p]=x;pos[p+1]=y;pos[p+2]=z
   vel[p]=vx;vel[p+1]=vy;vel[p+2]=vz
   ttl[i]=time
   data[q]=1;data[q+1]=size;data[q+2]=+powder;data[q+3]=rng()
 }
 return (r,dt,h,hard,rig,strikes)=>{
   const p=r.pos,rail=r.rail
   if(hard){ttl.fill(0);data.fill(0);count=land=collect=0;previous.copy(p)}
   const drive=uniforms.motion.value.subVectors(p,previous).divideScalar(Math.max(.0001,dt)).clampLength(0,22)
   uniforms.exposure.value=clamp(dt*.33,.0023,.008)
   uniforms.height.value=h
   if(count){
     for(let i=0;i<slots;i++){
       if(!ttl[i])continue
       const a=3*i,j=4*i
       const life=ttl[i]
       ttl[i]=Math.max(0,life-dt)
       data[j]*=ttl[i]/life
       if(!ttl[i]){count--;continue}
       const factor=1-dt*(data[j+2]?4.3:1.74)
       vel[a]*=factor;vel[a+2]*=factor
       vel[a+1]-=dt*(data[j+2]?2.46:9.81)
       pos[a]+=vel[a]*dt;pos[a+1]+=vel[a+1]*dt;pos[a+2]+=vel[a+2]*dt
       if(rail&&pos[a+1]<p.y+.33){
          const level=sheetAt(rail,pos[a],pos[a+2])
          if(level!==null&&pos[a+1]<level-.006){ttl[i]=data[j]=0;count--}
       }
     }
   }
   const ice=rail?.kind==='chute'&&r.sliding
   const drift=r.supportBlock?.drift||rail?.kind==='canvas'
   const landing=r.ground&&!r.room&&(ice||drift)&&r.landing>land+.171
   const run=drift&&strikes.length&&r.ground&&r.speed>.58
   if(ice||landing||run){
     const speed=ease(1,11,r.speed),boom=landing?r.landing:0
     collect+=boom*93+(ice?dt*r.speed*218:run?strikes.length*(3+1.5*speed):0)
     const n=Math.floor(collect);collect-=n
     const paws=rig()
     for(let i=0;i<n;i++){
       const mark=run&&!landing&&!ice?strikes[i%strikes.length]:null
       const s=mark?mark.sign:rng()<.5?-1:1,side=s<0?'L':'R'
       const powder=rng()<(ice?.379:.32)&&(!mark||mark.depth>.004)
       const foot=paws[(ice&&rng()<.314?'Front':'Back')+'Paw'+side]
       const age=ice?dt*rng():0
       const kick=(ice?.37+.347*rng():.072+.233*rng())*(.46+.54*speed)
       const radial=(.108+rng()**1.36*(.543+.587*boom))*s
       const v=drive.z*kick+.264*(rng()-.5)
       const u=drive.x*kick+radial
       const loft=(powder?.186:.347)+rng()**1.2*(.831+.751*boom)
       const w=kick*drive.y+loft
       const x=(mark?mark.x:foot[0])+(u-drive.x)*age+.008*(rng()-.51)
       const z=(mark?mark.z:foot[2])+(v-drive.z)*age+.029*(rng()-.52)
       const y=rail?(sheetAt(rail,x,z)??p.y):p.y
       const size=powder?mix(ice?.018:.009,ice?.042:.033,rng()):.00035+.00167*rng()**2
       emit(x,y+.007+size*.279+age*loft,z,u,w,v,.094+.159*rng(),powder,size)
     }
   }
   land=r.landing;previous.copy(p)
   batch.visible=count>0;g.instanceCount=Math.min(slots,index)
   if(count)for(const name of ['pivot','velocity','phase'])g.attributes[name].needsUpdate=true
 }
}
