import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {v} from './posture.js'

// Sockets, expressions and glass are separate layers. Keep them in
// measured neutral space even as the head nods and tracks a companion.
function spectacleFrame(){
 const black=[],gold=[],lenses=[],sockets=[]
 const tube=(pts,rx)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>v(...p))),24,rx,9,false)
 for(const s of [-1,1]){
   const x=.0567*s,y=1.585-.00217*s,z=.1352
   const at=(g,shift=0)=>g.rotateX(.05).rotateY(.074*s).translate(x,y,z+shift)
   black.push(at(new T.TorusGeometry(.03829,.00238,11,64)))
   gold.push(at(new T.TorusGeometry(.03721,.00052,7,64),.00198))
   gold.push(at(new T.TorusGeometry(.04,.00036,6,64),.001286))
   black.push(tube([[x+.0372*s,y+.001,.132],[s*.1,y+.002,.132],[.108*s,y+.002,.109],[.109*s,y+.003,.081]],.00257))
   gold.push(new T.SphereGeometry(.00131,12,8).translate(.0975*s,y+.0019,.1341))
   const glass=new T.SphereGeometry(.277,40,11,0,Math.PI*2,0,.136)
   glass.rotateX(Math.PI/2).translate(0,0,-.2741)
   lenses.push(at(glass))
   const socket=new T.SphereGeometry(1,48,34)
   socket.scale(.0501,.0467,.0291)
   socket.translate(s*.0526,1.587-s*.0017,.0963)
   sockets.push(socket)
 }
 black.push(tube([[-.0191,1.59,.136],[-.012,1.596,.143],[0,1.598,.145],[.012,1.596,.143],[.0193,1.589,.136]],.00215))
 gold.push(tube([[-.0181,1.584,.136],[-.011,1.59,.142],[0,1.592,.144],[.011,1.59,.142],[.0186,1.584,.136]],.00105))
 return [black,gold,lenses,sockets].map(group=>mergeGeometries(group))
}
export function onJoint(rig,bone){
 const node=rig.nodes[bone],bind=rig.parts[bone],joint=new T.Group()
 const scale=1/node.getWorldScale(v()).x
 joint.quaternion.copy(bind.q).invert()
 joint.position.copy(bind.p).applyQuaternion(joint.quaternion).multiplyScalar(-scale)
 joint.scale.setScalar(scale)
 node.add(joint)
 return joint
}
function eyes(m,signals){
 const flesh=new T.MeshStandardMaterial({color:0xf5a776,roughness:.692})
 flesh.customProgramCacheKey=()=>'reading-eyes'
 flesh.onBeforeCompile=sh=>{
    sh.uniforms.acting=signals
    sh.vertexShader='varying vec3 atBrow;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       atBrow=position;
       vec2 delta=vec2(abs(position.x)-.0507,position.y-1.586+position.x*.032);
       float edge=length(delta/vec2(.026,.017));
       transformed.z+=(1.-smoothstep(.213,1.31,edge))*(.0041-.0033*acting.x);`)
    sh.vertexShader='uniform vec4 acting;\n'+sh.vertexShader
    sh.fragmentShader='varying vec3 atBrow; uniform vec4 acting;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float s=sign(atBrow.x),blink=acting.x;
      vec2 eye=vec2(atBrow.x-.0507*s,atBrow.y-1.586+atBrow.x*.032);
      vec2 p=eye/vec2(.0195,.0114);
      float rim=length(p);
      float ax=1.-p.x*p.x;
      float down=-.712*ax-.053;
      float up=mix(.938*ax-.059+.133*acting.z,down+.03,blink);
      float top=p.y-up,base=down-p.y;
      float socket=clamp(1.051-.067*rim+.041*p.y,.913,1.07);
      float crease=exp(-18.*abs(top-.289));
      vec3 skin=diffuseColor.rgb*socket;
      skin*=1.-.112*exp(-67.*abs(rim-1.1))-.134*crease;
      skin=mix(skin,vec3(.551,.232,.124),.21*(1.-smoothstep(1.25,2.11,rim)));
      float openLid=(1.-smoothstep(-.026,.048,max(top,base)))*(1.-smoothstep(.903,1.,blink));
      vec3 sclera=vec3(.896,.828,.711)*clamp(1.-.471*max(0.,p.y)-.265*rim,.438,1.);
      vec2 centre=eye-vec2(.0054*acting.y-.0036*s,.0016+.0037*acting.z);
      float iris=length(centre)/.01031;
      float ring=.75+.107*sin(48.*atan(centre.x,centre.y)+iris*4.);
      vec3 hazel=vec3(.245,.098,.032)*ring*clamp(1.-centre.y*62.,.25,1.87);
      hazel=mix(hazel,vec3(.027,.009,.004),smoothstep(.791,.993,iris));
      vec3 color=mix(vec3(.011,.006,.003),hazel,smoothstep(.526,.597,iris));
      color=mix(color,sclera,smoothstep(.956,1.028,iris));
      color*=.65+.35*smoothstep(0.,.427,-top);
      float spark=1.-smoothstep(.00081,.00188,length(centre-vec2(-.0022,.00315)));
      spark+=.79*(1.-smoothstep(.00031,.00093,length(centre-vec2(.0041,.00178))));
      diffuseColor.rgb=mix(skin,color,openLid);
      float line=abs(top+.042*p.x*s);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.109,.032,.01),.76*(1.-smoothstep(.053,.147,line))*(1.-smoothstep(.777,1.095,abs(p.x))));`)
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
       outgoingLight+=vec3(1.77,1.422,.925)*spark*openLid;
       #include <opaque_fragment>`)
 }
 return m.light(flesh,'guest')
}
export function spectacles(m,rig,signals){
 const parent=onJoint(rig,'Head')
 parent.name='Lunettes'
 const glass=new T.MeshStandardMaterial({color:0xb0ac8a,metalness:.706,roughness:.078,transparent:true,opacity:.093,depthWrite:false})
 glass.customProgramCacheKey=()=>'half-moon'
 glass.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 e=normalize(vViewPosition);
       float edge=pow(1.-abs(dot(e,normal)),3.);
       vec3 r=reflect(-e,normal);
       float strip=smoothstep(.921,.989,dot(r,normalize(vec3(-.43,.4,1.))));
       diffuseColor.a+=.33*edge+.152*strip;
       outgoingLight+=vec3(.839,.78,.692)*strip;
       #include <opaque_fragment>`)
 }
 const materials=[m.light(new T.MeshStandardMaterial({color:0x321213,metalness:.43,roughness:.217})),m.gold,glass,eyes(m,signals)]
 for(const [i,g] of spectacleFrame().entries()){
   const piece=new T.Mesh(g,materials[i])
   piece.castShadow=piece.receiveShadow=i!==2
   parent.add(piece)
 }
 return parent
}
