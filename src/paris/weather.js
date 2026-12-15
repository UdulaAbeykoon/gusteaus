import * as T from 'three'
import {seine,berth} from './seine.js'
import {cabin} from './mooring.js'
import {riverMeshes} from './ripples.js'
import {random} from './map.js'
import {texture,halo} from './materials.js'
import {vapour} from './air.js'
import {spindrift} from './spindrift.js'
export function weather(scene,map){
 const rng=random(93)
 const bytes=new Uint8Array(256*256*4)
 for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(rng()*256)
 const noise=new T.DataTexture(bytes,256,256)
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true
 const uniforms={time:{value:0},night:{value:1},noiseTex:{value:noise},breath:{value:new T.Vector4()}}
 const bowls=vapour(scene,map,noise,uniforms)
 const noiseCode=`
 uniform sampler2D noiseTex;
 uniform float time;
 uniform float night;
 float noise(vec2 x){
   vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
   return texture2D(noiseTex,(i+f+.5)/256.).r;
 }
 float skyfractal(vec2 p){
  float v=0.;float a=.54;
  for(int i=0;i<6;i++){
    v+=a*noise(p);p=mat2(1.73,-1.17,1.17,1.73)*p+3.11;a*=.486;
  }
  return v;
 }`
 const skyMaterial=new T.ShaderMaterial({
   uniforms,side:T.BackSide,depthWrite:false,
   vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
   fragmentShader:noiseCode+`
   varying vec3 dir;
   void main(){
    vec3 ray=normalize(dir);
    float h=max(ray.y,.001);
    vec3 lightDir=normalize(mix(vec3(-.54,.132,-1.),vec3(.212,.365,-1.),night));
    float r=length(ray-lightDir);
    float horizon=exp(-h*5.);
    vec3 air=mix(vec3(.066,.104,.24),vec3(.0014,.0048,.024),night);
    vec3 mist=mix(vec3(1.49,.426,.18),vec3(.039,.078,.193),night);
    vec3 cap=mix(vec3(.198,.157,.32),vec3(.0013,.009,.037),night);
    vec3 base=mix(air,cap,exp(-h*2.46));
    base=mix(base,mist,exp(-h*10.52));
    base+=vec3(1.,.35,.136)*(1.-night)*exp(-r*2.6)*2.;
    vec2 skyuv=ray.xz/(h+.12);
    vec2 staruv=ray.xy/(abs(ray.z)+1.2)*463.;
    vec2 cell=floor(staruv);
    float radius=length(fract(staruv)-.5);
    vec4 seed=texture2D(noiseTex,(cell+.5)/256.);
    float stars=step(.983,seed.x)*(1.-smoothstep(.01,.19+.14*seed.y,radius))*(.6+.4*sin(430.*seed.b+time*.64));
    base+=vec3(.372,.428,.549)*stars*night*smoothstep(.027,.295,h);
    vec2 pos=skyuv*3.21+vec2(time*.0167,1.43);
    float fine=skyfractal(pos*2.13);
    float cl=skyfractal(pos+fine*.71);
    float f=smoothstep(.563,.795,cl)*smoothstep(.01,.145,h);
    vec3 silver=mix(vec3(1.1,.57,.31),vec3(.039,.072,.171),night);
    vec3 cloud=mix(air*1.8,silver,smoothstep(.24,.72,fine)*.94+cl*.068);
    cloud+=silver*exp(-r*4.)*1.1;
    float size=mix(.041,.0253,night);
    float phase=1.-smoothstep(size-.0015,size+.001,r);
    float moon=skyfractal(ray.xy*121.);
    vec3 tint=mix(vec3(1.17,.65,.29),vec3(.259,.486,.953),night);
    base+=tint*(.921*exp(-r*39.)+.114*exp(-r*16.));
    base=mix(base,tint*(.913+1.86*moon),phase);
    base=mix(base,cloud,f*.83);
    if(ray.y<0.){
       vec3 cityFog=mix(vec3(1.,.515,.262),vec3(.0844,.138,.309),night);
       cityFog=mix(cityFog,vec3(.03689,.063,.184),night*smoothstep(39.,211.,cameraPosition.y));
       base=mix(mist,cityFog,smoothstep(0.,.07,-ray.y));
    }
    gl_FragColor=vec4(base,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const sphere=new T.Mesh(new T.SphereGeometry(800,36,20),skyMaterial)
 // Opaque walls and rooftops reject the sky at depth 1 before paying for
 // clouds and stars, especially when the player is inside the kitchen.
 sphere.frustumCulled=false;sphere.renderOrder=200;scene.add(sphere)
 const rivers=riverMeshes(scene,uniforms)
 const env=texture(1024,512,(ctx,w,h)=>{
   const grad=ctx.createLinearGradient(0,0,0,h)
   for(const [v,c] of [[0,'#344e7e'],[.32,'#98b9ff'],[.47,'#b9ccf3'],[.54,'#435179'],[.69,'#374768'],[1,'#252643']])grad.addColorStop(v,c)
   ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
   for(let j=0;j<29;j++){
     const x=36*j,y=145+Math.floor(114*rng())
     ctx.fillStyle='#382f42';ctx.fillRect(x,y,35,156)
     for(let f=0;f<4;f++)for(let q=0;q<2;q++){
       ctx.fillStyle=rng()>.36?'#ffba72':'#39283a';ctx.fillRect(x+q*15+4,y+13+24*f,10,16)
     }
   }
   ctx.fillStyle='#ffecca';ctx.fillRect(118,137,39,68);ctx.fillRect(826,106,53,70)
 })
 env.mapping=T.EquirectangularReflectionMapping
 scene.environment=env;scene.environmentIntensity=.475
 const geometry=new T.BufferGeometry()
 const coords=new Float32Array(3*1850)
 for(let j=0;j<coords.length;j++)coords[j]=(rng()-.5)*32
 geometry.setAttribute('position',new T.BufferAttribute(coords,3))
 const flakes=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{...uniforms,sz:{value:800},dotMap:{value:halo()},center:{value:new T.Vector3()}},
    vertexShader:`uniform float sz,time;uniform vec3 center; varying float a;
    void main(){
      vec3 p=position;
      p.x+=time*.36+.18*sin(time+p.y);p.y-=time*(.65+.31*sin(p.z));p.z+=time*.19;
      p=mod(p-center+16.,32.)-16.;
      vec4 v=viewMatrix*vec4(p+center,1.);
      vec3 w=p+center;
      if(abs(w.x-${berth.x})<${cabin.w*.5+.171}&&abs(w.z-(${berth.z}))<${cabin.d*.5+.114}&&w.y>-${1-berth.y}&&w.y<${berth.y+cabin.h}){gl_Position=vec4(0.,0.,3.,1.);a=0.;return;}
      if(w.x>-27.57&&w.x<7.59&&abs(w.z)<6.9&&w.y>15.98&&w.y<22.48){gl_Position=vec4(0.,0.,3.,1.);a=0.;return;}
      a=(1.-smoothstep(12.,16.,length(p)))*smoothstep(0.,1.6,-v.z);
      gl_PointSize=clamp(sz*.045/max(1.,-v.z),1.,12.);
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader:`uniform sampler2D dotMap;varying float a;void main(){gl_FragColor=vec4(.84,.90,1.,.81*a*texture2D(dotMap,gl_PointCoord).a);}`
 }))
 flakes.frustumCulled=false;scene.add(flakes)
 const update=(cam,t,night,size,inside)=>{
   uniforms.time.value=t;uniforms.night.value=night
   sphere.position.copy(cam.position)
   flakes.material.uniforms.center.value.copy(cam.position)
   flakes.material.uniforms.sz.value=size
   flakes.visible=true
 }
 const snout=new T.Vector3()
 update.aroma=(pip,r)=>{
    const flow=uniforms.breath.value
    if(r.atDish<.002||r.bend+r.taste<.002){flow.w=0;return}
    pip.nose(snout)
    flow.set(snout.x,snout.y,snout.z,Math.min(1.,r.bend+.48*r.taste))
 }
 update.bowls=bowls
 update.rivers=rivers
 update.trail=spindrift(scene,noise)
 return update
}
