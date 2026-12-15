import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {berth,seine,canal,nearRiver} from './seine.js'
import {ease} from '../run.js'

// Deep-water dispersion for the long swells shared by the mesh and the
// normal field. Small cross waves are averaged over the pixel footprint.
const swells=`
uniform float time;
uniform float fetchWidth;
varying vec3 wp;
varying vec4 mirrorUv;
uniform mat4 textureMatrix;
vec3 longWave(vec2 p,vec2 k,float a){
   float d=dot(p,k)+time*sqrt(length(k)*9.81);
   return a*vec3(k*cos(d),sin(d));
}
vec3 waves(vec2 p){
   return fetchWidth*(longWave(p,vec2(.486,-.252),.0271)
                    +longWave(p,vec2(.633,.483),.0122)
                    +longWave(p,vec2(-.163,.952),.00692));
}`
const vertexShader=swells+`
void main(){
  vec4 here=modelMatrix*vec4(position,1.);
  wp=here.xyz;
  wp.y+=waves(wp.xz).z;
  mirrorUv=textureMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`

const fragmentShader=swells+`
uniform sampler2D noiseTex,tDiffuse;
uniform float night;
uniform float mirrorLight;
vec2 noisePair(vec2 p){
    vec2 lf=fract(p);
    return texture2D(noiseTex,(floor(p)+lf*lf*(3.-2.*lf)+.5)/256.).rg-.5;
}
vec2 wavelet(vec2 p,vec2 k,float a,float phase,float spread){
    float w=dot(k,p)+sqrt(9.81*length(k))*time+phase;
    return k*(a*cos(w)*(1.-smoothstep(.67,3.72,spread*length(k))));
}
vec2 current(vec2 p){
    vec2 drift=noisePair(p*.636+vec2(time*.361,-time*.129));
    vec2 tide=noisePair(p*1.13+drift*.72+vec2(time*.224,.071*time));
    vec2 meter=max(abs(dFdx(p)),abs(dFdy(p)));
    float spread=max(meter.x,meter.y);
    vec2 q=p+drift*.163;
    vec2 slope=waves(p).xy;
    slope+=wavelet(q,vec2(2.313,.737),.00456, 3.11*drift.x,spread);
    slope+=wavelet(q,vec2(1.102,4.423),.00217, 4.49*drift.y,spread);
    slope+=wavelet(q,vec2(-4.423,6.224),.00144, 2.32*tide.y,spread);
    slope+=wavelet(q,vec2(2.156,11.862),.00111, 2.61*tide.x,spread);
    slope+=wavelet(q,vec2(8.799,-13.151),.000383, 2.9*tide.y,spread);
    vec2 capillary=noisePair(1.315*q*vec2(4.37,8.34)+vec2(time*1.473,.54*time)+1.1*tide);
    capillary+=.66*noisePair(q*vec2(11.58,23.41)+vec2(2.71*time,-time)+1.84*tide);
    float detail=1.-smoothstep(.026,.229,spread);
    slope+=(.0155*drift+.0193*tide+.0371*capillary*detail);
    // At the mooring a small reflected wave leaves the hull and meets
    // its return from the masonry. The boat itself is stationary.
    vec2 delta=abs(q-vec2(${berth.x},${berth.z}));
    float da=length(vec2(max(delta.x-11.,0.),delta.y));
    float nearHull=1.-smoothstep(2.4,8.6,da);
    slope.y+=nearHull*.0253*detail*sin(da*18.5-time*4.3+tide.x*2.);
    slope.x+=nearHull*.019*cos(da*7.8-time*2.47);
    return slope*(.677+.323*fetchWidth);
}
vec3 broadSky(vec3 r,vec3 v,vec2 slope,float edge,float distanceToEye){
    vec3 moon=normalize(mix(vec3(-.54,.132,-1.),vec3(.185,.379,-1.),night));
    vec3 tint=mix(vec3(1.,.474,.171),vec3(.572,.756,1.),night);
    float alpha=max(r.y,0.);
    vec3 horizon=mix(vec3(.843,.382,.17),vec3(.079,.143,.272),night);
    vec3 sky=mix(vec3(.236,.124,.173),vec3(.0082,.023,.068),night);
    vec3 diffuse=mix(horizon,sky,1.-exp(-alpha*6.467));
    float disco=length(r-moon);
    diffuse+=tint*(1.514*exp(-disco*22.)+2.926*exp(-disco*disco*274.));
    float dx=abs(wp.x-(${seine.centre.toFixed(1)})),z=wp.z-(${seine.z.toFixed(1)});
    float fall=1.-smoothstep(11.37,28.33,dx);
    // Deep shadows underneath the arch and the road deck.
    float shade=mix(.91,.32,fall*(1.-smoothstep(34.,63.,abs(z))));
    vec2 coast=vec2(wp.x-.44*wp.z,wp.x+.548*wp.z);
    float across=abs(v.z);
    float side=mix(coast.y,wp.x,across)-slope.y*3.;
    float stride=13.07;
    if(fetchWidth<.9){
       stride=6.412;
       shade*=.793;
    }
    // A distant, out of focus light field also carries through when
    // real-time mirror captures are disabled on a slower GPU.
    float lanes=abs(fract((side-2.859)/stride+.5)-.5);
    float stripes=exp(-lanes*23.)*pow(clamp(.453+slope.y*8.43,0.,1.),3.);
    diffuse+=vec3(1.,.461,.168)*stripes*(.31+edge*.881);
    return diffuse*shade;
}
vec3 planar(vec3 view,vec3 bounce,vec3 env,float distanceToEye,float edge){
   if(mirrorLight<.001)return env;
   // Project an offset direction through the real reflected camera. The
   // intervening travel falls off at the edge of the water and at the hull.
   vec3 levelRay=vec3(-view.x,view.y,-view.z);
   vec3 d=bounce-levelRay;
   vec4 proj=textureMatrix*vec4(d.x,-d.z,d.y,0.);
   float shore=fetchWidth>.9?${seine.half}-abs(wp.z-(${seine.z.toFixed(1)})):10.-abs(wp.z-(${canal.toFixed(1)}));
   float hull=length(vec2(max(abs(wp.x-${berth.x})-11.,0.),wp.z-(${berth.z})))-2.431;
   float amount=mix(.129,.577,smoothstep(.03,3.9,min(shore,hull)));
   amount*=1.-.383*smoothstep(18.,115.,distanceToEye);
   vec4 q=mirrorUv+proj*(distanceToEye*amount);
   vec2 coord=q.xy/max(q.w,.001);
   float rim=min(min(coord.x,coord.y),min(1.-coord.x,1.-coord.y));
   float valid=mirrorLight*smoothstep(-.002,.037,rim);
   vec2 lens=vec2(.000278,.000879+.00174*edge+.00126*smoothstep(6.,93.,distanceToEye));
   vec3 image=texture2D(tDiffuse,coord).rgb*.327;
   for(int i=1;i<=3;i++){
      float a=float(i);
      vec2 offset=lens*(a+a*a*.227);
      image+=(texture2D(tDiffuse,coord+offset).rgb+texture2D(tDiffuse,coord-offset).rgb)*(.215-.0515*a);
   }
   return mix(env,min(image,vec3(4.1,3.86,3.46)),.958*valid);
}
void main(){
    vec3 v=cameraPosition-wp;
    float len=max(.001,length(v));v/=len;
    vec2 n=current(wp.xz);
    vec3 N=normalize(vec3(-n.x,1.,-n.y));
    float edge=1.-clamp(dot(N,v),.001,1.);
    vec3 R=reflect(-v,N);
    vec3 sky=broadSky(R,v,n,edge,len);
    vec3 mirror=planar(v,R,sky,len,edge);
    float under=1.-smoothstep(7.,29.,abs(wp.x-(${seine.centre.toFixed(1)})));
    under*=(1.-smoothstep(35.,62.,abs(wp.z-(${seine.z.toFixed(1)}))));
    vec3 depth=mix(vec3(.078,.079,.085),vec3(.0071,.0253,.046),night);
    depth*=1.-under*.681;
    float F=.031+.949*pow(edge,4.786);
    // Broad, low-frequency blue light is scattered in the water column.
    float reflectivity=.361+.62*sqrt(F);
    vec3 c=depth*(1.19-.953*F)+mirror*reflectivity;
    c+=vec3(.19,.297,.337)*max(0.,n.y-n.x*.74)*(1.-.7*under);
    c=mix(c,mix(vec3(1.,.515,.262),vec3(.0844,.138,.309),night),
             smoothstep(119.,459.,len)*.81);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}`

export function riverMeshes(scene,uniforms){
 const captures=[]
 function channel(depth,z,y,broad){
    const shape=new T.PlaneGeometry(904,depth,broad?512:372,broad?64:16)
    const pos=shape.attributes.position
    // Extend just the two outside rows under the skyline.
    for(let i=0;i<pos.count;i++)if(Math.abs(pos.getX(i))>451.5)pos.setX(i,Math.sign(pos.getX(i))*1490)
    const surface=new Reflector(shape,{textureWidth:broad?818:576,textureHeight:broad?544:360,multisample:0,clipBias:.00053})
    const m=surface.material
    m.vertexShader=vertexShader;m.fragmentShader=fragmentShader
    Object.assign(m.uniforms,uniforms,{fetchWidth:{value:broad?1:.473},mirrorLight:{value:0}})
    surface.position.set(0,y,z)
    surface.rotation.x=-Math.PI/2
    surface.name=broad?'Seine':'Canal'
    const capture=surface.onBeforeRender.bind(surface)
    let active=null
    const d=new T.Vector3()
    surface.onBeforeRender=(renderer,scene,camera)=>{
       if(camera!==active||!renderer.extensions.has('EXT_color_buffer_float')){
          m.uniforms.mirrorLight.value=0
          return
       }
       // A pitch above the horizontal or a quay blocking the whole lower
       // frustum cannot see water. Do not pay for that view a second time.
       camera.getWorldDirection(d)
       const p=camera.position
       const along=(p.z-z)*Math.sign(d.z)
       const a=Math.tan(camera.fov*Math.PI/360)
       if(p.y<y+.014||d.y>a+.149||along>depth*.5&&Math.abs(d.z)>a*camera.aspect+.261){
          m.uniforms.mirrorLight.value=0
          return
       }
       surface.getReflectionCamera(camera).layers.set(0)
       capture(renderer,scene,camera)
    }
    surface.layers.set(1);scene.add(surface)
    captures.push((r,camera,quality)=>{
       const p=r.pos
       const allowed=quality>.781&&!r.diving&&!r.room&&(broad?nearRiver(p.z,19):Math.abs(p.z-z)<24)
       const light=allowed?1-ease(23,45,p.y):0
       active=light>0?camera:null
       m.uniforms.mirrorLight.value=light
       return active?surface:null
    })
 }
 channel(20.24,canal,-.75,false)
 channel(seine.half*2+.158,seine.z,seine.water,true)
 return (r,camera,quality)=>{
   let surface=null
   for(const set of captures)surface=set(r,camera,quality)||surface
   return surface
 }
}
