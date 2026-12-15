import * as T from 'three'
import {lining} from './lining.js'
import {Surface,piece,PI,TAU,sin,cos,pow,mix,pigment,clamp,ease,abs,sq,tint,profile} from './atelier.js'

export const hatBand=214,hatCrown=233
// Smooth inner cylinder on the opposite side of the pleats. The crown
// can lift clear of the curls during a boarding or a dismount.
export function toque(root,m,actor,d=1){
 const chief=actor.hair==='tufts'
 if(!chief&&actor.hair!=='auburn')return
 const container=new T.Group()
 container.name='Toque'
 root.add(container)
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.821})
 cloth.customProgramCacheKey=()=>'chapeau-v3'
 const inset={value:0},aboard={value:0},tilt={value:new T.Vector2()}
 cloth.onBeforeCompile=s=>{
   s.uniforms.insetView=inset;s.uniforms.underToque=aboard;s.uniforms.toqueLean=tilt
   s.vertexShader='varying vec3 vToque; varying vec2 vFold;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       vToque=position;
       vFold=uv;
   `)
   s.fragmentShader='varying vec3 vToque; varying vec2 vFold; uniform float underToque,insetView;uniform vec2 toqueLean;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec2 thread=vec2(vToque.x+.76*vToque.z,vToque.y)*8.73;
       vec2 fade=1.-smoothstep(vec2(.81),vec2(2.8),fwidth(thread));
       diffuseColor.rgb*=1.+dot(cos(thread)*fade,vec2(.017,.021));
       float lining=0.;
       if(insetView>.0001){
          float h=vToque.y-.101*vToque.x-.071*vToque.z;
          float t=(h-214.)/233.;
          vec2 axis=vec2(vToque.x+11.*t*t-1.8*sin(t*5.),(vToque.z+13.*t)/1.103);
          float a=atan(axis.x,axis.y);
          float pleat=pow(max(0.,.5+.5*cos(19.*(a+.013*sin(3.*a+2.*t)*t))),3.57);
          float seam=min(abs(h-258.),abs(h-430.));
          float stitch=(1.-smoothstep(.193,1.07,seam))*(.664+.336*cos(97.*a));
          if(vFold.y<0.){
             float u=abs(vFold.x-.5)*2.;
             float end=smoothstep(.932,.995,u);
             lining=clamp(-vFold.y-.01,0.,1.);
             float edge=1.-smoothstep(.021,.483,abs(lining-.5));
             float warm=1.-smoothstep(.38,1.,abs(h-348.)/97.);
             float crown=1.-smoothstep(429.,443.,h);
             float relief=.821-.216*pleat+.102*cos(19.*a+.418);
             float bounce=.384+.344*warm+.272*crown;
             float shade=1.-.68*(1.-smoothstep(.13,.96,u))*(1.-smoothstep(38.,119.,abs(h-340.)));
             vec3 cotton=mix(vec3(.626,.228,.103),vec3(1.,.694,.375),.682*warm+.163*crown);
             vec3 cloth=cotton*relief*bounce*shade*(.681+.432*end);
             cloth*=1.-.62*stitch;
             diffuseColor.rgb=mix(diffuseColor.rgb,cloth,lining);
             diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.938,.672,.391),edge);
             diffuseColor.rgb*=1.-.244*(1.-smoothstep(.0,.006,abs(u-.969)))*(.553+.447*cos(1.151*h));
          }else{
             // The visible band is in the shadow of the rider and curls.
             float twine=min(abs(h-217.1),abs(h-249.));
             float top=1.-smoothstep(.27,1.59,twine);
             diffuseColor.rgb*=mix(vec3(1.),vec3(.689,.597,.486)*(1.-.611*top*(.616+.384*cos(129.*a))),insetView);
          }
       }
       if(underToque>.002){
          // Soft shadow on the light-transmitting linen.
          vec2 xy=vec2(vToque.x+5.-toqueLean.x*21.,vToque.y-348.);
          xy.x-=xy.y*.24*toqueLean.x;
          vec2 head=xy-vec2(4.,40.);
          float ear=min(length((head-vec2(-25.,25.))/vec2(15.,19.)),length((head-vec2(27.,23.))/vec2(14.,18.)));
          float skull=length(head/vec2(36.,32.));
          float body=length((xy+vec2(1.,22.))/vec2(46.,75.));
          float soft=1.-smoothstep(.67,1.272,min(min(ear,skull),body));
          diffuseColor.rgb*=mix(vec3(1.),vec3(.457,.427,.408),underToque*(1.-insetView)*soft*smoothstep(268.,314.,vToque.y));
       }
   `).replace('#include <opaque_fragment>',`
       if(lining>0.){
          float wrap=smoothstep(0.,.48,abs(vFold.x-.5));
          outgoingLight=outgoingLight*(1.-.429*lining)+diffuseColor.rgb*vec3(1.081,.852,.667)*(.313+.642*wrap)*lining;
       }
       #include <opaque_fragment>
   `)
 }
 const fabric=m.light(cloth,'actor')
 const surface=new Surface(d)
 const linen=pigment(0xfff8ea)
 const origin=chief?142:hatBand,N=chief?15:19
 const brim=chief?94:77.5
 const top=chief?327:hatCrown
 function point(a,h,r,shade){
   const t=h/top
   const lean=chief?-61*t*t-13*t:-11*t*t+1.8*sin(t*5)
   const z=chief?-15*t:-13*t
   const u=r*sin(a),v=r*cos(a)*1.103
   const y=origin+h+(chief?-.011:.077)*u+.071*v+(chief?.265:.058)*t*u
   return [lean+u,chief?origin+1.126*(y-origin):y,z+v,tint(linen,shade)]
 }
 const width=chief?44:39
 const profileAt=profile(chief?[
    [0,91,0],[40,99,1],[51,112,2],[94,128,7],[184,155,13],
    [253,174,15],[292,169,14],[312,152,12],[325,96,7],[327,74,5]]:
    [[0,76.5,0],[31,77.5,0],[42,77.2,1.2],[86,77.3,1.7],[147,79.3,1.7],[201,79.2,1.5],[228,78.5,1.31],[232,77,.88],[233,75.6,.83]])
 const shell=(s,h)=>{
    const a=TAU*s
    const [R,A]=profileAt(h)
    const t=h/top
    const thread=N*(a+.019*sin(a*3.11+t*2)*t)
    const crease=pow(.5+.5*cos(thread),chief?2.2:6.79)
    const pucker=.281*sin(a*5.+t*10.)+.411*sin(a*7.-t*5.6)
    return point(a,h,R+pucker-A*crease,(.997-(chief?.23:.146)*crease)*(.742+.258*ease(width,width+14,h)))
 }
 surface.patch(N*12,32,(s,t)=>shell(s,mix(width-7,top,t)),false,true)
 surface.patch(N*12,8,(s,t)=>{
    const out=shell(s,top)
    const inside=point(s*TAU,top+(chief?28:-3),.01,.934)
    return [mix(out[0],inside[0],t),mix(out[1],inside[1],t)+sin(PI*t)*(chief?4:-1.2),mix(out[2],inside[2],t),tint(linen,.984-.115*sin(PI*t))]
 },false,true)
 // Stitched binding and turned-over hem.
 const firstStitch=surface.idx.length
 const seam=[[0,0,.69],[1,1.2,.778],[2.6,1.82,.942],[6,2.13,.974],[width-4,2.4,1],[width-2,2.12,.886],[width-1,2.43,.939],[width,1.73,1.04],[width+.52,-1,.87],[width-.173,-4,.712],[width-4,-6,.689],[2,-6,.69],[0,-4,.704],[0,0,.71]]
 for(let i=1;i<seam.length;i++){
   const a=seam[i-1],b=seam[i]
   surface.patch(64,1,(s,t)=>{
      const h=mix(a[0],b[0],t)
      return point(s*TAU,h,brim+mix(a[1],b[1],t)+(chief?h*.21:0),mix(a[2],b[2],t))
   })
 }
 const stitches=surface.idx.length-firstStitch
 surface.patch(N*7,10,(s,t)=>point(s*TAU,mix(width-4,top-6,t),mix(brim-4,chief?61:71,t),.728-.436*t),true,true)
 surface.patch(N*7,3,(s,t)=>point(s*TAU,top-6,(chief?61:71)*(1-t),.461),true,true)
 const shape=piece(container,'Plis de coton',surface,fabric)
 const reveal=chief?null:lining(container,fabric,profileAt)
 const pivot=new T.Vector3()
 function animate(time,{hat=0,lift=0,lean=0,turn=0,step=0,inside=0}){
   container.rotation.z=chief?.016*sin(1.7*time):.041*lean+.016*step
   container.rotation.x=chief?.004*sin(2.76*time):.033*step+.027*turn
   // Rock around the binding that touches the curls. The parent
   // frame starts down at the chin and would overstate each sway.
   pivot.set(0,origin+width*.68,0)
   container.position.copy(pivot).sub(pivot.applyQuaternion(container.quaternion))
   container.position.y+=lift
   if(!chief&&(inside||inset.value)){
      if(inside>.0001)shape.geometry.setDrawRange(firstStitch,stitches)
      else {shape.geometry.setDrawRange(0,Infinity);reveal.hide()}
   }
   inset.value=inside;aboard.value=hat;tilt.value.set(lean,turn)
 }
 return {root:container,shape,animate,frame:cam=>reveal?.(cam,inset.value)}
}
