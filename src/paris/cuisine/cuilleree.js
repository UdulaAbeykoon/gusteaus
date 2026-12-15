import * as T from 'three'
import {clamp,ease,mix} from '../../run.js'
import {steamMist} from './haze.js'
import {grid} from '../house/grid.js'
import {brothColor} from './stock.js'
import {scoopWidth as W,scoopLength as L,scoopHeight as H} from './gouter.js'
const {sin,cos,sqrt,max,min,PI}=Math
const depth=.0171,tau=2*PI
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const Z=V(0,0,1),Y=V(0,1,0)
const bowl=grid(64,39,(u,t)=>{
 const row=Math.round(t*39)
 const q=PI*.5*min(row,39-row)/18
 const x=sin(q)
 const outside=row>=20
 const rim=row===19||row===20
 const r=rim?.996:outside?1:.925
 const z=rim?H-.0011:outside?H-.00231-(depth+.00134)*cos(q):H-.00165-depth*cos(q)
 return [r*W*x*cos(tau*u),-r*L*x*sin(tau*u),z+(row===18?.00122:row===19?.001044:0)]
})
// Smooth the two UV seams and the centre fan.
const normals=bowl.getAttribute('normal')
for(let i=0;i<40;i++){
 const first=i*65
 if(!i||i===39){
    for(let j=0;j<65;j++)normals.setXYZ(first+j,0,0,i?-1:1)
 }else{
    const normal=V().fromBufferAttribute(normals,first).add(V().fromBufferAttribute(normals,first+64)).normalize()
    for(const j of [first,first+64])normals.setXYZ(j,normal.x,normal.y,normal.z)
 }
}
export function cup(k){
 k.put(bowl,0xf5c98b,0,0,0,1,1,1,k.m.wood)
}
// Intersect the cavity with a horizontal plane so no sample climbs a
// sloping spoon. Its level falls as the near side touches the lower lip.
const cavity=V(W*.925,L*.925,depth)
const center=V(0,0,H-.00165)
const image=new T.CircleGeometry(1,48)
export function tastingSoup(parent,m){
 const skin=m.light(new T.MeshStandardMaterial({roughness:.243,color:0xd2651a}),'actor')
 const liquid=new T.Mesh(image,skin)
 liquid.matrixAutoUpdate=false;liquid.receiveShadow=true
 liquid.name='Fond de cuillère'
 const garnish=m.light(new T.MeshStandardMaterial({roughness:.536}),'actor')
 const sphere=new T.IcosahedronGeometry(1,1)
 const flakes=new T.InstancedMesh(sphere,garnish,13)
 flakes.frustumCulled=false
 const piece=new T.Object3D()
 const plane=new T.Matrix4(),scale=new T.Matrix4().makeScale(...cavity.toArray())
 const turn=new T.Quaternion(),horizon=new T.Quaternion()
 const up=V(),spot=V(),edge=V(),from=V()
 const breath=new T.Group()
 breath.name='Une bouffée'
 const vapour=steamMist(breath,0,.005,0,.389)
 parent.add(liquid,flakes,breath)
 function draw(c,act){
    const b=act?.tasting,s=c.sample,tool=act?.tool
    liquid.visible=!!(b&&b.load>.024&&b.w>.792)
    flakes.visible=false
    breath.visible=liquid.visible
    if(!liquid.visible)return
    const {t,load}=b
    const blow=ease(1.848,2.176,t)*(1-ease(2.201,2.517,t))
    breath.quaternion.copy(tool.q).invert()
    breath.rotateX(blow*1.232+.115)
    breath.rotateZ(.273*blow)
    breath.scale.set(1,1+.288*blow,1)
    vapour(t*1.519,load*ease(.419,.731,t)*(.533+.369*blow)*(1-.818*b.sip))
    brothColor(skin.color,c.current)
    up.copy(Y).applyQuaternion(turn.copy(tool.q).invert()).multiply(cavity).normalize()
    const h=max(Math.hypot(up.x,up.y)+.017,1-.796*sqrt(load))
    const r=sqrt(max(0,1-h*h))
    horizon.setFromUnitVectors(Z,up)
    spot.copy(up).multiplyScalar(-h)
    plane.compose(spot,horizon,edge.set(r,r,1))
    liquid.matrix.makeTranslation(...center.toArray()).multiply(scale).multiply(plane)
    liquid.matrixWorldNeedsUpdate=true
    if(t<1.02)return
    const i=s.spice
    const n=[11,10,13,9][i]
    const dt=.14
    garnish.color.setHex([0x60922b,0xfff7e4,0x39221b,0xffd153][i])
    // Successive flecks leave the pinched fingers and come to rest
    // on the same moving patch of soup, including while he tilts it.
    from.copy(act.left.hand).addScaledVector(act.left.along,.043).sub(tool.pos).applyQuaternion(turn)
    flakes.visible=true;flakes.count=0
    for(let j=0;j<n;j++){
       const u=(t-1.025-.0113*j)/dt
       if(u<=0)continue
       const a=j*2.399+.064*sin(19*t+j),f=i===1?.191*sqrt(j/n):.74*sqrt((j+.5)/n)
       const d=clamp(u)
       const s0=(i===1?.00304:i===2?.00139:.00173)*sqrt(load)
       const s1=s0*(i===3?2.17:i===0?1.43:1)
       piece.scale.set(s0,s1,s0*(i===3?.429:i===2?.749:.643))
       piece.rotation.set(j*7.34*(1-d),j*.097,j*1.36)
       piece.quaternion.premultiply(horizon)
       edge.set(f*cos(a),f*sin(a),.024).applyMatrix4(liquid.matrix)
       piece.position.copy(from).lerp(edge,d)
       if(d<1)piece.position.addScaledVector(up,.069*d*(1-d))
       piece.updateMatrix()
       flakes.setMatrixAt(flakes.count++,piece.matrix)
    }
    flakes.instanceMatrix.needsUpdate=true
 }
 return draw
}
