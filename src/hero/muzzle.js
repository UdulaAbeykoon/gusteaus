import * as T from 'three'
import {clamp,ease,mix} from '../run.js'

// The upper rim follows the two whisker pads. Moving the jaw only
// pulls the central part of the lower rim, leaving the corners attached.
// Coordinates are in the local head frame with the nose pointing down -Z.
function mirrored(rows){
 return new T.CatmullRomCurve3([
   ...rows.slice(1).reverse().map(([x,y,z])=>new T.Vector3(-x,y,z)),
   ...rows.map(p=>new T.Vector3(...p))
 ],false,'catmullrom',.47)
}
const curve=mirrored([
 [0,-.203,-.444],[.041,-.207,-.44],[.079,-.195,-.421],[.111,-.174,-.401],
 [.132,-.149,-.383],[.15,-.125,-.365],[.165,-.107,-.336],
 [.176,-.099,-.315],[.192,-.077,-.294],[.209,-.061,-.257]
])
// The second contour is in chin space. Its front follows the pad
// under the central incisors. Both ends taper into the cheek.
const mandible=mirrored([
 [0,-.079,-.296],[.041,-.078,-.282],[.079,-.073,-.266],[.111,-.071,-.232],
 [.132,-.054,-.212],[.15,-.044,-.182],[.165,-.04,-.153],
 [.176,-.024,-.097],[.192,-.019,-.086],[.209,-.009,-.077]
])
export function muzzle(parts){
 const {Head,Jaw}=parts
 for(const id of ['SmileL','SmileR','CommissureL','CommissureR','Tongue'])if(parts[id])parts[id].visible=false
 const count=92,width=13,stride=count+1
 const positions=new Float32Array(stride*(width+1)*3),colors=new Float32Array(positions.length),tri=[]
 const seam=curve.getPoints(count),rest=mandible.getPoints(count),chin=new T.Vector3()
 for(let j=1;j<=width;j++)for(let i=1;i<=count;i++){
   const n=j*stride+i
   tri.push(n-stride-1,n-stride,n-1,n-stride,n,n-1)
 }
 const g=new T.BufferGeometry()
 const attr=buf=>new T.BufferAttribute(buf,3).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',attr(positions));g.setAttribute('color',attr(colors))
 g.setIndex(tri)
 const inside=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.53,emissive:0x341224,emissiveIntensity:.11})
 const opening=new T.Mesh(g,inside)
 opening.name='Mouth';opening.frustumCulled=opening.castShadow=opening.receiveShadow=false
 Head.add(opening)
 const gum=new T.Color(0x914151),lip=new T.Color(0x331628),shadow=new T.Color(0x270e19),tongue=new T.Color(0xe77783),p=new T.Vector3(),c=new T.Color()
 // Keep the crowns behind the arch. The lip covers them until
 // there is a clear gap between jaw and muzzle.
 const enamel=[parts.IncisorL,parts.IncisorR].filter(Boolean)
 if(enamel.length){
    const cap=enamel[0].material
    cap.emissive.set(0xf7c491);cap.emissiveIntensity=.061
    cap.onBeforeCompile=sh=>{
       sh.vertexShader='varying vec3 enamel;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n enamel=position;')
       sh.fragmentShader='varying vec3 enamel;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
          float edge=1.-smoothstep(.011,.018,abs(enamel.x));
          float bite=smoothstep(-.031,-.016,enamel.y);
          outgoingLight*=mix(vec3(.364,.246,.214),vec3(.832,.761,.698),(.482+.518*edge)*(1.-.821*bite));
          #include <opaque_fragment>
       `)
    }
    for(const tooth of enamel)tooth.castShadow=false
 }
 const update=()=>{
    const joy=clamp((-Jaw.rotation.x-.048)/.302),amount=ease(.021,.26,-Jaw.rotation.x)
    for(const tooth of enamel){
       tooth.visible=amount>.11
       tooth.scale.y=.033+.733*ease(.142,.317,-Jaw.rotation.x)
       tooth.position.y=-.201
       tooth.position.z=-.433
    }
    for(let i=0;i<=count;i++){
       const {x,y,z}=seam[i],a=Math.abs(x)
       const stretch=1-ease(.119,.194,a),cheek=ease(.096,.202,a)
       const edge=ease(0,6,Math.min(i,count-i))
       const raise=joy*.014*cheek*edge
       chin.copy(rest[i]).applyQuaternion(Jaw.quaternion).add(Jaw.position)
       const link=stretch*amount
       const drop=mix(y-.007*edge,Math.min(y-.007,chin.y),link)
       const out=mix(z+.003,chin.z,link)
       for(let j=0;j<=width;j++){
          const u=j/width,n=(j*stride+i)*3
          const lower=ease(.381,.934,u)
          const hollow=Math.sin(u*Math.PI),muscle=.0032*edge*cheek-.0018*stretch*hollow*joy
          const round=(1.-ease(.114,.169,a))*(.565+.316*ease(.027,.093,a))
          const wet=round*stretch*amount*ease(.292,.58,u)*(1-ease(.881,1,u))
          const fold=Math.sin(Math.PI*ease(.427,.997,u))*edge*amount*round
          p.set(x*(.99+muscle*3.9-.047*link*lower+.093*wet),mix(y,drop,u)+raise-.003*fold,
              mix(z,out,u)+.012*hollow*link-.021*wet-.006*fold+.018*link*lower*(1-round))
          p.toArray(positions,n)
          c.copy(lip).lerp(shadow,.74*hollow).lerp(gum,stretch*lower*amount*.57*round).lerp(tongue,.811*wet)
          c.toArray(colors,n)
       }
    }
    g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true
    g.computeVertexNormals()
 }
 update()
 return update
}
