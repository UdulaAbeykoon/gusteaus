import * as T from 'three'
import {Surface,TAU,PI,pigment,mix,tint,ease,sin,cos,abs,profile,gaussian as g} from '../cast/atelier.js'
const {max,min}=Math
// The same seated rig can wear a shawl collar, a notched lapel or a
// double-breasted coat. The numbers are dyes for the lapel, neckwear,
// waistcoat and square, in that order.
const wardrobe={
 man:['stock',0x564332,0x751d2b,0x8a5734,0xddad65],
 lucien:['bow',0x192436,0x15131e,0x232231,0xfcecd1],
 oscar:['ascot',0x40202e,0x244357,0x682d3d,0xe1b36d],
 henri:['tie',0x24332e,0x7395a2,0x413b33,0xdeeae5],
 jules:['bow',0xebd7af,0x521937,0x642039,0x752844]
}
export function eveningWear(id){
 const outfit=wardrobe[id]
 if(!outfit)return
 const [style,coat,tie,vest,hank]=outfit
 return {style,coat:pigment(coat),tie:pigment(tie),vest:pigment(vest),hank:pigment(hank)}
}
// Offset the folded cloth from the changing slope of the chest.
const fit=profile([[-24,48,.002],[18,52,.005],[55,56,.0056],[88,63,.0044],
 [143,82,.0024],[211,99,.0017],[282,107,.00156],[365,111,.00193],[416,111,.00184],[478,114,.00184],[518,116,.0021],[592,102,.0025]])
function front(x,d){
 const [high,curve]=fit(d)
 return high-x*x*curve-10*g(x/38)*ease(41,152,d)
}
const flax=pigment(0xfff4e0),gold=pigment(0xe2b574),jet=pigment(0x221923)
const seam=1524
function piping(shape,line,col,width=.931,from=0,to=1){
 const thread=[]
 for(let i=0;i<=31;i++)thread.push([...line(mix(from,to,i/31)),width])
 shape.stroke(thread,col,5,41)
}
function coatFront(shape,{coat,tie,vest,hank,style},id){
 const dinner=style==='bow',peak=style==='ascot',formal=style!=='stock'
 const opening=peak?129:formal?219:207
 // A pleated linen bib sits inside a V of folded silk. Cover the front
 // placket all the way down to the jacket button.
 shape.patch(45,27,(u,v)=>{
    const d=mix(formal?15:39,337,v),x=(2*u-1)*((peak?39:53)+6*sin(v*PI))
    const ripple=.93*cos(x*.643)*ease(8,18,abs(x))
    const fold=.921+.077*ripple-.181*ease(32,55,abs(x))
    const weave=tint(flax,fold*(.81+.138*ease(7,67,d)))
    return [x,seam-d,front(x,d)+ripple+1.77-(formal?0:15*(1-ease(40,75,d))),weave,0.1+u*.8,v]
 },true)
 for(const s of [-1,1]){
    const edge=d=>min(68,max(-9,(opening-d)*.345))
    shape.patch(19,36,(u,v)=>{
       const d0=(peak?43:59)+(formal?3:27)*u
       const d=mix(d0,443,v)-18*ease(.89,1,v)*u
       const x=s*mix(edge(d)-(formal?0:5),77,u)
       const lip=2.8*sin(u*PI)+1.4*sin(u*6.9)-8*(1-ease(63,117,d))*ease(.47,.94,u)
       return [x,seam-d,front(x,d)+5+lip-(s<0?1:0),tint(vest,1-.31*ease(.6,.94,u)),u,v]
    },s>0)
    // The two coat skirts fold over the waistcoat and roll back
    // into the leather of the original jacket below the table.
    const skirt=(u,v)=>{
       const d=mix(133,533,v)
       const inner=49*(1-ease(197,346,d))+18*ease(394,541,d)-4
       const x=s*mix(inner,139-15*v,u)
       const flare=4.7*sin(PI*u)-24*ease(.63,.96,u)-19*(1-ease(136,232,d))
       const tuck=ease(488,530,d)*(6.5+11*u)
       return [x,seam-d,front(x,d)+12+flare-tuck+(s>0?1.46:0)]
    }
    shape.patch(19,43,(u,v)=>[...skirt(u,v),tint(coat,.687+.224*ease(.02,.29,u)-.185*v)],s>0)
    piping(shape,t=>skirt(0,t),tint(coat,.627),1.44,.42,.97)
    // The gorge folds back into the lapel. A narrow piping follows the
    // outer edge and the shoulder seam disappears underneath the collar.
    const lapel=(u,v)=>{
       const d=mix(13,334,v)
       const open=(dinner?64:61)*(1-v**1.59)-7*v
       const width=(dinner?54:69)*(sin(v*PI)**.671)
       const notch=peak?21*g((d-91)/20):dinner?0:-18*g((d-103)/6.2)
       const x=s*(open+(width+notch)*u+2.6)
       const fall=d+(dinner?5:11)*u-19*u*g((d-91)/11)*Number(peak)
       const round=4.5*sin(u*PI)+4.6*cos(v*PI*.5)+1.6*sin(u*8.69)
       const z=front(x,fall)+14+round-(s<0?1.86:0)-25*(1-ease(14,93,fall))
       return [x,seam-fall,z]
    }
    shape.patch(16,72,(u,v)=>{
       const t=1-.31*u+.11*sin(u*PI*1.8)-.093*ease(.78,1,v)
       return [...lapel(u,v),tint(coat,t),u+2,v]
    },s>0)
    piping(shape,t=>lapel(1,t),tint(coat,1.51),.976,.021,.969)
    piping(shape,t=>lapel(.018,t),tint(coat,.42),1.31,.045,.971)
 }
 const button=(x,d,z,w,c)=>{
    shape.egg(x,seam-d,z,w,w,2.81,c,null,14,8)
    shape.egg(x,seam-d,z+1.76,w*.743,w*.743,1.89,jet,null,14,8)
 }
 if(dinner)for(const d of [96,138,180])button(0,d,front(0,d)+4.2,4.8,gold)
 for(let d=opening+27;d<305;d+=50)button(0,d,front(0,d)+8,6.72,gold)
 button(1,351,front(0,351)+15,10.7,coat)
 button(1,416,front(0,416)+15,10.7,coat)
 // Folded pocket linen. Each point tucks into the same curved welt.
 const tuck=(u,v)=>{
    const x=78+u*66,d=226-12*u+v*14
    return [x,seam-d,front(x,d)+8.4+sin(v*PI)*1.769]
 }
 for(let i=0;i<3;i++){
    const peak=25-6*abs(i-1)+(id==='lucien'?-8:0)
    shape.patch(14,10,(u,v)=>{
       const x=79+i*14+u*32+v*(16-23*u)
       const d=234-(x-78)*.18-peak*v
       return [x,seam-d,front(x,d)+4.37+i*.767+1.07*sin(TAU*u),tint(hank,.686+.231*v+.111*sin(6*u))]
    })
 }
 shape.patch(21,5,(u,v)=>[...tuck(u,v),tint(coat,1.081-.37*v)],true)
 piping(shape,t=>tuck(t,0),tint(coat,1.41),.79)
 if(style==='stock')return
 // The white linen collar turns outward at the points.
 for(const s of [-1,1]){
    const tip=(u,v)=>{
       const a=u*1.194+.07,x=sin(a)*61
       const X=s*mix(x,(peak?31:34)+17*u,v)
       const d=mix(-8+13*cos(a),(peak?74:87)-24*u,v)
       const Z=mix(76*cos(a)-13,front(X,d)+(peak?26:14),v)+11.11*sin(v*PI)+7
       return [X,seam-d,Z]
    }
    shape.patch(26,15,(u,v)=>[...tip(u,v),tint(flax,.96-.234*v-.149*u)],s>0)
    piping(shape,t=>tip(t,1),tint(flax,.71),1.1)
 }
 if(dinner){
    for(const s of [-1,1]){
       // A rolled silk loop with a hollow crease either side of the knot.
       shape.patch(44,17,(u,v)=>{
          const angle=TAU*u,w=sin(angle),h=cos(angle)
          const x=s*(8+54*v+3.8*v*h)
          const y=seam-38+v*(s*2.4+1.45)+(11.8+16*v)*w
          const pinch=6.381*g(w/.311,v/.84)
          const z=82-23*v*v+(7.7+3.15*sin(v*PI))*h-pinch
          return [x,y,z,tint(tie,(.511+.528*v+.132*w)-.18*pinch/7),2+u,v]
       },s>0,true)
       shape.egg(s*62,seam-36+s*2.4,59,1.34,27.5,7.64,tint(tie,.73),[0,0,-s*.131],15,10)
    }
    shape.egg(0,seam-38,87,14.1,17,12.5,tint(tie,1.348),[0,.107,-.116],21,16)
    return
 }
 if(peak){
    // Turn the two wide ends of the ascot under the waistcoat.
    shape.patch(41,35,(u,v)=>{
       const d=31+112*v
       const x=(2*u-1)*(10+26*ease(26,94,d))
       const ripple=2.31*sin(15.23*u-3.46*v)
       const fold=.852+.163*cos(13.4*u-4.416*v)
       const under=ease(-2,12,abs(x)-.345*(opening-d))
       return [x,seam-d,front(x,d)+20+8*(1-v)+ripple-27*under,tint(tie,fold),u+4,v]
    },true)
    shape.egg(0,seam-29,75,19,16.33,13,tint(tie,1.12),[0,0,-.079])
    shape.egg(0,seam-76,90,10.1,12,5.5,gold)
    shape.egg(0,seam-76,94,7.34,9,4.75,pigment(0x0c3551))
 }else{
    shape.patch(27,32,(u,v)=>{
       const d=56+193*v
       const x=(2*u-1)*(11+17*v)
       return [x,seam-d,front(x,d)+11+3.4*sin(u*PI)-18*ease(-4,7,abs(x)-.345*(opening-d)),tint(tie,.762+sin(u*PI)*.251),u+6,v]
    },true)
    shape.egg(0,seam-45,73,21,24,12,tie)
 }
}

function tailoring(m){
 const suit=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.726})
 suit.customProgramCacheKey=()=>'evening-4'
 suit.onBeforeCompile=sh=>{
    const declaration='varying vec2 satin; varying vec3 stitch;\n'
    sh.vertexShader=declaration+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       satin=uv;stitch=position*900.;`)
    sh.fragmentShader=declaration+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       float facing=step(1.5,satin.x);
       float nearLinen=1.-smoothstep(1.,5.,length(fwidth(stitch)));
       float slub=sin(stitch.y*.783+sin(stitch.x*.387))*cos(stitch.x*1.17);
       diffuseColor.rgb*=1.+.061*nearLinen*slub;
       if(satin.x>3.5){
          vec2 xy=stitch.xy/11.;
          xy.x+=.5*floor(xy.y);
          float spot=1.-smoothstep(.04,.126,length(fract(xy)-.5));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.863,.611,.269),spot*nearLinen*.849);
       }
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       roughnessFactor=mix(.741,.433,facing)+.029*nearLinen*slub;`)
    .replace('#include <opaque_fragment>',`
       float edge=1.-abs(dot(normal,normalize(vViewPosition)));
       outgoingLight+=pow(max(0.,edge),3.8)*vec3(.052,.046,.041)*(.32+.63*facing);
       #include <opaque_fragment>`)
 }
 return m.light(suit,'guest')
}
// Bind the front to the actual shoulder and three spine joints. Sharing
// the base skeleton keeps it aligned through a bow, meal or quick turn.
export function dressEvening(m,id,meshes){
 const outfit=eveningWear(id)
 if(!outfit)return
 const main=meshes[0],shape=new Surface(.811)
 coatFront(shape,outfit,id)
 const geo=shape.geometry(),p=geo.attributes.position
 const skeleton=main.skeleton,index=name=>skeleton.bones.findIndex(b=>b.name===name)
 const top=index('Spine'),mid=index('Spine01'),low=index('Spine02')
 const left=index('LeftShoulder'),right=index('RightShoulder')
 const ids=new Uint16Array(4*p.count),weights=new Float32Array(4*p.count)
 for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),d=seam-y
    const high=1-ease(78,176,d),hem=ease(187,348,d)
    const side=ease(15,128,abs(x))*(1-ease(83,249,d))*.913
    ids.set([top,mid,low,x>0?left:right],4*i)
    weights.set([(1-side)*high,(1-side)*(1-high-hem),(1-side)*hem,side],4*i)
    p.setXYZ(i,x/900,y/900-1,p.getZ(i)/900)
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 const jacket=new T.SkinnedMesh(geo,tailoring(m))
 jacket.name='Habit de soirée'
 jacket.castShadow=jacket.receiveShadow=true
 jacket.position.copy(main.position);jacket.quaternion.copy(main.quaternion);jacket.scale.copy(main.scale)
 main.parent.add(jacket)
 jacket.bindMode=main.bindMode
 jacket.bind(skeleton,main.bindMatrix)
 return jacket
}
