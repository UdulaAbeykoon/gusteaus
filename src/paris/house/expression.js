import * as T from 'three'
import {ensemble,clothDetail} from './haberdashery.js'
import {dressEvening} from './evening.js'
import {finery} from './finery.js'
import {onJoint} from './spectacles.js'
import {regular} from '../cast/regulars.js'
import {portrait,dermis} from '../cast/portrait.js'
import {guestDetail} from '../cast/preparation.js'
import {Surface,piece,ease,clamp,sin,cos,TAU,mix,tint,pigment} from '../cast/atelier.js'
import {contour} from '../cast/sculpt.js'

// Measured in the armature's rest pose, independent of chair height.
// stature, neck seam, neck depth/radius, mouth y/z, scale, jacket dye
const fitting={
 'elderly-man':  [1750,1421,-11,62,1484,151,1.021,0x403b35],
 'elderly-woman':[1600,1271,-23,39,1322,99,.939,0x772a3a],
 'judge':        [1680,1415,-27,43,1470,102,.957,0x3c1c39],
 'teacher':      [1780,1503,-37,73,1569,112,1,0x4f3830],
 'business-woman':[1700,1441,-14,41,1489,108,.911,0x153c3b],
 'man':          [1800,1524,-17,56,1596,82,.968,0x473a28],
 'businessman':  [1800,1538,8,54,1596,112,.981,0x731221]
}
const fitted=new WeakSet()
function trim(geometry,height,cut,z,w){
 if(fitted.has(geometry))return
 fitted.add(geometry)
 const {index,attributes:{position}}=geometry
 const clip=2*cut/height-1
 const below=new Uint8Array(position.count)
 // Tuck the cut edge beneath the living neck on both levels of the suit.
 // Keep all triangles that cross the seam so no serrations remain at a turn.
 const h=height*.5
 for(let i=0;i<position.count;i++){
    const Y=position.getY(i)
    below[i]=Number(Y<clip)
    const y=(Y+1)*h
    if(y<cut-29)continue
    const x=position.getX(i)*h,u=position.getZ(i)*h-z
    const d=Math.hypot(x,u),k=ease(cut-29,cut,y)
    const factor=mix(1,Math.min(1,w*.406/Math.max(d,.01)),k)
    position.setXYZ(i,x*factor/h,Math.min(cut,y)/h-1,(u*factor+z)/h)
 }
 position.needsUpdate=true
 const source=index.array
 let out=0
 for(let i=0;i<source.length;i+=3){
    const a=source[i],b=source[i+1],c=source[i+2]
    if(!below[a]&&!below[b]&&!below[c])continue
    source[out++]=a;source[out++]=b;source[out++]=c
 }
 geometry.setIndex(new T.BufferAttribute(source.slice(0,out),1))
}
function collar(rig,m,who,bottom,z,w,top,xEnd){
 const part=onJoint(rig,'neck')
 const f=new Surface(.783),skin=pigment(who.skin)
 const height=top-bottom
 const knot=(s,u)=>{
    const t=TAU*s
    const r=(1-.184*sin(Math.PI*u)-.062*u+.122*ease(.746,1,u))*(.054+.946*ease(0,.226,u))
    const y=bottom-116+(height+116)*u
    const light=.681+.213*cos(t)-.27*ease(.383,1,u)
    return [w*r*sin(t),y,z+(xEnd-z)*u+w*r*cos(t)*1.046,tint(skin,light)]
 }
 f.patch(48,15,knot,false,true)
 const o=piece(part,'Cou',f,dermis(m))
 o.scale.setScalar(.001)
}
// Preserve the woven material, seams and buttons from each tailored
// skinned body, with a colder silk lapel or a warm velvet waistcoat.
const dye=`
    vec3 cloth=diffuseColor.rgb;
    float value=dot(cloth,vec3(.27,.62,.11));
    float side=abs(frock.x),height=frock.y;
    float top=smoothstep(.831,1.,height);
    float hem=1.-smoothstep(.01,.11,height);
    vec3 black=vec3(.0036,.0029,.0043)+vec3(.136,.124,.162)*value;
    if(staff>.5){
       float front=smoothstep(-.013,.063,frock.z);
       float sleeve=smoothstep(.154,.184,side)*smoothstep(.793,.948,height);
       vec3 satin=vec3(.92,.888,.831)*(.844+min(.18,value*4.4));
       float red=smoothstep(.016,.078,cloth.r-cloth.b);
       float knot=step(1.225,height)*smoothstep(-.019,.017,.048-side);
       float inner=smoothstep(.004,.024,.457*(height-1.237)-side);
       float lapel=1.-smoothstep(.088,.108,abs(.347*(height-1.226)-side)+.051);
       vec3 velvet=lining*(.397+6.95*value);
       vec3 chest=mix(velvet,black,lapel*front);
       chest=mix(chest,satin,max(inner,knot*red)*front);
       chest=mix(chest,satin,front*(1.-smoothstep(.044,.084,side))*smoothstep(1.433,1.491,height));
       diffuseColor.rgb=mix(black,mix(chest,satin,sleeve),top);
    }else{
       float tailoring=(1.-smoothstep(.297,.551,value))*top;
       float silk=1.-smoothstep(.776,1.237,height);
       vec3 suit=lining*(.413+4.64*value)+vec3(.00067,.00039,.00054);
       vec3 tux=mix(cloth,suit,.896*tailoring);
       tux=mix(tux,black,.581*silk);
       diffuseColor.rgb=mix(tux,black,hem);
    }
`
function uniform(material,height,color,server,id){
 const {style,colour,pattern}=ensemble(id)
 material.customProgramCacheKey=()=>'soirée'
 material.onBeforeCompile=sh=>{
    sh.uniforms.lining={value:new T.Color(color)}
    sh.uniforms.style={value:style}
    sh.uniforms.weave={value:pattern}
    sh.uniforms.silkColour={value:new T.Color(colour)}
    sh.uniforms.stature={value:height*.0005}
    sh.uniforms.staff={value:server?1:0}
    const v='varying vec3 frock;\n'
    sh.vertexShader='uniform float stature;\n'+v+sh.vertexShader.replace('#include <begin_vertex>',`
         #include <begin_vertex>
         frock=(position+vec3(0.,1.,0.))*stature;`)
    sh.fragmentShader='uniform vec3 lining,silkColour;uniform float staff,style,weave;\n'+v+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+dye+clothDetail)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       roughnessFactor=mix(.334,staff>.5?.616:.794,smoothstep(.083,.124,frock.y))-.337*sheenMask;`)
 }
}
export function expression(m,id,actor,model=id){
 if(!m)return new T.Vector4()
 const {rig,meshes}=actor,who=regular(id)
 const [height,cut,z,w,lip,front,scale,suit]=fitting[model]
 const member=portrait(m,who,guestDetail(id,model))
 const offsetZ=front-scale*(contour(who).z(0,who.mouth[0])+2.59)
 const offsetY=lip-scale*who.mouth[0]
 member.root.position.set(0,offsetY*.001,offsetZ*.001)
 member.root.scale.multiplyScalar(scale)
 const pivot=onJoint(rig,'Head')
 pivot.add(member.root)
 collar(rig,m,who,cut,z,w,lip+39,offsetZ)
 finery(rig,m,model,w,z,cut,id)
 const dinner=model==='man'?dressEvening(m,id,meshes):null
 for(const mesh of meshes){
    trim(mesh.geometry,height,cut,z,w)
    uniform(mesh.material,height,who.coat||suit,model==='businessman',id)
 }
 return {head:member.root,dinner,set(blink=0,x=0,y=0,talk=0,notice=0,joy=0,beat){
   const clock=m.time?.value||0
   member.emote(clock,{
      x:clamp(x*.47,-.374,.374),y:clamp(y*.31,-.29,.312),blink,
      joy,talk:clamp(talk*1.12),surprise:clamp(notice*.771+.24*talk+.297*joy+(beat?.surprise||0)),
      gasp:beat?.gasp,quirk:beat?.quirk,squint:beat?.squint,focus:beat?.focus,study:beat?.study
   })
 }}
}

