import * as T from 'three'
import {random} from '../map.js'
import {embers,ovenStone} from './four.js'
import {warmer,bouillon} from './mise.js'
import {controls} from '../cuisine/flames.js'
import {fireplace} from './layout.js'
import {half,tau} from './workshop.js'

// Density, drift and breakup have independent channels. Sampling the volume
// in world metres keeps a consistent scale across all firebox viewing angles.
function noiseVolume(rng){
 const n=48,data=new Uint8Array(4*n*n*n)
 for(let j=0;j<data.length;j++)data[j]=Math.floor(256*rng())
 const tex=new T.Data3DTexture(data,n,n,n)
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
 tex.needsUpdate=true
 return tex
}
function hearth(k,noise,rng){
 const {m,group}=k
 const {z}=fireplace
 ovenStone(k,noise)
 embers(k,noise)
 const volume=new T.Mesh(new T.BoxGeometry(.455,1.017,2.314),new T.ShaderMaterial({
  transparent:true,depthWrite:false,premultipliedAlpha:true,
  uniforms:{seconds:m.time,flow:{value:noise}},
  vertexShader:`
   varying vec3 origin;
   varying vec3 entry;
   void main(){
     origin=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
     entry=position;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   precision highp sampler3D;
   uniform sampler3D flow;
   uniform float seconds;
   varying vec3 origin;
   varying vec3 entry;
   vec4 sampleField(vec3 p){return texture(flow,p*(1./48.));}
   void main(){
     vec3 d=normalize(entry-origin);
     vec3 b=vec3(.2275,.5085,1.157);
     vec3 span=(sign(d)*b-entry)/(d+vec3(.0000001));
     float lengthInBox=max(0.,min(min(span.x,span.y),span.z));
     int steps=length(origin)<2.7?30:16;
     float stride=lengthInBox/float(steps);
     float t=seconds;
     vec3 sum=vec3(0.);
     float trans=1.;
     for(int i=0;i<30;i++){
       if(i>=steps)break;
       vec3 cell=entry+d*stride*(float(i)+.5);
       float h=cell.y+b.y;
       vec3 p=vec3(cell.x,h,cell.z);
       vec3 c=p*vec3(8.1,4.73,10.2)+vec3(0.,-t*3.65,.19*t);
       vec4 wind=sampleField(vec3(c.x,.72*c.y,c.z)*.891);
       c.x+=(wind.g-.5)*1.111;
       c.z+=(wind.b-.5)*(1.451+2.24*h)-.151*sin(7.1*t-16.68*h);
       vec4 eddy=sampleField(2.218*c+vec3(.61*t,-2.161*t,0.));
       c.z+=(eddy.g-.5)*.854;
       float turbulence=wind.r*.429+eddy.a*.327
        +sampleField(3.734*c+vec3(.37*t,-6.61*t,.571*t)).r*.181+sampleField(8.61*c-t*5.5).b*.093;
       float endcap=smoothstep(.0,.16,b.z-abs(cell.z));
       float fold=.061*sin(13.1*p.z+wind.a*2.24)+.036*sin(29.*p.z+2.86*eddy.b+6.4*h);
       float strip=1.-smoothstep(.026,.164,abs(p.x+.068+fold+(.537-wind.g)*h*.334));
       float column=strip*endcap*(1.-smoothstep(.356,1.09,h));
       float seed=.583+.143*cos((p.z+(.5-wind.b)*h*.307)*23.58+wind.a*2.837+t*1.378)
           +.127*sin(12.86*p.z+.884*t)+.065*cos(4.76*p.z+t*.674);
       float heat=max(0.,column*(seed+2.348*(turbulence-.517)-.727*h)-.169);
       float gas=smoothstep(.034,.492,heat);
       float absorb=1.-exp(-stride*gas*(4.87+heat*11.214));
       vec3 light=mix(vec3(1.17,.024,.017),vec3(4.688,.732,.053),smoothstep(.149,.678,heat));
       light=mix(light,vec3(8.294,3.264,.887),smoothstep(.41,.914,heat));
       light+=vec3(.137,.262,.557)*(1.-smoothstep(.041,.185,h));
       float ash=.377*smoothstep(.41,.96,h)*column*smoothstep(.266,.829,turbulence);
       sum+=trans*(absorb*light+stride*ash*vec3(.61,.32,.15));
       trans*=1.-min(1.,absorb+ash*stride);
       if(trans<.015)break;
     }
     gl_FragColor=vec4(sum,1.-trans);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`
 }))
 volume.name='Feu de bois';volume.position.set(6.293,1.457,z);volume.renderOrder=1
 group.add(volume)
 const sparks=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{seconds:m.time},
    vertexShader:`
      uniform float seconds;
      varying vec2 local;
      varying float heat;
      void main(){
         vec3 p=instanceMatrix[3].xyz;
         float id=float(gl_InstanceID);
         float f=fract(seconds*(1.22+.413*sin(id))+id*.623);
         float a=f*6.21+id;
         p.y+=f*(.627+.242*sin(id*41.84));
         p.x+=.076*sin(a)+.025*cos(id*13.77+f*12.21);
         p.z+=.086*sin(a+id*1.321);
         heat=(1.-smoothstep(.341,.993,f))*smoothstep(.01,.17,f);
         local=uv*2.-1.;
         vec4 eye=modelViewMatrix*vec4(p,1.);
         eye.xy+=position.xy*vec2(.006,.021)*(.852+.544*sin(id*7.));
         gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying float heat;
      varying vec2 local;
      void main(){
        float f=max(0.,1.-dot(local,local));
        gl_FragColor=vec4(8.77,2.442,.63,heat*f*f);
      }`
 }),46)
 sparks.name='Étincelles'
 for(let i=0;i<sparks.count;i++)sparks.setMatrixAt(i,new T.Matrix4().makeTranslation(6.198+rng()*.141,1.,z+2.107*(rng()-.5)))
 sparks.renderOrder=2;group.add(sparks)
}
function burners(k,rng){
 const {m,group}=k
 // Retain the dial index as the jet index. Shallow pans already have a
 // moving ring of their own, clipped to the underside of the pan.
 const locations=controls.map(s=>[s.X,s.h,s.Z,s.flat||s.shallow?0:s.r])
 k.power=Float32Array.from([...controls.map(s=>s.cold?0:1),1,1])
 locations.push([warmer.x,warmer.h+.025,warmer.z,warmer.r,warmer.height])
 locations.push([bouillon.x,bouillon.h+bouillon.grate-.016,bouillon.z,bouillon.r,bouillon.height])
 const geom=new T.CylinderGeometry(.069,1,1,7,5,false)
 const ring=new T.InstancedMesh(geom,new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{seconds:m.time,gas:{value:k.power}},
   vertexShader:`
     uniform float seconds,gas[${locations.length}];
     varying float flame;
     varying float heat;
     void main(){
        float id=float(gl_InstanceID),t=seconds;
        float jet=gas[gl_InstanceID/51];
        if(jet<.002||instanceMatrix[1].y<.00001){gl_Position=vec4(0.,0.,3.,1.);return;}
        bool simmer=id>=float(${(locations.length-1)*51});
        float u=sin(id*41.+5.2*t)+.541*cos(17.4*t+id)+.271*sin(37.7*t+5.173*id);
        vec3 p=position;
        flame=p.y+.5;
        p.y=flame*(.943+.238*u)*(simmer?.613:1.)*(.183+.817*jet);
        p.z+=flame*(1.379+.486*u)*(simmer?.528:1.)*(.617+.383*jet);
        p.x+=flame*.364*u;
        heat=(.728+.173*sin(8.1*t+id*.4))*(simmer?.48:1.)*sqrt(jet);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     varying float flame,heat;
     void main(){
       vec3 color=mix(vec3(.05,.344,4.91),vec3(.72,3.515,6.82),smoothstep(.04,.231,flame));
       color=mix(color,vec3(.031,.412,6.71),smoothstep(.28,.576,flame));
       color=mix(color,vec3(4.92,.43,.071),smoothstep(.766,.971,flame)*.721);
       gl_FragColor=vec4(color,(1.-smoothstep(.223,1.,flame))*heat);
     }`
 }),locations.length*51)
 ring.name='Flammes bleues'
 const o=new T.Object3D()
 let i=0
 for(const [x,y,z,r] of locations){
    for(let j=0;j<51;j++){
      const a=tau*j/51
      o.position.set(x+Math.sin(a)*r*.929,y-.002,z+Math.cos(a)*r*.929)
      o.scale.set(.0088,r?.032+.015*rng():0,.0098)
      o.rotation.y=a;o.updateMatrix();ring.setMatrixAt(i++,o.matrix)
    }

 }
 ring.renderOrder=1;group.add(ring)
}
export function heat(k){
 const rng=random(87392597)
 hearth(k,noiseVolume(rng),rng)
 burners(k,rng)
}
