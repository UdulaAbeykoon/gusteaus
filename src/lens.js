// Render the real camera once into a linear HDR buffer. Its depth drives a
// soft focus falloff. A pair of small blur buffers gathers the lamp halos.
// Low-end WebGL implementations keep the direct non-HDR lighting path.
import * as T from 'three'
import {scatter} from './paris/cuisine/scatter.js'
import {temporal} from './paris/temporal.js'
import {poseShader,motionHistory} from './paris/poseMotion.js'
import {occlusion,bilateral,focusDisc} from './paris/optics.js'
export function lens(renderer,wide=false,lights){
 if(!renderer.extensions.has('EXT_color_buffer_float'))return (scene,cam)=>renderer.render(scene,cam)
 let w=wide?renderer.domElement.width:514,h=wide?renderer.domElement.height:902
 const target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(w,h),samples:2})
 const small=()=>new T.WebGLRenderTarget(Math.round(w/3),Math.round(h/3),{type:T.HalfFloatType,depthBuffer:false})
 const glow=small(),blur=small()
 const horizons=new T.WebGLRenderTarget(Math.ceil(w/2),Math.ceil(h/2),{type:T.HalfFloatType,depthBuffer:false})
 const quadScene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const make=(fragmentShader,values)=>new T.ShaderMaterial({
  vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 st;\n'+fragmentShader,
  uniforms:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{value:v}])),
  depthWrite:false,depthTest:false
 })
 const collect=make(`
  uniform sampler2D frame;
  uniform vec2 pixel;
  void main(){
   vec3 color=vec3(0.);
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec3 c=max(vec3(0.),texture2D(frame,st+vec2(float(i),float(j))*pixel).rgb);
    float lum=max(c.r,max(c.g,c.b));
    color+=min(c,vec3(5.))*smoothstep(.48,1.7,lum);
   }
   gl_FragColor=vec4(color/9.,1.);
  }`,{frame:target.texture,pixel:new T.Vector2(1/w,1/h)})
 const diffuse=make(`
  uniform sampler2D frame;
  uniform vec2 direction;
  void main(){
   vec3 c=texture2D(frame,st).rgb*.20;
   for(int i=1;i<6;i++){
    float radius=float(i)*1.6-.65;
    vec2 d=direction*radius;
    float weight=.146-.023*float(i);
    c+=(texture2D(frame,st+d).rgb+texture2D(frame,st-d).rgb)*weight;
   }
   gl_FragColor=vec4(c,1.);
  }`,{frame:glow.texture,direction:new T.Vector2(1/171,0)})
 const limits=new T.Vector2(.035,112)
 const shade=make(occlusion,{depth:target.depthTexture,pixel:collect.uniforms.pixel.value,inside:0,perspective:new T.Vector2(),sensor:new T.Vector2(),limits,volume:lights.irradiance,eyeToWorld:new T.Matrix4(),serviceTime:0})
 const motion=motionHistory()
 const finish=make(`
 uniform sampler2D frame,depth,halo,flags;
 uniform float focus,aperture,inside,runLens,fragrance;
 uniform vec2 pixel,limits;
 uniform float city,paint,shutter,kitchen,night,serviceTime;
 uniform mat4 reproject;
 ${scatter}
 ${poseShader}
 ${bilateral}
 float distanceAt(vec2 pos){
   float z=texture2D(depth,pos).r;
   return limits.x*limits.y/(limits.y-z*(limits.y-limits.x));
 }
 void main(){
   vec2 px=pixel;
   float d=distanceAt(st);
   ${focusDisc}
   vec3 local=contactLight(st,d);
   if(city>.5){
      // Tapered hairs cross many pixels at grazing angles. Limit the
      // depth horizon's contrast on the actual groom and keep the broader
      // contact shadows beneath the paws. All other surfaces stay sharp.
      float fibre=1.-smoothstep(.223,.329,texture2D(flags,st).a);
      if(fibre>.05&&width<1.42){
        // Fine strands cross several pixels lengthwise and occupy less
        // than one across. Filter the subpixel highlights inside the coat
        // without softening the eyes or bleeding bright lamps into it.
        vec3 under=vec3(0.);float weight=0.;
        for(int j=0;j<4;j++){
           vec2 q=vec2((j%2==0?-.66:.66),j<2?-.66:.66);
           vec4 pile=texture2D(frame,st+q*px);
           float opacity=1.-smoothstep(.223,.442,texture2D(flags,st+q*px).a);
           under+=pile.rgb*opacity;weight+=opacity;
        }
        color=mix(color,(under+color)/(weight+1.),fibre*.587*(1.-smoothstep(.916,1.42,width)));
      }
      color*=mix(local.r,pow(local.r,.21),fibre);
   }
   // Camera motion in pixels comes from the two view projections. Keep the
   // subject in focus and reject samples that cross foreground silhouettes.
   if(shutter>.00001){
     float ez=texture2D(depth,st).r;
     vec4 ndc=vec4(st*2.-1.,ez*2.-1.,1.);
     float tag=texture2D(flags,st).a;
     bool animal=city>.5&&tag<.515;
     vec4 prev=animal?actorFrame(tag,ndc,reproject):reproject*ndc;
     vec2 drift=((prev.xy/max(.0001,prev.w))*.5+.5-st)/px;
     float preserve=smoothstep(.136,.302,length((st-vec2(.5,.445))*vec2(1.45,1.)));
     float fac=shutter*mix(preserve,1.,smoothstep(.21,.64,abs(1.-d/focus)));
     if(animal){
        // Shorter exposure on the coat and face. The fingers, foot pads
        // and tail can cover several times that distance in one frame.
        float region=identify(tag);
        fac=shutter*(region<1.5?.47:region<3.5?.823:region>15.5?1.06:1.283);
     }
     vec2 stroke=drift*fac;
     float speed=length(stroke);
     if(speed>.68&&prev.w>.001){
       // Stratify long exposures so grout, thin railings and reflections
       // form one continuous streak instead of copies of each edge.
       float lengthPx=animal?min(17.8,.014/px.y):mix(15.8,min(62.,.049/px.y),runLens);
       float trail=min(speed,lengthPx);
       stroke*=px*trail/speed;
       float span=smoothstep(13.,38.,trail)*runLens;
       float samples=span>.043?(span>.6?14.:10.):6.;
       float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
       float filt=1.-.477*span;
       vec3 moving=color*filt;
       for(int j=0;j<14;j++){
         if(float(j)>=samples)break;
         float t=((float(j)+.5+noise*.973*span)/samples-.5)*1.044;
         vec2 at=clamp(st+stroke*t,.0001,.9999);
         float ratio=distanceAt(at)/d;
         float k=(1.-.92*abs(t))*smoothstep(.47,.947,ratio);
         if(animal){
            // A small amount of colour is exposed through a moving edge.
            // Suppress bright background leaks and long occlusion trails.
            float other=texture2D(flags,at).a;
            float edge=smoothstep(.48,.65,other);
            k*=(1.-.76*edge)*(1.-smoothstep(1.17,1.81,ratio));
         }
         // Preserve the circle of confusion while accumulating moving
         // samples. Otherwise fast paws and masonry reintroduce the sharp
         // frame over the defocused image, especially close to the lens.
         float a=float(j)*2.399963+noise;
         vec2 jitter=vec2(cos(a),sin(a))*px*width*sqrt((float(j)+.36)/samples);
         float edgeBlur=smoothstep(.45,1.78,width)*(.76+.171*runLens);
         vec2 q=at+jitter*edgeBlur;
         float qd=distanceAt(q)/d;
         vec2 uv=mix(at,q,smoothstep(.663,.942,qd)*(1.-smoothstep(1.091,1.532,qd)));
         moving+=texture2D(frame,uv).rgb*k;filt+=k;
       }
       color=mix(color,moving/filt,(.842+.147*span)*smoothstep(.68,2.57,speed));
     }
   }
   if(local.g+local.b>.00002){
     float copper=local.g,pearl=max(0.,local.b-.416*copper);
     color*=exp(-min(.27,copper*1.39+pearl*.7));
     color+=copper*vec3(.936,.392,.218)+pearl*vec3(.163,.347,.798);
   }
   vec3 glow=texture2D(halo,st).rgb;
   color+=glow*mix(vec3(.49,.36,.29),vec3(.354,.247,.173),city);
   if(city>.5){
     // A second, wider shoulder around the hottest practical lights.
     vec2 k=vec2(.0123,.0091);
     vec3 scatter=texture2D(halo,st+k).rgb+texture2D(halo,st-k).rgb+
        texture2D(halo,st+k*vec2(1.,-1.)).rgb+texture2D(halo,st-k*vec2(1.,-1.)).rgb;
     color+=(.0173+.0077*kitchen)*scatter*vec3(1.,.633,.406);
   }
   if(liquidEye.w>.0001)color=inStock(color,st,d);
   if(fragrance>.001){
     // Draw the eye to the mouthful. Keep the skin, fur and worktop
     // in the same light while the dining room falls out of focus.
     float behind=smoothstep(.091,.419,d-focus);
     float sides=smoothstep(.019,.39,dot(st-.5,st-.5));
     float deep=fragrance*(.781*behind+.212*sides);
     color*=mix(vec3(1.),vec3(.114,.101,.209),deep);
   }
   vec2 s=(st-.5)*vec2(1.12,1.);
   color*=1.095-.45*dot(s,s);
   color=color*mix(vec3(1.09,1.04,.99),vec3(.985,.96,.965),inside)+vec3(.006,.007,.014);
   if(city>.5){
     float edge=abs(distanceAt(st+px*vec2(1.,0.))-d)+abs(distanceAt(st+px*vec2(0.,1.))-d);
     vec3 painted=mix(color,floor(sqrt(abs(color))*18.+.5)*floor(sqrt(abs(color))*18.+.5)/324.,.47);
     painted*=1.-.34*smoothstep(.068,.24,edge);
     painted+=.026*sin(gl_FragCoord.x*2.1)*sin(gl_FragCoord.y*1.7)*min(color,vec3(1.));
     color=mix(color,painted,paint);
     color=pow(max(color,vec3(0.)),vec3(1.059,1.061,1.047));
     // Split tone only shadows/highlights to preserve neutral surfaces.
     float y=dot(color,vec3(.252,.64,.108));
     color*=mix(vec3(.963,1.,1.047),vec3(1.039,1.009,.977),smoothstep(.068,1.5,y));
     color=mix(color,vec3(y),.031);
     color*=1.-.157*smoothstep(.19,.56,dot(s,s));
     // The warm toe belongs to the lamps. Retain clean blue highlights in
     // the shadow side of the fur and the white porcelain.
     float mid=1.-smoothstep(.482,2.37,y);
     float cold=1.-smoothstep(.001,.136,color.b-color.r);
     float toe=1.-smoothstep(.037,.254,y);
     float winter=night*(1.-inside);
     color*=mix(vec3(1.),vec3(.752,.666,.762),winter*mid);
     color+=vec3(.0034,.0021,.003)*winter*toe;
     vec3 gain=mix(vec3(.917,.849,.908),vec3(.822,.707,.712),cold);
     color*=mix(vec3(1.),gain,kitchen*(.311+.689*mid));
     color+=kitchen*(vec3(.0115,.0027,.0014)+.0017*vec3(.6,.16,.1)*cold)*toe;
     color*=1.-.117*kitchen*smoothstep(.095,.579,dot(s,s));
   
   }
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   vec2 cell=gl_FragCoord.xy+fract(serviceTime*24.)*12.7;
   float grain=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))))-.5;
   gl_FragColor.rgb+=grain*.0095;
  }`,{liquidEye:new T.Vector4(0,0,0,0),liquidScale:new T.Vector2(),liquidAxes:new T.Matrix3(),soupTint:new T.Color(),...motion.uniforms,frame:target.texture,flags:target.texture,depth:target.depthTexture,halo:glow.texture,focus:3.5,aperture:1.31,inside:0,runLens:0,fragrance:0,pixel:collect.uniforms.pixel.value,limits,horizons:horizons.texture,city:wide?1:0,paint:0,shutter:0,kitchen:0,night:1,serviceTime:0,reproject:new T.Matrix4()})
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),collect);mesh.frustumCulled=false;quadScene.add(mesh)
 function pass(material,to){
  mesh.material=material;renderer.setRenderTarget(to);renderer.render(quadScene,ortho)
 }
 const previous=new T.Matrix4(),current=new T.Matrix4()
 const aa=wide?temporal(make,target,collect.uniforms.pixel.value,limits,motion):null
 let valid=false
 return function render(scene,cam,focus,inside,paint=0,velocity=0,dt=1/60,room,night=1,regions,cut=false,whiskers=null,runLens=0,swim=null,aroma=0){
   if(wide&&(w!==renderer.domElement.width||h!==renderer.domElement.height)){
     valid=false;w=renderer.domElement.width;h=renderer.domElement.height
     target.setSize(w,h)
     horizons.setSize(Math.ceil(w/2),Math.ceil(h/2))
     for(const rt of [glow,blur])rt.setSize(Math.round(w/3),Math.round(h/3))
     collect.uniforms.pixel.value.set(1/w,1/h)
   }
   finish.uniforms.limits.value.set(cam.near,cam.far)
   finish.uniforms.paint.value=paint
   finish.uniforms.night.value=night;finish.uniforms.kitchen.value=(room==='kitchen'||!room)?inside:0
   finish.uniforms.serviceTime.value=shade.uniforms.serviceTime.value=lights.time.value
   shade.uniforms.eyeToWorld.value.copy(cam.matrixWorld)
   if(cut||dt>.087)valid=false
   const stabilize=aa&&regions
   if(stabilize)aa.start(cam,valid)
   whiskers?.hide(cam)
   renderer.setRenderTarget(target);renderer.render(scene,cam)
   const source=stabilize?aa.finish(cam,!valid,regions,pass):target.texture
   finish.uniforms.frame.value=collect.uniforms.frame.value=source
   current.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   finish.uniforms.runLens.value=runLens
   const liquid=finish.uniforms.liquidEye.value
   if(swim?.weight>.001){
      const {center,weight,tint}=swim
      liquid.set(cam.position.x-center.x,cam.position.y-center.y,cam.position.z-center.z,weight)
      finish.uniforms.soupTint.value.copy(tint)
      finish.uniforms.liquidAxes.value.setFromMatrix4(cam.matrixWorld)
      finish.uniforms.liquidScale.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
   }else liquid.w=0
   finish.uniforms.shutter.value=valid&&dt>0?Math.min(.76,1/(117*dt))*Math.min(1,velocity*1.817):0
   finish.uniforms.reproject.value.copy(current).invert().premultiply(previous)
   previous.copy(current);valid=true
   if(wide){
     const tan=Math.tan(cam.fov*Math.PI/360)
     shade.uniforms.perspective.value.set(tan*cam.aspect,tan)
     shade.uniforms.sensor.value.set(cam.projectionMatrix.elements[8],cam.projectionMatrix.elements[9])
     shade.uniforms.inside.value=inside;pass(shade,horizons)
   }
   pass(collect,glow)
   diffuse.uniforms.frame.value=glow.texture
   diffuse.uniforms.direction.value.set(1/glow.width,0)
   pass(diffuse,blur)
   diffuse.uniforms.frame.value=blur.texture
   diffuse.uniforms.direction.value.set(0,1/glow.height)
   pass(diffuse,glow)
   finish.uniforms.focus.value=focus
   finish.uniforms.aperture.value=wide?Math.min(5.147,Math.min(h,w*1.397)*(.00306+inside*.00159)*Math.max(.436,Math.min(1.53,.621/Math.max(.19,focus)))):1.35+1.63*inside
   finish.uniforms.fragrance.value=aroma
   finish.uniforms.aperture.value*=1+aroma*.793
   finish.uniforms.inside.value=inside
   pass(finish,null)
   whiskers?.show(renderer,cam,target.depthTexture,collect.uniforms.pixel.value,focus,finish.uniforms.aperture.value)
 }
}
