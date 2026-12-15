import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {shine} from './house/shine.js'
import {counterLight,polish} from './house/stainless.js'
import {sinkLamp} from './house/lights.js'
import {base,work} from './house/layout.js'
import {nearRiver} from './seine.js'
import {passage,slope} from './galerie.js'
import {ease} from '../run.js'
import {river,tower} from './map.js'
// One local planar capture per frame. Fade at the perimeter, modulate by
// the scan normal, then spread the light vertically on rough or wet surfaces.
export function reflections(scene,scans,renderer,{benchAtlas,brushing}){
 if(!renderer.extensions.has('EXT_color_buffer_float'))return ()=>null
 const glass=new Reflector(new T.PlaneGeometry(1,1),{
   textureWidth:640,textureHeight:410,multisample:0,clipBias:.0012,color:0xffffff})
 const rt=glass.getRenderTarget()
 rt.texture.generateMipmaps=true
 rt.texture.minFilter=T.LinearMipmapLinearFilter
 const trim=shine(scene,glass,rt)
 const mat=glass.material
 // Trigger the existing reflection pass before the stone itself is drawn.
 // The light is sampled by the bevelled surface, with no mirror over the joints.
 const coating=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
 const terrace=scans.terrace
 terrace.mirror.value=glass.getRenderTarget().texture
 terrace.reflected.value=mat.uniforms.textureMatrix.value
 glass.rotation.x=-Math.PI/2
 glass.renderOrder=1;glass.visible=false
 mat.depthWrite=false;mat.transparent=true
 mat.uniforms.brushing={value:brushing}
 mat.uniforms.benchAtlas={value:benchAtlas}
 mat.uniforms.slate={value:scans.slate.normalMap}
 mat.uniforms.stone={value:scans.pavers.normalMap}
 mat.uniforms.uvMode={value:new T.Vector4()}
 mat.vertexShader='varying vec3 wp;varying vec2 st;\n'+mat.vertexShader.replace('vUv = textureMatrix','wp=(modelMatrix*vec4(position,1.)).xyz;st=uv;vUv = textureMatrix')
 mat.fragmentShader=`
 ${counterLight()}
 ${polish}
 uniform sampler2D slate,stone,tDiffuse;
 uniform vec4 uvMode;
 varying vec3 wp;
 varying vec2 st;
 varying vec4 vUv;
 void main(){
   bool food=uvMode.x==2.;
   vec2 p=vUv.xy/vUv.w;
   vec2 coord=wp.xz;
   vec2 n=texture2D(slate,coord*vec2(.122,-.121)).xy-.5;
   if(uvMode.x==1.)n=texture2D(stone,coord*vec2(.339,-.679)).xy-.5;
   bool steel=food&&wp.y>${base+.78};
   vec4 grooves=vec4(0.);
   if(steel){
     grooves=brushedSteel(coord);
     n=grooves.xy+vec2(sin(coord.x*9.38-16.813*coord.y)*.034,cos(coord.y*40.119+coord.x*6.983)*.05);
   }else if(food)n=texture2D(stone,coord*vec2(2.,14.)).xy-.5;
   vec2 wave=steel?vec2(.0089,.0235):food?vec2(.0014,.011):vec2(.017,.059);
   p+=n*wave;
   bool north=steel&&wp.z< -5.48;
   float lobe=clamp(.93+.481*grooves.z+.573*grooves.w,.673,1.413);
   float lod=north?2.14*lobe:steel?.91:0.;
   vec4 integrated=textureLod(tDiffuse,p,lod)*.229;
   for(int i=1;i<=5;i++){
     float b=float(i)-.153;
     vec2 lens=vec2(.00019,b*uvMode.z*.0038);
     if(steel)lens=vec2(.000413*b,b*(north?.0079:.0036)*uvMode.z*lobe);
     integrated+=(textureLod(tDiffuse,p+lens,lod)+textureLod(tDiffuse,p-lens,lod))*(.138-.0203*b);
   }
   vec3 col=integrated.rgb;
   // The forward pass tags the undercoat and skin in HDR alpha. Integrate
   // coverage in the same footprint as the colour. These rays stop at
   // the player and cannot pick up direct glare from the distant lamps.
   float cover=clamp((1.031059-integrated.a)*1.367,0.,1.);
   if(north){
     // Broad emission seen on the brushed steel from the cold open lights
     // and the enameled shade. Intersect each reflected ray with the actual
     // window and light planes, spreading the footprint with distance.
     vec3 ray=normalize(wp-cameraPosition);
     ray.y=-ray.y;
     ray.xz+=.075*grooves.xy;
     float reach=(wp.z+6.631)/max(.01,-ray.z);
     vec2 pane=wp.xy+ray.xy*reach-vec2(-4.812,${base+1.637});
     vec2 sq=pane/vec2(.327+.042*reach,.874+.208*reach);
     float blue=exp(-dot(sq,sq)*1.184)*smoothstep(.04,.253,-ray.z)*(1.-smoothstep(1.129,2.7,reach));
     float flight=(${base+sinkLamp[1]}-wp.y)/max(.067,ray.y);
     vec2 bulb=wp.xz+ray.xz*flight-vec2(${sinkLamp[0]},${sinkLamp[2]});
     float burn=exp(-dot(bulb,bulb)/(.022+.038*flight*flight))*(1.-smoothstep(3.74,6.93,flight));
     // The brushed finish spreads the pendant in the plane of incidence.
     // Resolve the finite-width light across the lobe, then spread its
     // image along the table using the angle to the reflected ray.
     vec3 direct=vec3(${sinkLamp[0]},${base+sinkLamp[1]},${sinkLamp[2]})-wp;
     vec2 along=normalize(ray.xz+vec2(.00001));
     float side=dot(vec2(-along.y,along.x),direct.xz);
     float line=dot(along,direct.xz);
     float aperture=.096+.029*max(line,0.);
     float tilt=ray.y-normalize(direct).y;
     float streak=exp(-side*side/(aperture*aperture)-tilt*tilt*8.69)
         *smoothstep(.07,.447,line)*(1.-smoothstep(2.69,5.33,line));
     vec3 wash=vec3(.003,.186,1.43)*blue+vec3(1.14,.511,.209)*(.44*burn+.435*streak);
     vec3 haze=textureLod(tDiffuse,p,3.945).rgb;
     col=col*vec3(.548,.419,.376)+(.179*haze+wash)*(1.-cover);
   }
   float fresnel=1.-clamp(normalize(cameraPosition-wp).y,0.,1.);
   float border=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
   float fres=food?.516+.47*fresnel:.23+.873*fresnel*fresnel;
   float opacity=uvMode.y*fres*smoothstep(.001,uvMode.w,border);
   if(steel){
     vec4 contact=transmissionAt(wp-vec3(0.,${base},0.));
     opacity*=(.089+.29*contact.a+.621*contact.g)*clamp(1.-.392*grooves.z-.59*grooves.w,.343,1.29);
   }
   if(steel){
     opacity=mix(opacity,.846*smoothstep(.001,uvMode.w,border),cover);
     col*=1.-.327*cover;
   }
   if(!food)opacity*=clamp(.914-length(n)*2.34,.131,1.);
   gl_FragColor=vec4(min(col,vec3(1.958,1.652,1.154)),opacity);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`
 scene.add(glass)
 const show=(x,y,z,w,d,mode,alpha,blur,fade,pitch=0)=>{
    glass.rotation.x=-Math.PI/2-pitch
    glass.position.set(x,y,z);glass.scale.set(w,d,1);glass.visible=true
    mat.uniforms.uvMode.value.set(mode,alpha,blur,fade)
 }
 return (r,quality,cam)=>{
    glass.getReflectionCamera(cam).layers.set(0)
    glass.visible=false;glass.material=mat;glass.renderOrder=1;terrace.shine.value=0
    const p=r.pos
    if(quality<.8||r.diving)return
    if(r.room==='kitchen'){
       const onBoard=Math.abs(p.x)<work.w*.5+.48&&Math.abs(p.z-work.z)<work.d*.5+.31&&p.y>=base+work.h-.122
       if(onBoard)show(0,base+work.h+.00045,work.z,work.w-.027,work.d-.036,2,.417,1.241,.017)
       else if(p.z< -5.38&&p.y>base+.856)show(-.42,base+.9399,-6.208,14.829,.859,2,.751,1.173,.018)
       else show(-.39,base+.0006,0,15.674,13.369,2,.229,1.846,.024)
    }else if(r.room==='dining')return
    else if(nearRiver(p.z,13)||Math.abs(p.z-river)<17.62)return
    else if(p.y<5.51){
       const gardens=Math.abs(p.x-tower.x)<95&&p.z>tower.z-98&&p.z<tower.z+375
       if(gardens&&p.z>tower.z+77)return
       show(p.x,.00017,p.z,30,30,1,gardens?.283:.664,1.532,.21)
    }else if(Math.abs(p.x)<10&&p.z<90&&p.z>53.16&&p.y>22.483&&p.y<28.26){
       // One reflection budget. The strip disappears under the rolled
       // seam before transferring to the next sheet of slate.
       const {l,r,n,s,high,low}=passage
       if(p.z>s){
          show(0,23.0002,80,15.92,15.93,0,0,0,.026)
          glass.material=coating;glass.renderOrder=-23
          terrace.shine.value=ease(s,s+.89,p.z)
       }
       else if(p.z>n)show((l+r)*.5,(high+low)*.5+.004,(n+s)*.5,r-l-.014,Math.hypot(high-low,s-n)-.012,
          0,.369*ease(0,.714,Math.min(p.z-n,s-p.z)),1.696,.041,Math.atan(slope))
       else show(0,22.604,60,16.55,14.11,0,.321*ease(0,.784,n-p.z),1.54,.056)
    }else if(r.supportBlock?.kind==='building'&&!r.supportBlock.cap&&r.ground&&r.speed<6&&r.supportBlock.special!=='kitchen'){
       const b=r.supportBlock
       show(b.x,b.top+.008,b.z,b.w-.12,b.d-.12,0,.266,1.45,.081)
    }
    if(glass.visible&&!trim(cam,r.room==='kitchen'))glass.visible=false
    return glass.visible?glass:null
 }
}
