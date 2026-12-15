import * as T from 'three'
import {fan} from '../house/plating.js'
import {grid} from '../house/grid.js'
import {wetLighting,wetFinish,glazeNormal} from '../house/glaze.js'
import {rawCuts} from './market.js'
import {each,strokes} from './ratatouille.js'
import {spread,thickness,plane,stackAt} from './confitMotion.js'

const {cos,sin,max,min,sqrt,PI}=Math,tau=PI*2
const V=(x,y,z)=>new T.Vector3(x,y,z)
let common
export const surface=(x,z)=>{
 let y=.051
 for(const f of fan()){
    const u=x/spread,v=z/spread
    if(f.inside(u,v))y=max(y,plane+thickness*f.y(u,v))
 }
 return y
}
// Reuse the prepared course's drape and contact solver. All 28 thin
// discs share one draw. Each has an independent vegetable and a real
// skin, underside, rolled wet edge and slightly bowed cut surface.
function geometry(){
 if(!common){
    const p=[],c=[],st=[],info=[],raw=[],tri=[],segments=42
    const rings=[[.0001,0,1],[.146,0,1],[.377,0,1],[.593,0,1],[.751,0,1],
       [.873,0,1],[.929,.009,1],[.968,.024,1],[.984,.066,.74],[.997,.163,.02],
       [1,.341,0],[1,.718,0],[.992,.943,0],[.943,.997,0],[.49,1,0],[.001,1,0]]
    let per=0
    for(const [id,f] of fan().entries()){
       const layer=id%each,turn=layer*2.176
       for(let j=0;j<=segments;j++){
          const a=tau*j/segments,r=f.rim(a)
          for(const [i,[rad,h,face]] of rings.entries()){
             const x=f.X+cos(a)*r*rad,z=f.Z+sin(a)*r*rad
             const y=f.y(x,z)-h*f.thick
             const ao=f.shade(x,y+(i>8?.021:0),z)*(i>12?.72:1)
             const n=p.length/3
             p.push(x*spread,plane+y*thickness,z*spread)
             c.push(.118+.882*ao,ao,.031+.969*ao)
             st.push(cos(a+f.t)*rad,sin(a+f.t)*rad)
             info.push(id,face)
             // Pack four almost horizontal discs just over the spoon's
             // lip. Restore the drape as the opposite edge touches sauce.
             const size=(.0211+.0013*sin(layer*17.3))*rad
             const ox=.00431*cos(turn)+cos(a)*size,oz=.00467*sin(turn)+sin(a)*size
             raw.push(ox,.00475*layer+.0043*(1-h)+.021*oz,oz)
             if(i&&j){
                const u=n-rings.length
                tri.push(u-1,n-1,n,u-1,n,u)
             }
          }
       }
       if(!id)per=tri.length
    }
    const g=new T.BufferGeometry()
    for(const [name,attr,size] of [['position',p,3],['color',c,3],['cut',info,2],['uv',st,2]]){
       g.setAttribute(name,new T.Float32BufferAttribute(attr,size))
    }
    g.setAttribute('rawDisc',new T.BufferAttribute(new Float32Array(raw),3))
    g.setIndex(tri);g.computeVertexNormals()
    g.boundingSphere=new T.Sphere(V(0,.14,0),.78)
    common={g,per}
 }
 // Share vertex and index buffers, with a separate draw range per order.
 const {g,per}=common,copy=new T.BufferGeometry()
 copy.setIndex(g.index)
 Object.assign(copy.attributes,g.attributes)
 copy.boundingSphere=g.boundingSphere
 return {shape:copy,per}
}
const lift=`
  attribute vec2 cut;
  attribute vec3 rawDisc;
  uniform vec3 stacks[${strokes}];
  uniform vec3 prepAt;
  varying vec3 cutFace;
  varying vec3 dishPoint;
  uniform float sequence[28],stroke;
  uniform vec4 settle;
  uniform vec3 lean;
`
const vertex=`
 #include <begin_vertex>
 float arrival=1.;
 if(stroke>=0.){
    float layer=floor(cut.x/4.);
    if(layer>stroke+.25){
       transformed=prepAt+stacks[int(layer+.1)]+rawDisc;
       arrival=.12;
    }else if(layer>=stroke-.25){
       transformed=mix(lean+rawDisc,transformed,settle.w)+settle.xyz;
       arrival=settle.w;
    }
 }
 dishPoint=position/vec3(.081,.116,.081);
 int kind=int(sequence[int(cut.x+.1)]+.1);
 cutFace=vec3(uv,cut.y);
 vec2 tile=vec2(float(kind%3),1.-floor(float(kind)/3.));
 vMapUv=(tile+.5+uv*.469)/vec2(3.,2.);
 #ifdef USE_COLOR
    vColor.rgb=mix(vec3(.912),vColor.rgb,.22+.78*arrival);
 #endif
`
const fragment=`
 #include <color_fragment>
 vec2 coord=cutFace.xy*.5;
 float face=cutFace.z;
 float ring=length(coord)*2.;
 float seed=dot(diffuseColor.rgb,vec3(.292,.611,.097));
 vec3 food=diffuseColor.rgb;
 float peel=smoothstep(.917,.986,ring+.018*cos(coord.y*41.));
 vec2 cell=floor(vMapUv*vec2(3.,2.));
 float kind=cell.x+(1.-cell.y)*3.;
 vec3 edge=kind<.5?vec3(.036,.157,.009):kind<1.5?vec3(.552,.021,.003):
      kind<2.5?vec3(.089,.016,.067):kind<3.5?vec3(.859,.161,.006):
      kind<4.5?vec3(.974,.578,.012):vec3(.336,.026,.113);
 vec2 p=dishPoint.xz;
 float fleck=.57*sin(57.*p.y+2.*cos(66.*p.x))*sin(p.x*52.-3.*p.y)
            +.31*cos(173.*p.y+2.65*sin(121.*p.x))*sin(179.*p.x-19.13*p.y)
            +.21*sin(373.17*p.x+17.*p.y)*cos(385.*p.y);
 float oilFilm=sin(43.*coord.x+cos(coord.y*71.))*cos(coord.y*42.+sin(coord.x*33.))+.54*fleck;
 float sear=heatLevel*smoothstep(.22,.78,ring*.326+fleck*.44);
 vec3 burn=vec3(.398,.133,.041);
 vec3 vivid=mix(vec3(seed),food,1.147)*vec3(.923,.889,.862);
 vivid=mix(vivid,vec3(1.,.611,.183)*(.137+.75*seed),.177*heatLevel);
 vivid=mix(vivid,edge*vColor.rgb*(1.04+.23*fleck),max(.741*peel,1.-face));
 vivid=mix(vivid,burn*(.026+.873*seed),sear*.659);
 float distanceToSpoon=spoonTrail(p)+.0067*oilFilm+.0072*fleck;
 float sauce=(1.-smoothstep(-.008,.012,distanceToSpoon))*smoothstep(.092,.774,heatLevel);
 float ridge=.966*(1.-smoothstep(-.023,.01,distanceToSpoon))*heatLevel;
 vec3 glaze=vec3(.439,.059,.008)*(.881+.734*seed+.31*fleck)*vColor.r;
 diffuseColor.rgb=mix(vivid,glaze,.801*sauce);
 diffuseColor.rgb+=.017*seed*vec3(1.,.583,.227);
`
const offsets=Array.from({length:strokes},(_,i)=>stackAt(i))
function fresh(m){
 const u={sequence:{value:new Float32Array(each*strokes)},stroke:{value:-1},
    stacks:{value:offsets.slice()},prepAt:{value:V()},settle:{value:new T.Vector4()},lean:{value:V()},heatLevel:{value:0}}
 const material=new T.MeshPhysicalMaterial({vertexColors:true,map:rawCuts(),roughness:.301,clearcoat:.764,
    clearcoatRoughness:.197,envMapIntensity:.782,ior:1.47})
 material.customProgramCacheKey=()=>'confit-1'
 material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u)
    s.vertexShader=lift+s.vertexShader.replace('#include <begin_vertex>',vertex)
    s.fragmentShader=wetLighting+'varying vec3 dishPoint,cutFace; uniform float heatLevel;\n'+s.fragmentShader
       .replace('#include <color_fragment>',fragment)
       .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(.341-.087*heatLevel+.044*oilFilm-.102*sauce,.161,.394);`)
       .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          ${glazeNormal}`)
       .replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
          clearcoatNormal=normalize(mix(hydrated,normal,.117));`)
       .replace('#include <opaque_fragment>',`
          ${wetFinish}
          #include <opaque_fragment>`)
 }
 const shadows=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 shadows.customProgramCacheKey=()=>'confit-shadow-1'
 shadows.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u)
    s.vertexShader=lift+s.vertexShader.replace('#include <begin_vertex>',vertex.split(' dishPoint=')[0])
 }
 return {mat:m.light(material,'actor'),shadows,u}
}
export function vegetableFan(group,m){
 const {shape,per}=geometry(),{mat,shadows,u}=fresh(m)
 const meal=new T.Mesh(shape,mat)
 meal.name='Ratatouille en rosace'
 meal.customDepthMaterial=shadows
 meal.castShadow=meal.receiveShadow=true;meal.visible=false
 group.add(meal)
 return (fan,pose,heat=1,bite=false)=>{
    const count=fan.length-(bite?1:0)
    meal.visible=count>0
    if(!meal.visible)return
    const cuts=u.sequence.value
    cuts.set(fan)
    if(pose){
       for(let i=0;i<strokes;i++)u.stacks.value[i]=offsets[pose.slots?.[i]??i]
       u.prepAt.value.copy(pose.bowl)
       const {x,y,z}=pose.carry
       u.settle.value.set(x,y,z,pose.spread)
       u.lean.value.copy(pose.centre)
    }
    u.stroke.value=pose?pose.batch:-1
    shape.setDrawRange(0,count*per)
    u.heatLevel.value=heat
 }
}

