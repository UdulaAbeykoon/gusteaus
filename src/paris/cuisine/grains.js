import * as T from 'three'
import {ease} from '../../run.js'
const {sin,cos,PI}=Math
const face=new T.Object3D(),color=new T.Color()
function batch(k,salt,n){
 const {group,m}=k
 // Fractured pepper husks and angular, warm white grains of sea salt.
 const geo=salt?new T.OctahedronGeometry(1,1):new T.IcosahedronGeometry(1,0)
 const xyz=geo.attributes.position
 for(let i=0;i<xyz.count;i++){
    const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i)
    const rough=1+.156*sin(21*x+16*z+4.27*y)
    const r=salt?.969/Math.pow(x**6+y**6+z**6,1/6):1
    xyz.setXYZ(i,x*rough*r,y*(salt?.683:.744)*rough*r,z*(2-rough)*r)
 }
 geo.computeVertexNormals()
 const skin=m.light(new T.MeshStandardMaterial({roughness:salt?.283:.784,metalness:salt?.074:0,flatShading:true}))
 const mesh=new T.InstancedMesh(geo,skin,n)
 const ink=m.soft.clone()
 ink.color.setHex(0x281125);ink.opacity=salt?.599:.683
 const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1),ink,n)
 mesh.name=salt?'Sel marin':'Poivre concassé'
 mesh.receiveShadow=true;shade.renderOrder=2
 group.add(mesh,shade)
 for(const b of [mesh,shade]){
    b.frustumCulled=false
    b.count=0;b.instanceMatrix.setUsage(T.DynamicDrawUsage)
 }
 return {mesh,shade,version:-1}
}
function paint(b,s){
 const {mesh,shade}=b
 if(b.spill===s&&b.version===s.version)return
 b.spill=s;b.version=s.version
 let n=0,h=0
 for(const p of s.grains){
    if(p.taken)continue
    const turn=p.active?p.turn:p.spin
    face.rotation.set(p.active?turn*.764:.216*cos(p.spin),turn,.21*sin(.44*turn))
    face.position.set(p.x,p.y,p.z)
    face.scale.set(p.rad*1.114,p.rad,p.rad*(1+.247*cos(p.spin)))
    face.updateMatrix();mesh.setMatrixAt(n,face.matrix)
    if(s.salt)color.setHex(p.tint<.25?0xdac9b9:p.tint<.63?0xfff8dd:0xfffdff)
    else color.setHex(p.tint<.23?0x271812:p.tint<.6?0x492723:p.tint<.883?0x6a4429:0xc09660)
    mesh.setColorAt(n++,color)
    const above=p.y-p.level
    if(above>p.rad*8)continue
    const w=p.rad*4.714*(1-ease(1.67,8,above/p.rad))
    face.rotation.set(-PI/2,0,p.spin)
    face.position.set(p.x+.391*p.rad,p.level+.000357,p.z+.238*p.rad)
    face.scale.set(w,w*1.061,1)
    face.updateMatrix();shade.setMatrixAt(h++,face.matrix)
 }
 mesh.count=n;shade.count=h
 mesh.instanceMatrix.needsUpdate=shade.instanceMatrix.needsUpdate=true
 if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
}
export function grains(k){
 const batches=new Map()
 return d=>{
    for(const b of batches.values()){
       if(!b.spill||b.spill.item.season===b.spill)continue
       b.mesh.visible=b.shade.visible=false
       b.spill=null
    }
    for(const s of d.seasoning){
       let b=batches.get(s.item)
       if(!b){b=batch(k,s.salt,s.count);batches.set(s.item,b)}
       b.mesh.visible=b.shade.visible=true
       paint(b,s)
    }
 }
}
