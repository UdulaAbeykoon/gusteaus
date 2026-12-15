import * as T from 'three'
import {Surface,PI,pigment,tint,wash,sq,gaussian as g,seed,mix,ease,clamp,abs,min,max,exp,sin,cos,pow,sqrt} from './atelier.js'

// Eye openings are bordered by sculpted lids. Eyeballs and lids share
// exactly the same curves at both extremes of a blink.
export function lids(actor,f,blink=0,detail=1,lowered=0,joy=0){
 const white=new Surface(detail),skin=new Surface(detail)
 const [ex,ey,ew,up,lo,slant,iris]=actor.eye
 const {z}=f
 const kohl=pigment(actor.lash?0x30131a:actor.creases?0x492518:0x884334)
 const hue=wash(f.skin,f.blush,.32)
 const lash=actor.lash,old=actor.creases
 const boy=actor.lightFreckles&&!actor.diner,woman=lash&&!actor.diner,young=boy||woman
 for(const side of [-1,1]){
   function line(u,upper){
     const rounded=sqrt(max(0,1-u*u)),arc=rounded*(1-(boy?-.114:woman?-.068:.08)*u)
     const seam=-.42*lo*(1-u*u)
     const lift=upper?up*arc*(1-(woman?.017:.124)*u):lo*arc*(-1+.034*u)+(old?1.194*arc*(.31+.69*u):0)
     const track=lowered*arc*(upper?-(boy?.439:woman?.542:.62)*up:(actor.diner?-.191:old?.068:actor.square?-.071:young?.074:.213)*lo)
     const laugh=joy*arc*(upper?-(boy?.247:.278)*up:(boy?.531:.734)*lo)
     return ey+slant*u*ew+mix(lift+track+laugh,seam,blink*.999)
   }
   const X=u=>side*(ex+u*ew)
   function globe(x,y){
     const u=(abs(x)-ex)/ew,v=(y-ey-slant*u*ew)/max(ew,19)
     const skin=z(x,y)+1.23+11.1*(1-u*u-v*v*.954)
     if(actor.diner)return skin
     const d=u*u+sq((y-ey)/ew)
     const angle=(y-ey)/ew
     return mix(skin,f.sphere(u,angle),f.blendEye*(1-ease(.309,1.037,d)))
   }
   const rim=u=>1-ease(.952,1,abs(u))
   const globeEdge=(u,y)=>{
     const base=z(X(u),y)
     return mix(base-.32,max(base+.731,globe(X(u),y)),rim(u))
   }
   white.patch(38,17,(s,t)=>{
      const u=sin((s-.5)*PI),x=X(u)
      const y=mix(line(u,false),line(u,true),t)
      const v=(y-ey-slant*u*ew)/ew
      const depth=globeEdge(u,y)
      const shade=1-(young?.369:.47)*ease(.493,1,t)-(young?.296:.353)*u*u-.187*ease(.18,0,t)
      const inner=ease(-.47,-1,u)
      const blood=wash([1,.968,.919],[.921,.482,.387],.363*inner+.161*ease(.156,0,t))
      return [x,y,depth,tint(blood,shade),side*u,t]
   },side<0)
   for(const upper of [false,true]){
     const dir=upper?1:-1,w=old?17:actor.square?14:18
     function contour(u,t){
       const eyeX=X(u),eyeY=line(u,upper)
       const r=pow(max(0,1-u*u),.41)
       const x=eyeX+side*u*t*10.24
       const y=eyeY+(dir*(w+(upper?7*blink:0))*r+slant*u*6)*t
       const a=z(x,y),b=globeEdge(u,eyeY)
       const offset=upper?(lash?1.427:old?1.13:boy?1.196:.653):actor.diner?.736:old?1.727:.937
       const bevel=(upper?1.24:old?1.14:young?.186:.371)*g((t-.169)/.152)-(upper?.718:old?1.139:young?.107:.294)*g((t-.41)/.169)
       const back=b-z(eyeX,eyeY)+offset
       const depth=a+(back*sq(1-t)*(1+(young&&!upper?.862*t:0))+bevel)*rim(u)-.321*t*t-.32*(1-rim(u))
       return [x,y,depth]
     }
     skin.patch(38,16,(s,t)=>{
       const u=sin((s-.5)*PI),pt=contour(u,t)
       const rim=upper?(lash?.136:.069):old?.074:.051
       const line=1-ease(.007,rim,t)
       const makeup=woman&&upper?.367:lash&&upper?.307:old?.434:boy&&upper?.197:.121
       const base=wash(f.skin,hue,1-ease(.26,.873,t))
       const stain=wash(base,kohl,mix(makeup*sq(1-t),upper?.86:.604,line))
       const wrinkle=(upper?.179:old?.362:.064)*g((t-.418)/.077)
       const light=1-wrinkle-(upper?.146:young?.042:.09)-(young&&!upper?.064:.137)*(1-t)-.084*u*u-(old?.219:actor.square?.332:0)
       const socket=f.foundation(pt[0],pt[1],1,true)[3]
       f.margin?.(skin,pt,max(ease(.389,.75,t),ease(.811,.989,abs(u))))
       return [...pt,wash(tint(stain,light),socket,1-(1-ease(.199,.819,t))*(1-ease(.848,1,abs(u))*ease(.013,.357,t)))]
     },side*dir<0)
     if(!upper){
       // Rolled waterline and the pink inner corners of the eyes.
       const margin=[]
       for(let j=0;j<=17;j++){
          const u=sin((j/17-.5)*PI)
          const [x,y,d]=contour(u,.019)
          margin.push([x,y,d+.023,(.483+.193*ease(0,-1,u))*pow(max(.01,1-u*u),.4)])
       }
       skin.stroke(margin,wash(f.blush,f.skin,.134),6,31)
     }
     if(upper){
       const arc=[],radius=woman?1.53:lash?1.24:old?.863:boy?.741:.59
       for(let i=0;i<=16;i++){
         const u=sin((i/16-.5)*PI)
         const [x,y,d]=contour(u,.026)
         arc.push([x,y,d+.24,radius*pow(max(.001,1-u*u),.26)*(1+.4*u)])
       }
       skin.stroke(arc,tint(kohl,lash?.414:.588),7,28)
       if(lash){
         for(let i=0;i<19;i++){
           const u=-.4+i*.076
           const [X,Y,Z]=contour(u,.011),l=.566+.905*u
           skin.stroke([[X,Y,Z,.414],[X+side*l*2,Y+.21,Z+2*l,.353],[X+side*l*2.74,Y+l*1.57,Z+4*l,.021]],tint(kohl,.533),5,6)
         }
       }
     }
   }
 }
 return {white,skin}
}

// The cornea stays clear as the pupil tracks an ingredient. Disk, radial
// striations, limbal ring, wet edge and two window reflections share a draw.
export function irisGlass(m,actor,gaze,pupil){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.377,metalness:0})
 mat.customProgramCacheKey=()=>'portrait-cornea-v2'
 mat.onBeforeCompile=s=>{
    s.uniforms.aperture=pupil;s.uniforms.eyeTurn=gaze;s.uniforms.eyePigment={value:new T.Color(actor.iris)}
    s.uniforms.diameter={value:actor.eye[6]}
    s.uniforms.cornea={value:new T.Vector3(...actor.eye.slice(0,3))}
    // A blink is an occluding lid. Project after the morph so the
    // round iris stays in place as the visible opening gets smaller.
    s.vertexShader='uniform vec3 cornea;varying vec3 vCornea;varying vec2 apertureUV;\n'+s.vertexShader.replace('#include <morphtarget_vertex>',`#include <morphtarget_vertex>
       apertureUV=uv;float side=sign(position.x);
       vCornea=vec3((transformed.xy-vec2(side,1.)*cornea.xy)/cornea.z,side);
    `)
    s.fragmentShader='varying vec3 vCornea;varying vec2 apertureUV; uniform vec3 eyeTurn,eyePigment;uniform float diameter,aperture;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec2 local=vCornea.xy-vec2(eyeTurn.x-vCornea.z*eyeTurn.z,eyeTurn.y);
       vec2 iris=local/diameter;
       // A foreshortened iris rolls into the corner of an eye.
       vec2 across=vec2(eyeTurn.x-vCornea.z*eyeTurn.z,eyeTurn.y);
       iris+=across*dot(across,iris)*.268;
       float r=length(iris);
       float e=clamp(.64*fwidth(r),.014,.438);
       float a=atan(iris.y,iris.x);
       float striae=.73+.14*sin(48.*a+11.*r)+.09*cos(55.*a-2.8*r)+.071*sin(81.*a);
       float fibres=sin(36.413*a+4.*cos(74.81*a)+.716*cos(7.*r+18.*a));
       float spokes=1.+.166*fibres*(1.-smoothstep(.08,.24,e));
       vec3 pigment=eyePigment*striae*spokes*(1.77-1.106*iris.y);
       pigment+=eyePigment*vec3(.512,.312,.149)*exp(-387.*pow(abs(r-aperture-.094),2.));
       pigment=mix(vec3(.0018,.0014,.0025),pigment,smoothstep(aperture-e,aperture+e,r));
       pigment*=1.-.743*smoothstep(.78,.952,r);
       pigment+=vec3(.013,.017,.028)*smoothstep(.056,.46,iris.y);
       diffuseColor.rgb*=mix(pigment,vec3(1.),smoothstep(.974-e,1.+e,r));
    `).replace('#include <opaque_fragment>',`
       vec2 pos=local+.171*eyeTurn.xy;
       float wet=(1.-smoothstep(.009,.058,abs(apertureUV.y-.046)))*
           (1.-smoothstep(.451,.927,abs(apertureUV.x)));
       float eyelash=1.-.384*smoothstep(.773,.998,apertureUV.y);
       outgoingLight*=eyelash*(1.-.307*(1.-smoothstep(.52,1.,r)));
       outgoingLight+=vec3(.127,.089,.076)*wet;
       float corner=smoothstep(.731,1.,abs(apertureUV.x));
       outgoingLight*=1.-.319*corner;
       outgoingLight+=vec3(.117,.018,.01)*corner;
       vec2 lamp=pos-vec2(-.139,.164);
       float glint=(1.-smoothstep(.034,.074+e*.161,length(lamp)))+
         .33*(1.-smoothstep(.021,.046+e*.063,length(lamp+vec2(-.263,.126))));
       float cap=(.33+.67*smoothstep(-.92,.58,iris.y))*(1.-smoothstep(.68,.751,abs(iris.x)))*(1.-smoothstep(.816,.982,r));
       outgoingLight+=vec3(.016,.019,.024)*cap*(.391+.609*smoothstep(.134,.278,length(lamp)));
       float silk=(1.-smoothstep(.142,.546,abs(iris.x)))*(1.-smoothstep(.0,.237,abs(iris.y+.737)));
       outgoingLight+=vec3(.069,.028,.011)*silk;
       outgoingLight+=vec3(1.586,1.494,1.316)*glint;
       #include <opaque_fragment>`)
 }
 return m.light(mat,'actor')
}

export function brows(actor,f,raise=0,d=1,reading=0,which=0){
 const result=new Surface(d),color=pigment(actor.brow)
 const [ex,ey,ew]=actor.eye
 const [a,h,r,b,c,l,asym]=actor.browLine
 for(const side of [-1,1]){
    const random=seed(5362+side),tufts=actor.square?12:19
    const point=(u,t=0)=>{
       const k=2*u-1
       const x=(ex+a+u*(ew*(actor.creases?1.217:.949)-a))*side
       const knit=actor.lash&&!actor.diner?-8.164+side*3.918:actor.lash?-7.18+side*3.123:actor.lightFreckles?-6.37+side*2.94:-1.992
       const lift=which&&which!==side?0:raise
       const y=ey+h+b*(1-sq(k))+(c+ew*l)*k+asym*side+lift*(1-.87*u*u)*10.6+
          reading*(knit*(1-u)-2.018*sin(PI*u))
       const v=pow(.007+4*u*(1-u),.398)*(1.31-.866*u)
       const y1=y+t*v*r
       // Continue the brow over the projecting lid in a scowl.
       const socket=actor.creases||actor.square
       const bulge=socket?14.7*g((abs(x)-ex)/(.898*ew),(y1-ey-1.237)/14.512):actor.lash&&!actor.diner?5.11*g((abs(x)-ex)/(.916*ew),(y1-ey-2)/15.78):0
       return [x,y1,f.z(x,y1)+.54+.886*(1-t*t)*v+bulge]
    }
    result.patch(32,6,(u,t)=>{
       const p=point(u,t*2-1)
       return [...p,tint(color,.92+.273*t)]
    },side<0)
    for(let j=0;j<tufts;j++){
       const u=random()*.87,span=.106+random()*.082
       const t=random()*2.63-1.26
       const curve=[]
       for(let i=0;i<4;i++){
          const pos=point(min(.999,u+span*i/3),t+.731*(i/3-.5))
          curve.push([pos[0],pos[1],pos[2]+.071,i===3?.02:.224])
       }
       result.stroke(curve,tint(color,.664+random()*.831),4,4)
    }
 }
 return result
}

// The corners, cupid's bow and curved upper row of teeth are drawn from
// one aperture. Even at the extremes of speech the teeth remain inside.
export function lips(actor,f,talk=0,d=1,joy=0,reading=0,purse=0){
 const p=new Surface(d)
 const [my,width,arch,open,lower,slope,upperLip,bottomLip]=actor.mouth
 const w=width*mix(1+.117*joy-(actor.lash&&!actor.diner?.18:.089)*reading,actor.creases?.66:.488,purse)
 const dark=pigment(0x3a1114),enamel=pigment(0xfffbeb)
 const grin=actor.diner?8.864:actor.lightFreckles?3.24:actor.creases?6.184:6.673
 const expression=u=>mix(f.smile(u*w),my+.997-(actor.lash?(actor.diner?2.611:1.418):-4.728)*u*u+.886*u,reading)+
    talk*(1.02-1.83*u*u)+joy*(.33+grin*u*u)
 const yAt=u=>mix(expression(u),my+1.22-(actor.creases?6.37:1.13)*u*u+.746*u,purse)
 const height=u=>pow(max(0,1-u*u),mix(.838,.517,purse))
 const upper=u=>yAt(u)+height(u)*mix(mix(open,.037,reading)+talk*2.931,actor.creases?3.2:6.47,purse)
 const under=u=>yAt(u)-height(u)*mix(mix(lower,.024,reading)+talk*5.36,actor.creases?5.68:7.46,purse)
 const curve=(u,y)=>f.z(u*w,y)+mix(-.81,1.72+.722*height(u),1-ease(.851+.103*purse,1,abs(u)))-.672*purse*height(u)
 p.patch(48,6,(s,t)=>{
   const u=sin((s-.5)*PI)
   const y=mix(under(u),upper(u),t)
   const colour=wash(dark,pigment(0x983a3b),.53*ease(.437,0,t)*height(u))
   return [u*w,y,curve(u,y),colour]
 })
 if(!actor.diner){
    // The tongue sits just inside the cup of the lower lip.
    p.patch(31,7,(s,t)=>{
       const u=.756*sin((s-.5)*PI)
       const room=upper(u)-under(u)
       const y=under(u)+room*(.051+.211*(1-(u/.757)**2)*t)
       const light=.63+(.46+.36*sin(t*PI))*g(u/.417)-.076*g(u/.043)
       const wet=.296*g((u+.192)/.212,(t-.644)/.261)
       const depth=curve(u,y)+.263+.213*sin(t*PI)-.914*(1-ease(.768,4.23,room))
       return [u*w,y,depth,tint(pigment(0x9d3b3b),light+wet)]
    })
 }
 const teeth=actor.lightFreckles?.837:actor.lash?.632:.423
 p.patch(45,6,(s,t)=>{
    const u=sin((s-.5)*PI)*teeth
    const a=abs(u)/teeth
    const size=(upper(u)-under(u))*(actor.lightFreckles?.539:actor.lash?.483:.23)*pow(1-a*a,.42)*(1-.914*purse)
    const separation=pow(.5+.5*cos((u+1)*8*PI+u*u),9)
    const y=upper(u)-size*t*(1-.088*separation)
    const shadow=(.752+.29*sin(t*PI))*(1-a*a*.35)*(1-.159*separation)
    return [u*w,y,curve(u,y)+.451+.614*sin(t*PI)-purse*1.621,tint(enamel,shadow)]
 },true)
 for(const sign of [-1,1]){
   const high=sign===1
   // Mark the near edge of the lower lip in every expression grid.
   // The tasting spoon follows this vertex after the morph has run.
   if(!high){
      const n=Math.max(3,Math.round(48*d)),h=Math.max(1,Math.round(12*d))
      p.contact=p.p.length/3+(n+1)*Math.round(.279*h)+Math.round(n/2)
   }
   p.patch(48,12,(s,t)=>{
      const u=sin((s-.5)*PI),amount=pow(max(0,1-u*u),.462)
      const border=high?upper(u):under(u)
      const cupid=high?1-.199*g(u/.18):1
      const size=high?upperLip:bottomLip
      const taper=size*amount*cupid*(actor.creases&&!actor.diner?(high?1.077:1.178):actor.lash&&!actor.diner?(.759+.459*g(u/.547)):1)
      const fade=1-ease(.811,1,abs(u))
      const y=border+(taper+3.76*fade)*t*sign
      const x=w*u+u*t*1.43
      const base=f.z(x,y),lip=mix(curve(u,border),base,.369*t)+.319+sin(PI*pow(t,.701))*size*(actor.lightFreckles&&!actor.diner?.442:actor.lash&&!actor.diner?.369:.611)*amount
      const shade=high?.803:.985+.167*g((t-.286)/.15)+.123*g((t-.259)/.106,(u+.197)/.373)
      const chief=actor.creases&&!actor.diner
      const lipColour=chief?tint(wash(f.lip,f.skin,high?.071:.393),high?.749+.104*t:.943+.183*g((t-.429)/.161)):tint(wash(f.lip,f.blush,high?.149:.675),shade)
      const inner=actor.creases?wash(dark,lipColour,.766):actor.square&&!actor.diner?wash(dark,lipColour,.619):actor.lash&&!actor.diner?wash(dark,lipColour,.686):dark
      const finish=f.foundation(x,y,1,true)[3]
      f.margin?.(p,[x,y],ease(.499,.798,t))
      const edge=chief?ease(.254,.958,t):actor.lash&&!actor.diner?ease(.346,.934,t):ease(.449,.961,t)
      const c=wash(wash(inner,lipColour,ease(.024,.226,t)),finish,edge)
      return [x,y,mix(lip,base-.64,chief?ease(.016,.94,t):ease(.156,.98,t)),tint(c,1-.379*sq(1-t)*u*u)]
   },!high)
 }
 if(actor.creases)for(const side of [-1,1]){
   // The pencil moustache follows the exaggerated frown in profile.
   const points=[[3.61,62.11,.136],[5.21,59.2,.431],[6.54,57.07,.839],[8.81,56.32,.842],[12.67,54.43,.927],[19.67,51.22,.687],[26.87,46.24,.146]]
   p.stroke(points.map(([x,y,r])=>[side*x,y+2*talk,f.z(x,y)+2.343,.817*r]),wash(pigment(actor.brow),f.blush,.342),6,22)
 }
 return p
}
