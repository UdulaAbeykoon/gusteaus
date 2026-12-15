import * as T from 'three'
import {expressionWeights} from './performance.js'
import {sightline,vitality} from './fixation.js'
import {icing} from './flour.js'
import {hairMotion} from './sway.js'
import {portraitHair} from './locks.js'
import {toque} from './toque.js'
import {portraits} from './portraits.js'
import {contour} from './sculpt.js'
import {irisGlass} from './expression.js'
import {takeFeatures} from './preparation.js'
import {piece,ease,clamp,sin,mix} from './atelier.js'
export function dermis(m,a){
 const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.684})
 skin.customProgramCacheKey=()=>'warm-cheeks-2'
 skin.onBeforeCompile=s=>{
    const ear=a?.earPos??[0,100,0,0]
    s.uniforms.pinna={value:new T.Vector3(ear[0],ear[1],ear[3])}
    s.vertexShader='varying vec3 vPortrait;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPortrait=position;')
    s.fragmentShader='uniform vec3 pinna;varying vec3 vPortrait;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec3 q=fract(floor(vPortrait*1.27)*vec3(.1071,.1537,.0974));
       q+=dot(q,q.zxy+19.91);
       float pore=fract((q.y+q.z)*q.x)-.5;
       float closeUp=1.-smoothstep(.292,1.84,length(fwidth(vPortrait)));
       diffuseColor.rgb*=1.+.073*pore*closeUp;
       float lobe=0.;
       if(pinna.z>1.){
           vec3 l=vec3(abs(vPortrait.x),vPortrait.yz);
           lobe=smoothstep(pinna.x-4.,pinna.x+pinna.z*.916,l.x)*
                 (1.-smoothstep(23.,44.,abs(l.y-pinna.y)))*
                 (1.-smoothstep(27.,53.,abs(l.z)));
       }
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       float noseGloss=smoothstep(110.,141.,vPortrait.z)*(1.-smoothstep(76.,137.,vPortrait.y));
       roughnessFactor=clamp(roughnessFactor-.129*noseGloss+.079*pore*closeUp,.324,.861);
    `).replace('#include <opaque_fragment>',`
       float wrap=1.-abs(dot(normal,normalize(vViewPosition)));
       // Scatter warm light through thin skin, strongest at the outer ear.
       outgoingLight+=diffuseColor.rgb*vec3(.084,.047,.036)*(.289+wrap);
       outgoingLight+=vec3(.183,.042,.013)*lobe*(.726+wrap);
       outgoingLight+=diffuseColor.rgb*vec3(.058,.084,.131)*pow(wrap,4.261);
       #include <opaque_fragment>`)
 }
 return m.light(skin,'portrait')
}
export function portrait(m,who=0,d=1){
 const a=typeof who==='number'?portraits[who]:who
 const root=new T.Group()
 root.name=a.name;root.scale.setScalar(.001)
 const f=contour(a),gaze={value:new T.Vector3(0,0,.08)}
 const coat=dermis(m,a)
 const young=a.hair==='auburn'||a.hair==='bob'
 const {contact,parts}=takeFeatures(a,d)
 const jaw=piece(root,'Visage',parts.jaw,coat)
 const pupil={value:.697}
 const eye=piece(root,'Regard',parts.eye,irisGlass(m,a,gaze,pupil))
 const lid=piece(root,'Paupières',parts.lid,coat)
 const brow=piece(root,'Sourcils',parts.brow,coat)
 const mouth=piece(root,'Bouche',parts.mouth,coat)
 const hair=young&&!a.diner?hairMotion(a.hair==='bob'):null
 const whiskers=portraitHair(root,m,a,f,d,hair)
 const flour=!a.diner&&a.hair==='bob'?icing():null
 if(flour){
    const group=new Set()
    for(const child of root.children)if(child.isMesh&&child!==eye)group.add(child.material)
    for(const material of group)flour.apply(material)
 }
 const hat=toque(root,m,a,d)
 const seed=typeof who==='number'?who*2.313:0
 const rest=new T.Vector3()
 let held=0
 function emote(time,p={}){
    const t=time+seed
    const {surprise=0,talk=0}=p
    const {x,y,focus}=vitality(a,t,p)
    rest.set(x,y,focus)
    gaze.value.copy(rest)
    pupil.value=clamp(.66+.079*surprise+.048*(a.lightFreckles?1:p.joy||0)+.012*sin(t*2.01),.63,.811)
    const k=t*1.328+.519*sin(.732*t+1)
    const blink=Math.max(p.flinch||0,p.blink??ease(.9926,.99988,sin(k)))
    const smile=(1-blink)*clamp((p.joy||0)*.614+(p.squint||0))
    const study=clamp(p.study||0)*(1-surprise)*(1-(p.joy||0))
    const down=(1-blink-smile)*clamp((young?.313:.138)-(a.lightFreckles?1.438:1.82)*y-.184*surprise+study*(young?.112:.026),0,.817)
    held=1-blink-smile
    for(const o of [eye,lid]){
       const w=o.morphTargetInfluences
       w[0]=blink;w[1]=down;w[2]=smile
    }
    const {left,right,gasp,speak,joy,work}=expressionWeights(a,t,p,study)
    const weights=brow.morphTargetInfluences
    weights[0]=left;weights[1]=right;weights[2]=study
    for(const w of [mouth.morphTargetInfluences,jaw.morphTargetInfluences]){
       w[0]=speak;w[1]=joy;w[2]=gasp
    }
    if(young)mouth.morphTargetInfluences[3]=jaw.morphTargetInfluences[3]=work
    if(whiskers){
       const w=whiskers.morphTargetInfluences
       w[0]=speak;w[1]=joy;w[2]=gasp
    }
    flour?.weight(p.powder||0)
    hat?.animate?.(time,p)
 }
 function follow(position,amount,up=0){
    const p=sightline(a,position)
    const x=mix(rest.x,p.x,amount)
    const y=mix(rest.y,mix(p.y,.431,up),amount)
    gaze.value.set(x,y,mix(rest.z,p.focus*(1-.603*up),amount))
    for(const o of [eye,lid]){
       const w=o.morphTargetInfluences
       w[1]=mix(w[1],held*clamp(.231-1.197*y,0,.834),amount)
    }
 }
 const lipPoint=out=>mouth.getVertexPosition(contact,out)
 return {root,hat,emote,follow,gaze,hair,lipPoint}
}
