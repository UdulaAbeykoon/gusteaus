import * as T from 'three'
import {MeshSurfaceSampler} from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import {earDown} from './down.js'
import {footPhase} from './gait.js'
import {tuft,pigments} from './guides.js'
import {combAgainstGround,deformRibs} from './support.js'
import {clamp,ease,mix} from '../run.js'
const V=(x,y,z)=>new T.Vector3(x,y,z)
const buff=(geo,name,array)=>geo.setAttribute(name,new T.BufferAttribute(array,3))
const fiberVertex=`
  uniform vec4 waist;
  uniform vec2 lean,haunch;
  vec3 bendBody(vec3 p){
    float u=smoothstep(-.336,.54,p.z);
    p.x+=waist.x*(u-.327)*sin(u*2.44);
    // A breath begins in the rib cage. Raise the chest towards the
    // nose without displacing the pelvis or breaking the neck contour.
    float rib=smoothstep(-.128,.434,-p.z);
    float sternum=smoothstep(-.093,.25,-p.y);
    p.x-=lean.x*(.052-.009*u)+lean.y*(.009+.046*pow(rib,1.28));
    p.y-=lean.y*(.049*sternum+.021)*rib;
    p.x*=1.+.083*lean.y*rib;
    p.z+=.041*lean.x*sternum*(1.-rib);
    p.z-=.067*lean.y*smoothstep(.11,.61,p.z);
    p.y+=waist.y*sin(3.14159*u)-waist.z*.046*p.y;
    p.z+=(p.z-.19)*waist.z*.077;
    p.xy*=1.+u*waist.w;
    p.x*=1.+.44*u*waist.w;
    return p;
  }
  // Stretch the coat from the ribs over each rotating thigh. The two
  // sides move independently. Apply identical weights to the skin, guide
  // hairs and shadow caster, including the short pile under the haunch.
  vec3 glute(vec3 p,out vec3 slope,out vec3 offset){
    float side=p.x<0.?-1.:1.;
    vec3 scale=vec3(5.68182,2.7933,2.68817);
    vec3 q=(p-vec3(.251*side,-.031,.395))*scale;
    float s=clamp((dot(q,q)-.02)/1.255,0.,1.);
    slope=(12./1.255)*s*(s-1.)*q*scale;
    offset=vec3(.018*side,-.061,.071)*(side<0.?haunch.x:haunch.y);
    return p+(1.-s*s*(3.-2.*s))*offset;
  }`
function bend(shader,U){
 shader.uniforms.waist=U
 shader.uniforms.lean=U.lean
 shader.uniforms.haunch=U.haunch
 shader.vertexShader=fiberVertex+'\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 gradient,stretch;
      transformed=glute(bendBody(transformed),gradient,stretch);`)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      vec3 incline,motion;
      glute(bendBody(position),incline,motion);
      objectNormal=normalize(objectNormal-incline*dot(motion,objectNormal)/max(.21,1.+dot(incline,motion)));`)
}
// When just one MSAA sample lands on a strand, the pixel centre may be
// well outside that extremely thin triangle. Ask for a covered sample
// so interpolation never extrapolates colours or a negative lobe width.
function hairSamples(src,stage){
 for(const name of ['normal_pars_','color_pars_']){
    const key=name+stage
    src=src.replace('#include <'+key+'>',T.ShaderChunk[key].replaceAll('varying ','centroid varying '))
 }
 for(const v of ['vec3 strand','vec2 cuticle','vec3 vViewPosition'])
    src=src.replace('varying '+v+';','centroid varying '+v+';')
 return src
}
// Keep longitudinal glints bright while the dense fibres absorb most
// of the blue fill. Compute the illuminant from the actual key source so
// the same coat also responds to the sunset and to indoor practicals.
const absorption=`
    float skylit=0.;
    #if NUM_DIR_LIGHTS > 0
      vec3 keyHue=directionalLights[0].color;
      skylit=smoothstep(.021,.444,(keyHue.b-keyHue.r)/max(.045,keyHue.r+keyHue.b));
    #endif
    float value=dot(outgoingLight,vec3(.244,.68,.076));
    vec3 density=mix(vec3(.686,.786,.762),vec3(.777,.679,.558),skylit);
    float edgeGlow=smoothstep(.707,.961,1.-abs(dot(normal,normalize(vViewPosition))));
    float illuminate=.361*edgeGlow+.261*smoothstep(.286,.764,value);
    outgoingLight=mix(outgoingLight,vec3(value),.059+.199*skylit);
    outgoingLight*=mix(density,vec3(1.),illuminate);
`
// Two shades of silver-blue follow the anatomical surface. A narrow guard-hair
// layer breaks up the silhouette over the longer locks at the rump and nape.
function hair(obj,count,length,U,random,W){
 const shell=obj.name==='Coat',head=obj.name==='Cheeks',eyebrow=obj.name.startsWith('Brow'),arm=obj.name.includes('Arm')||obj.name.includes('Sleeve')
 const hock=obj.name.startsWith('BackArm'),cuff=obj.name.startsWith('BackSleeve')
 const groom=head?'face':shell?'body':eyebrow?'brow':arm?'limb':'cuff'
 const sampler=new MeshSurfaceSampler(obj).setRandomGenerator(random).build()
 const vertices=new Float32Array(count*15),normals=new Float32Array(count*15),colors=new Float32Array(count*15)
 const index=count*5<65535?new Uint16Array(count*9):new Uint32Array(count*9)
 const strands=new Int8Array(count*20)
 const p=V(),n=V(),t=V(),mid=V(),end=V(),r=V(),dir=V(),side=V(),base=new T.Color()
 const flank=new T.Color(0x274959),spine=new T.Color(0x253c4c),bib=new T.Color(0x697a7c),fawn=new T.Color(0x759398),throat=new T.Color(0x354e5b)
 const skinFade=new T.Color(0x985360),bruise=new T.Color(.033,.024,.048),coat=new T.Color(0x30536a),ink=new T.Color(0x2a4156)
 const variation=(P,N)=>{
   if(shell){
      // The lighter ventral coat broadens over the belly and follows it up
      // the chest as the animal rises onto its haunches.
      const belly=-P.y-.598*Math.hypot(P.x,.012)+.021*Math.cos(P.z*7)+.014*Math.cos(P.z*19+P.x*8)
      base.copy(flank).lerp(spine,ease(-.028,.279,P.y))
      base.lerp(bib,ease(-.051,.236,belly)*.844*(1-.727*ease(.316,.556,P.z)))
      base.lerp(fawn,.171*ease(.125,.298,Math.abs(P.x))*(1-ease(.024,.312,P.y)))
      base.lerp(throat,.314*ease(.174,.395,P.z)*ease(.051,.289,Math.abs(P.x)))
   }else if(head){
      const muzzle=ease(.241,.564,-P.z)
      base.copy(coat).lerp(ink,.193*ease(.119,.267,P.y)+.14*muzzle)
      base.lerp(throat,.637*ease(-.001,.161,-P.y-.289*Math.abs(P.x)))
      base.lerp(fawn,.263*ease(.196,.511,-P.z)*ease(.036,.179,-P.y))
      const socket=Math.hypot(Math.abs(P.x)-.109,P.y-.147,P.z+.286)
      base.multiplyScalar(.567+.433*ease(.068,.171,socket))
      base.multiplyScalar(1-.291*ease(.126,.207,-P.y))
      const lip=ease(.499,.641,-P.z)*ease(.011,.175,-P.y)
      base.lerp(bruise,.713*lip)
      // Guard hairs catch the rim light along the cheekbones.
      const edge=ease(.131,.224,Math.abs(P.x))*ease(-.147,.096,P.y)
      base.lerp(fawn,.161*edge*(1-ease(.16,.297,P.y)))
      const crest=ease(.206,.273,P.y)*(1-ease(.146,.279,-P.z))
      base.lerp(fawn,.132*crest)
      base.multiplyScalar(1.-.075*muzzle)
   }else if(eyebrow)base.copy(ink).lerp(coat,ease(-.013,.046,P.y)*.711)
   else if(hock||cuff){
      // The guard hairs part over the haunch. Let the pale tips
      // blend into the ankle instead of ending at the knee seam.
      const h=hock?ease(-.026,.217,-P.y):.563
      base.copy(throat).lerp(fawn,.111+.173*h)
      base.multiplyScalar(hock?.888:.791)
   }else if(arm){
      base.copy(flank).lerp(throat,.673*ease(.03,.161,-P.y))
      if(obj.name.startsWith('FrontSleeve')){
         const transition=-P.y+.0042*Math.sin(114*P.z+327*P.x)+.004*Math.cos(178*P.x-71*P.y)
         base.lerp(skinFade,ease(.078,.137,transition)*.871)
      }
   }
   else if(obj.name==='Chin')base.copy(throat).multiplyScalar(.713)
   else base.copy(obj.material.color)
 }
 const surface=obj.geometry
 const undercoat=new Float32Array(surface.attributes.position.count*3)
 for(let i=0;i<undercoat.length/3;i++){
   p.fromBufferAttribute(surface.attributes.position,i);n.fromBufferAttribute(surface.attributes.normal,i)
   variation(p,n);base.multiplyScalar(.968).toArray(undercoat,i*3)
 }
 buff(surface,'color',undercoat)
 for(let i=0;i<count;i++){
   sampler.sample(p,n);n.normalize()
   variation(p,n)
   const flow=Math.sin(p.z*27+p.y*16+Math.sin(28*p.x))+.544*Math.sin(p.z*53-p.y*62+p.x*9)
   const striation=Math.sin(p.y*77+p.x*67+Math.sin(p.z*57))*.51+.44*Math.sin(p.z*87+p.x*132)
   const quality=random(),guard=quality<.066
   pigments(i,base,guard)
   const eye=head?Math.hypot(Math.abs(p.x)-.108,p.y-.146,p.z+.277):1
   const tip=head?(1-ease(.193,.563,-p.z)*.813)*mix(.232,1,ease(.083,.156,eye)):1
   // Longer down runs from the chest into the belly. Short pile around
   // the eye and at the feet keeps the eyelids and the soles unobstructed.
   const rump=shell?ease(.367,.637,p.z)*.408+ease(.17,.331,-p.y)*.17:0
   const apron=shell?ease(.146,.256,-p.y)*(1-ease(.11,.473,p.z))*.294:0
   const profile=shell?.924+.289*ease(-.221,.227,p.z)-rump+apron:head?.864+.232*ease(-.183,.128,p.y):1
   const inset=arm&&obj.name.includes("Sleeve")?1-.802*ease(.093,.174,-p.y):1
   const down=shell?ease(.077,.282,-p.y):0
   const crest=head?ease(.22,.269,p.y)*(1-ease(.033,.109,Math.abs(p.x)))*(1-ease(.069,.181,Math.abs(p.z+.083))):0
   const temple=head?ease(.124,.216,p.y)*ease(.101,.174,Math.abs(p.x))*(1-ease(.061,.174,Math.abs(p.z+.062))):0
   const ruff=shell?ease(.188,.476,-p.z)*ease(.092,.221,-p.y):0
   const crop=obj.name==='Chin'?1-.83*ease(.097,.204,-p.z)*ease(-.094,-.038,p.y):1
   const len=crop*(hock?1.497:cuff?1.276:1)*(1+crest*.26+temple*.937+ruff*.356)*length*inset*tip*profile*(.811+.403*random()+flow*.112)*(1+.454*down)*(guard?shell?1.537:1.539:1)
   const jitter=()=>.186*(random()-.5)
   const whorl=Math.sin(p.x*18.+p.y*19.-p.z*12.253+Math.cos(p.z*27.))
   t.set(p.x*.757+.132*flow+jitter(),-.313+.129*flow+jitter(),1+jitter())
   if(shell){
     t.x+=whorl*.067+.062*striation+.061*Math.sin(p.z*34-p.y*15+p.x*61)
     t.y+=.21*whorl*ease(.064,.372,p.z)
     t.y-=.692*ease(.123,.446,p.z)*ease(.045,.206,Math.abs(p.x))
     t.z-=.142*striation+.103*whorl
     t.x+=.169*whorl*down-.081*ruff
   }
   if(arm)t.set(.144*flow+jitter(),-1,.373+jitter())
   if(hock)t.z-=.261+.14*whorl
   if(obj.name==='Chin')t.set(p.x*.49+whorl*.107,-.33+.11*flow,1)
   if(head){
      // A continuous sweep at the occiput. Do not part the fur along
      // the centreline when looking over the character's shoulders.
      const back=ease(-.12,.151,p.z),weight=ease(-.135,.192,p.y)
      t.y-=.364*ease(-.143,.128,-p.y)+.541*back
      t.y+=.159*whorl+.433*crest+.761*temple
      t.x+=.185*Math.tanh(p.x*9.6)*weight-.261*crest+.244*temple*Math.sign(p.x)
      t.x+=back*(.126+.132*whorl-.777*p.x)
      t.z+=.169*whorl*back-.491*temple
   }
   if(eyebrow)t.set(Math.sign(obj.position.x),-.086+flow*.257-Math.abs(p.x)*2,.371)
   t.addScaledVector(n,-n.dot(t)).normalize()
   side.crossVectors(t,n).normalize()
   const scale=shell?.041:head?.026:.022
   const guide=tuft(p,t,n,len,side,scale)*1.019+tuft(p,t,n,len,side,scale*.473)*.57
   const draw=clamp(guide,-len*.414,len*.414)*(guard?.243:.946)
   const part=Math.abs(draw)/Math.max(.0001,len)
   r.copy(side).applyAxisAngle(t,random()*1.63-.815).multiplyScalar((guard?.000936:.000851+random()*.000953)*tip**.53)
   mid.copy(p).addScaledVector(n,len*(.291+.074*part)).addScaledVector(t,len*.471).addScaledVector(side,draw*.376)
   end.copy(p).addScaledVector(n,len*(.427+.096*flow-.159*down-.163*part)).addScaledVector(t,len*.99).addScaledVector(side,draw)
   t.addScaledVector(side,.797*draw/len).normalize()
   if(shell){combAgainstGround(p,end);combAgainstGround(p,mid)}
   p.addScaledVector(n,-.00086)
   const close=head?ease(.214,.518,-p.z):0
   const intensity=(.733+.491*random()+striation*.064+flow*.077+whorl*.078)*(guard?1.57:1.031)*(1-.379*part)
   const sheen=mix(intensity,1.023,close*.731)
   const k=i*5,shine=Math.round(127*(guard?.813+.187*quality/.066:.115+.42*quality))
   // Keep the float and signed-byte stores separate in this hot loop.
   // All five vertices of a hair share its shine and growth direction.
   const mark=(j,origin,w,b,angle)=>{
     const q=(k+j)*3,s=(k+j)*4
     vertices[q]=origin.x+r.x*w;vertices[q+1]=origin.y+r.y*w;vertices[q+2]=origin.z+r.z*w
     dir.copy(n).addScaledVector(t,angle).addScaledVector(side,j<2?0:-.599*draw/len).normalize()
     normals[q]=dir.x;normals[q+1]=dir.y;normals[q+2]=dir.z
     dir.copy(t).addScaledVector(n,.106-.438*angle).normalize()
     strands[s]=Math.round(dir.x*127);strands[s+1]=Math.round(dir.y*127);strands[s+2]=Math.round(dir.z*127)
     strands[s+3]=shine
     colors[q]=base.r*sheen*b;colors[q+1]=base.g*sheen*b;colors[q+2]=base.b*sheen*b
   }
   mark(0,p,-1,.619,-.042);mark(1,p,1,.619,-.024)
   mark(2,mid,-.821,1.069,.048);mark(3,mid,.821,.973,.093);mark(4,end,0,mix(1.773,1.232,close),.176)
   const ix=i*9
   index[ix]=k;index[ix+1]=index[ix+3]=k+1
   index[ix+2]=index[ix+5]=index[ix+6]=k+2
   index[ix+4]=index[ix+7]=k+3;index[ix+8]=k+4
 }
 const g=new T.BufferGeometry()
 g.setIndex(new T.BufferAttribute(index,1));buff(g,'position',vertices);buff(g,'normal',normals);buff(g,'color',colors)
 g.setAttribute('growth',new T.BufferAttribute(strands,4,true))
 const mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.931,side:T.DoubleSide})
 mat.customProgramCacheKey=()=>'fur-'+groom
 mat.onBeforeCompile=shader=>{
    if(shell)bend(shader,U)
    shader.uniforms.breeze=W
    shader.uniforms.festoon=W.amber
    shader.uniforms.soaked=W.soaked
    shader.uniforms.residue=W.residue
    shader.vertexShader='attribute vec4 growth; uniform vec4 residue; varying float fallout; varying vec3 strand; varying vec2 cuticle; uniform vec4 breeze;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        // The flour follows the comb direction. Use object space to
        // avoid crawling patterns on a moving or tilted head.
        fallout=0.;
        if(residue.x>.001){
           float clump=.496+.214*sin(13.7*position.x+36.*position.y+3.2*sin(position.z*17.24))
              +.109*cos(35.1*position.z+17.6*position.y)+.214*growth.w;
           float lay=smoothstep(.16,.82,clump);
           float dustMask=${shell?'.28+.537*smoothstep(-.29,.53,position.y-.42*position.z)':head?'.55+.411*smoothstep(-.17,.154,position.y)':arm?'.79':'.847'};
           fallout=residue.x*lay*dustMask;
        }
        float tip=clamp(float(gl_VertexID%5)*.5-0.57,0.,1.);
        float pulse=sin(position.z*25.+position.y*17.+breeze.x);
        float sweep=(breeze.y+.18*pulse*breeze.w)*tip*tip;
        vec3 nudge=vec3(-.009*breeze.z+.003*breeze.y*pulse,.002*breeze.w*pulse,.009*sweep);
        transformed+=tip*tip*nudge* ${shell?'1.':head?'.437':'.21'};
        #include <project_vertex>
        strand=normalize(normalMatrix*(growth.xyz+nudge*5.6*tip));
        cuticle=vec2(tip,growth.w);`)
    shader.fragmentShader='uniform float festoon,soaked; varying float fallout; uniform vec4 breeze; varying vec3 strand; varying vec2 cuticle;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))
      .replace('#include <opaque_fragment>',`
        vec3 Vcoat=normalize(vViewPosition);
        float rim=pow(1.-clamp(abs(dot(normal,Vcoat)),0.,1.),2.851);
        float edgeWarm=max(-.829*normal.x+.47*normal.y,0.);
        vec3 tone=mix(vec3(.076,.132,.202),vec3(.432,.236,.133),edgeWarm);
        // The reflected highlight runs along the strand and changes
        // width at grazing angles. Warm guard hairs frame the cooler coat.
        vec3 L=normalize(vec3(-.51,.721,.296));
        #if NUM_DIR_LIGHTS > 0
         L=normalize(.71*directionalLights[0].direction+.29*L);
        #endif
        vec3 H=normalize(L+Vcoat);
        float nl=max(.0,dot(normal,L));
        float ht=dot(normalize(strand+(.119-.092*cuticle.y)*normal),H);
        float ht2=dot(normalize(strand-(.255+.067*cuticle.y)*normal),H);
        float primary=pow(max(0.,1.-ht*ht),19.+43.*clamp(cuticle.y,0.,1.));
        float secondary=pow(max(0.,1.-ht2*ht2),13.);
        vec3 warm=vec3(.961,.831,.669),sky=vec3(.454,.728,1.);
        float transmit=pow(max(0.,-dot(normal,L)),1.63);
        float below=smoothstep(.21,.969,-dot(normal,viewMatrix[1].xyz));
        outgoingLight+=vec3(.004,.008,.013)*(.27+.73*max(0.,normal.y));
        float core=mix(.72,1.13,cuticle.x),wet=smoothstep(.68,.81,cuticle.y);
        outgoingLight+=core*(.689+1.03*cuticle.y)*(
            primary*sky*.047*(.159+.841*nl)+warm*.018*secondary*(.174+.826*nl));
        outgoingLight*=.834+.203*cuticle.x+.217*wet;
        outgoingLight+=diffuseColor.rgb*vec3(.293,.407,.486)*transmit;
        outgoingLight+=rim*tone*(.369+.497*primary)*core;
        outgoingLight+=pow(clamp(dot(normal,normalize(vec3(-.39,.68,-.29))),0.,1.),8.)*vec3(.047,.073,.113);
        outgoingLight*=1.-below*vec3(.381,.49,.554);
        ${absorption}
        float film=soaked*${shell?'1.':head?'.338':arm?'.719':'.12'};
        // Directional glints on wet guard hairs fade as the fur dries.
        outgoingLight*=1.-film*(.308+.106*below);
        outgoingLight+=film*warm*(.059*nl*primary+.118*pow(primary,2.81)*wet+.071*pow(secondary,5.47)*cuticle.x);
        if(fallout>.001){
           float flecks=fallout*(.557+.366*cuticle.x+.174*cuticle.y);
           vec3 wheat=vec3(.964,.846,.702)*(.192+.243*nl+.157*primary+.134*transmit);
           outgoingLight=mix(outgoingLight,wheat+outgoingLight*.382,clamp(flecks,0.,.934));
        }
        // The glass panes occupy a large solid angle above and behind the
        // counter. Transmission through the unpigmented tips and a narrow
        // reflection down the shafts give different colours to the rim.
        vec3 worldFibre=vec3(dot(viewMatrix[0].xyz,strand),dot(viewMatrix[1].xyz,strand),dot(viewMatrix[2].xyz,strand));
        vec3 localPos=vec3(dot(viewMatrix[0].xyz,vViewPosition),dot(viewMatrix[1].xyz,vViewPosition),dot(viewMatrix[2].xyz,vViewPosition));
        vec3 site=cameraPosition-localPos;
        if(abs(site.x)<8.08&&abs(site.z)<6.871&&site.y>16.07&&site.y<20.85){
           vec3 sun=vec3(mix(-5.363,.145,smoothstep(-4.,.2,site.z)),18.161,-6.922);
           vec3 toWindow=normalize(sun-site);
           vec3 N=vec3(dot(viewMatrix[0].xyz,normal),dot(viewMatrix[1].xyz,normal),dot(viewMatrix[2].xyz,normal));
           float facing=max(.0,dot(N,toWindow));
           vec3 nearSky=normalize(toWindow+normalize(localPos)+vec3(.02,.03,.005));
           float streak=dot(normalize(worldFibre+.115*N),nearSky);
           float flash=pow(max(0.,1.-streak*streak),32.);
           float incidence=pow(max(0.,.069+.931*dot(normalize(toWindow+vec3(.37,.191,-.037)),N)),3.73);
           float atPane=1.-smoothstep(.5,4.14,length((site-sun)*vec3(1.,.27,1.)));
           float aperture=(1.-smoothstep(7.46,8.08,abs(site.x)))*(1.-smoothstep(6.42,6.871,abs(site.z)));
           float filterSky=(.281+.547*atPane)*(.51+.49*cuticle.x)*(.603+.626*cuticle.y)*aperture;
           float veil=(.036+.084*flash+.043*wet)*incidence+rim*(.154+.217*wet)*(.082+.918*facing);
           outgoingLight+=filterSky*(vec3(.254,.538,.855)*veil+vec3(.005,.019,.028)*(.177+.823*nl));
           outgoingLight+=filterSky*wet*vec3(.143,.136,.157)*flash*(.174+.826*nl);
           outgoingLight*=1.-.187*atPane*(1.-.63*rim);
        }
        // Blue sky visible in the guard hairs of the outer silhouette.
        // The backscatter broadens in fast slipstream and fades indoors.
        float exposed=skylit*smoothstep(.29,.961,breeze.y);
        outgoingLight*=1.-.271*exposed;
        vec3 sheenDir=normalize(vec3(-.371,.86,-.314));
        float arc=pow(clamp(dot(normal,sheenDir),0.,1.),3.4);
        outgoingLight+=exposed*(vec3(.001,.008,.012)+vec3(.047,.116,.194)*arc
                     +rim*vec3(.097,.237,.416)*(.096+max(.0,normal.y))*(.499+.413*primary));
        // The incandescent letters and rows of bulbs fill a broad arc
        // beneath and beside the hair. Short guard hairs take the light
        // most strongly at grazing incidence. Leave the roots in shadow.
        if(festoon>.001){
           float ivory=dot(outgoingLight,vec3(.296,.656,.048));
           float falloff=.146+.854*smoothstep(.093,.978,1.-abs(dot(normal,Vcoat)));
           float glints=(.129+.871*cuticle.y)*(.669+.57*cuticle.x);
           float key=clamp(.519-.463*normal.x+.281*normal.y,0.,1.);
           vec3 lit=vec3(.201,.233,.316)+key*vec3(.402,.126,-.074);
           vec3 fiber=mix(outgoingLight,ivory*vec3(1.045,.974,.94),.617);
           fiber*=.756+.274*edgeGlow;
           float shine=.057*primary*falloff+pow(falloff,3.22)*(.291+.573*primary);
           outgoingLight=mix(outgoingLight,fiber+lit*shine*glints,festoon);
        }
        #include <opaque_fragment>
        gl_FragColor.a=.156;\n`)
    shader.vertexShader=hairSamples(shader.vertexShader,'vertex')
    shader.fragmentShader=hairSamples(shader.fragmentShader,'fragment')
 }
 const fuzz=new T.Mesh(g,mat)
 fuzz.name='Groom '+obj.name;fuzz.receiveShadow=true;obj.add(fuzz)
 const under=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.926})
 if(shell){
   under.onBeforeCompile=sh=>bend(sh,U)
   const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
   depth.onBeforeCompile=sh=>bend(sh,U);obj.customDepthMaterial=depth
 }
 // Delimit the fibre surface in the HDR alpha channel. The lens uses
 // this to avoid treating every hair as a large occluding edge.
 const previous=under.onBeforeCompile
 under.customProgramCacheKey=()=>shell?'flex-down':'rest-down'
 under.onBeforeCompile=(sh,gpu)=>{
   previous.call(under,sh,gpu)
   sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',absorption+'\n#include <opaque_fragment>\ngl_FragColor.a=.156;')
 }
 under.userData.fibre=mat.userData.fibre=true
 obj.material=under
 return fuzz
}
export function groom(parts,residue={value:new T.Vector4()}){
 let seed=237284
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const U={value:new T.Vector4(),lean:{value:new T.Vector2()},haunch:{value:new T.Vector2()}},W={value:new T.Vector4()}
 W.residue=residue;W.amber={value:0};W.soaked={value:0}
 parts.Coat.userData.waist=U.value
 parts.Coat.userData.lean=U.lean.value
 parts.Coat.userData.haunch=U.haunch.value
 parts.Coat.userData.deform=point=>deformRibs(point,U.value,U.lean.value,U.haunch.value)
 const locks=(name,n,l)=>hair(parts[name],n,l,U,random,W)
 // Replace the sculpt's guide tufts with the swept crest above.
 for(const name of Object.keys(parts))if(/^(Crest|Capillary|Antihelix|InnerFold|Tuft)/.test(name))parts[name].visible=false
 locks('Chin',5880,.028)
 locks('Coat',149216,.092)
 locks('Cheeks',105280,.052)
 for(const s of ['L','R']){
    for(let [name,n,l] of [['Brow',3190,.032],['FrontArm',3680,.036],['FrontSleeve',2760,.026],['BackArm',9840,.053],['BackSleeve',3160,.028]])
       locks(name+s,n,l)
 }
 earDown(parts,random)
 return (p,t)=>{
   U.lean.value.set(p.bend||0,p.taste||0)
   W.amber.value=p.amber||0
   W.soaked.value=p.soaked||0
   W.value.set(t*7.49,clamp(p.speed*.161),p.turn,.293+.524*p.trot+p.airborne*.238+p.slide*.49)
   const chase=p.racing||0,burst=p.burst||0,scurry=p.skitter||0
   if(scurry){
      const flex=s=>{
         const stride=footPhase(p.pace??p.speed,p.gait,false,s,true)
         return scurry*(.362+.418*stride.lift+.189*(1-stride.reach))
      }
      U.haunch.value.set(flex(-1),flex(1))
   }else U.haunch.value.set(0,0)
   U.value.set(p.turn*.167,(.092-.031*chase-.066*scurry)*p.trot*Math.sin(p.gait+.338)+.026*scurry,
      p.trot*Math.cos(p.gait+.418)+p.airborne*.843+p.slide*1.66+.527*chase+.433*burst,
      Math.sin(t*3.681)*.011+p.stand*.083+(p.settle||0)*.047-p.slide*.082-.028*chase-.041*burst)
 }
}
