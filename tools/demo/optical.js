// Cinematography for the trailer. Integrate the physical aperture in linear
// light. Every ray is an independent view of actual triangles and particles.
import * as T from 'three'
const framebuffer=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
const tau=Math.PI*2
function radicalInverse(i){
 let x=0,k=.5
 for(;i;i>>=1){x+=k*(i&1);k*=.5}
 return x
}
export function optics(renderer,make,main){
 const sum=framebuffer()
 const add=make(`
    uniform sampler2D renderSample;
    uniform float weight;
    void main(){
       vec3 c=max(vec3(0.),texture2D(renderSample,st).rgb);
       gl_FragColor=vec4(min(c,vec3(48.))*weight,weight);
    }`,{renderSample:main.texture,weight:1})
 Object.assign(add,{transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor})
 const base=new T.Matrix4(),eye=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
 const pupil=new T.Vector3()
 function integrate(scene,camera,focus,pass,frame){
   const {width:w,height:h}=main
   const {rays=1,iris=0}=frame
   if(rays<=1){
     renderer.setRenderTarget(main);renderer.render(scene,camera)
     return null
   }
   sum.setSize(w,h)
   const shadows=renderer.shadowMap.autoUpdate,clear=renderer.autoClear
   base.copy(camera.projectionMatrix)
   const m=base.elements,p=camera.projectionMatrix.elements
   eye.copy(camera.position)
   camera.updateMatrixWorld()
   right.setFromMatrixColumn(camera.matrixWorld,0)
   up.setFromMatrixColumn(camera.matrixWorld,1)
   // Centre each aperture ray on the plane at the lead actor's eye.
   const distance=Math.max(.061,focus)
   const pupilRadius=iris*distance*2*Math.min(1,w/h)/m[5]
   add.uniforms.weight.value=1/rays
   renderer.setRenderTarget(sum)
   renderer.clear(true,false,false)
   try{
     for(let i=0;i<rays;i++){
       const last=i===rays-1
       if(last){
          camera.position.copy(eye)
          camera.projectionMatrix.copy(base)
       }else{
          const theta=tau*.38196601125*i+.093
          // Nine slightly rounded diaphragm blades.
          const sector=tau/9
          const irisShape=.27+.73*Math.cos(sector*.5)/Math.cos(theta%sector-sector*.5)
          const r=pupilRadius*Math.sqrt((i+.82)/(rays-.22))*irisShape
          const jx=radicalInverse(i+1)-.5, jy=(.5+i*.7548776662)%1-.5
          const dx=r*Math.cos(theta)*1.017,dy=r*Math.sin(theta)*.994
          pupil.copy(eye).addScaledVector(right,dx).addScaledVector(up,dy)
          camera.position.copy(pupil)
          p[8]=m[8]-dx*m[0]/distance+jx*1.93/w
          p[9]=m[9]-dy*m[5]/distance+jy*1.93/h
       }
       camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
       camera.updateMatrixWorld()
       renderer.autoClear=true;renderer.setRenderTarget(main)
       renderer.render(scene,camera)
       renderer.shadowMap.autoUpdate=false
       renderer.autoClear=false
       pass(add,sum)
     }
   }finally{
     renderer.autoClear=clear;renderer.shadowMap.autoUpdate=shadows
   }
   return sum.texture
 }
 const rings=Array.from({length:5},framebuffer)
 const plate=framebuffer(),veil=framebuffer()
 const down=make(`
   uniform sampler2D image;uniform vec2 px;uniform float first;
   vec3 hot(vec2 p){
     vec3 c=max(texture2D(image,p).rgb,0.);
     if(first>.5){
       float mx=max(max(c.r,c.g),c.b);
       float response=smoothstep(.64,3.72,mx);
       return c*(.018+.521*response)*(1./(1.+mx*.065));
     }
     return c;
   }
   void main(){
     vec3 col=hot(st)*.125;
     for(int i=0;i<4;i++){
       vec2 side=vec2((i%2==0?-1.:1.),(i<2?-1.:1.));
       col+=hot(st+side*px)*.125;
       col+=hot(st+side*px*2.)*.03125;
       col+=hot(st+side*px*vec2(2.,0.))*.03125;
       col+=hot(st+side*px*vec2(0.,2.))*.03125;
     }
     gl_FragColor=vec4(col,1.);
   }`,{image:null,px:new T.Vector2(),first:0})
 const streaks=make(`
   uniform sampler2D image;uniform vec2 px;
   vec3 gleam(vec2 st){
     vec3 a=texture2D(image,st).rgb;
     float L=dot(a,vec3(.28,.59,.13));
     return min(a,vec3(7.))*smoothstep(.62,1.97,L);
   }
   void main(){
     vec3 dust=vec3(0.);
     // Diffraction falls away quickly from each little lamp. A weaker
     // pair of diagonal rays crosses the longer horizontal streak.
     for(int i=0;i<3;i++){
       float a=.023+float(i)*1.0471976;
       vec2 axis=vec2(cos(a),sin(a))*px*(i==0?1.:.53);
       vec3 pair=vec3(0.);
       for(int j=0;j<20;j++){
         float s=(float(j)+.5)/20.;
         vec2 v=axis*(2.+s*(12.+s*33.));
         float power=(1.-s)*(1.-s);
         pair+=power*(gleam(st+v)+gleam(st-v));
       }
       dust+=pair*(i==0?.039:.017);
     }
     gl_FragColor=vec4(dust,1.);
   }`,{image:null,px:new T.Vector2()})
 const scatter=make(`
   uniform sampler2D a,b,c,d,e,streak;
   uniform vec2 px;
   vec3 blur9(sampler2D t,vec2 gap){
     vec3 c=texture2D(t,st).rgb*4.;
     for(int i=0;i<4;i++){
       vec2 side=vec2((i%2==0?-1.:1.),(i<2?-1.:1.));
       c+=texture2D(t,st+gap*side).rgb;
       c+=texture2D(t,st+gap*side*vec2(1.,0.)).rgb;
       c+=texture2D(t,st+gap*side*vec2(0.,1.)).rgb;
     }
     return c*.0625;
   }
   void main(){
     vec3 near=texture2D(a,st).rgb*.13+blur9(b,px*1.39)*.245;
     vec3 wide=blur9(c,px*3.72)*.27+blur9(d,px*7.85)*.227+blur9(e,px*16.)*.128;
     vec3 glint=texture2D(streak,st).rgb;
     gl_FragColor=vec4(near*vec3(1.,.796,.664)+wide*vec3(.89,.567,.453)+glint*vec3(.41,.352,.336),1.);
   }`,{...Object.fromEntries(rings.map((t,i)=>['abcde'[i],t.texture])),streak:plate.texture,px:new T.Vector2()})
 function glow(source,pass){
    let {width:w,height:h}=main
    for(let i=0;i<rings.length;i++){
       const u=down.uniforms
       u.image.value=source;u.px.value.set(1/w,1/h);u.first.value=Number(!i)
       w=Math.ceil(w/2);h=Math.ceil(h/2)
       rings[i].setSize(w,h);pass(down,rings[i]);source=rings[i].texture
    }
    const {width:x,height:y}=rings[0]
    plate.setSize(x,y);veil.setSize(x,y)
    streaks.uniforms.image.value=rings[0].texture
    streaks.uniforms.px.value.set(.0019*Math.min(x,y)/x,.0019*Math.min(x,y)/y)
    pass(streaks,plate)
    scatter.uniforms.px.value.set(1/x,1/y)
    pass(scatter,veil)
    return veil.texture
 }
 return {integrate,glow}
}
