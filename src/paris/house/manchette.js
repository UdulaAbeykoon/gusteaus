import {regular} from '../cast/regulars.js'
import {fingertips} from './fingertips.js'
import {Group,Mesh,MeshStandardMaterial,TorusGeometry,SphereGeometry,Float32BufferAttribute} from 'three'
import {handScale} from './grasp.js'
import {lathe} from './turning.js'
import {v} from './posture.js'
import {onJoint} from './spectacles.js'
const skinTone={teacher:0xd89276,judge:0x875b43,'business-woman':0xe6a388,'elderly-man':0xffc3a0,
  'elderly-woman':0xffb48f,man:0xf4ac8d,businessman:0xeaa68c}
const wool={teacher:0x42322e,judge:0x23131b,'business-woman':0x11211f,'elderly-man':0x332e2b,
  'elderly-woman':0x7f2633,man:0x38281f,businessman:0xfff4db}
const armMode={
 charles:['main','main'],
 'elderly-man':['flute','douce'],'elderly-woman':['flute','douce'],
 teacher:['potage','main'],judge:['parle','douce'],
 'business-woman':['carte','carte'],man:['ligne','douce'],
 businessman:['anse','plateau']
}
const sleeve=lathe([[.041,-.071],[.0436,-.068],[.045,-.057],[.046,-.043],[.0457,-.027],[.0446,-.023],[.038,-.021],[.02,-.027]],30)
const shirt=lathe([[.036,-.037],[.0389,-.021],[.0384,-.009],[.037,-.003],[.035,-.001],[.028,-.003],[.015,-.008],[0,-.016]],30)
const fold=new TorusGeometry(.0379,.00092,6,32).rotateX(Math.PI*.5)
const button=new SphereGeometry(.0059,12,9)
function piece(parent,g,m){
 const o=new Mesh(g,m)
 o.castShadow=true;o.receiveShadow=true
 parent.add(o);return o
}
// The bowl rests against all four fingers, with the thumb just over the
// flared edge. Curl from each knuckle in the glove's own hand coordinates.
// The general-purpose hand mesh remains shared by the other diners.
function soupGrip(mesh){
 const markers=mesh.userData.palm
 const tips=Array.from({length:5},(_,i)=>v(...markers.slice(i*28,i*28+3)))
 const shape=mesh.geometry=mesh.geometry.clone(),a=shape.attributes.position
 mesh.updateMatrix()
 const inverse=mesh.matrix.clone().invert(),p=v(),points=[]
 const amounts=[21.51,8.15,.65,4.44,6.12]
 for(let i=0;i<a.count;i++){
    p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrix).multiplyScalar(1000)
    let nearest=Infinity
    for(let j=0;j<5;j++){
       const d=p.distanceToSquared(tips[j])
       if(d<nearest)nearest=d
    }
    let x=0,y=0,z=0,total=0
    for(let k=0;k<tips.length;k++){
       const a=k===4?38:62
       const u=Math.min(1,Math.max(0,(p.y-a)/(tips[k].y-a)))
       const weight=Math.exp(5*(nearest-p.distanceToSquared(tips[k]))/(90+.162*nearest))
       const curl=amounts[k]*u*u*(3-2*u)*weight
       z+=curl
       y-=curl*(k===4?.162:k===0?.463:.246)
       x-=curl*(k===4?.245:.027)
       total+=weight
    }
    p.x+=x/total;p.y+=y/total;p.z+=z/total
    p.multiplyScalar(.001).applyMatrix4(inverse)
    points.push(p.x,p.y,p.z)
 }
 shape.setAttribute('position',new Float32BufferAttribute(points,3))
 shape.deleteAttribute('normal')
 shape.computeVertexNormals()
}
export function gloves(rig,id,models,m,person=id,served=false){
 const guest=regular(person)
 const scale=handScale[id]
 const cloth=m.light(new MeshStandardMaterial({color:id==='businessman'?wool[id]:guest?.coat||wool[id],roughness:.874}))
 const shirtCloth=m.light(new MeshStandardMaterial({color:id==='elderly-man'?0xccd9e4:0xfff0d9,roughness:.839}))
 const skin=m.light(new MeshStandardMaterial({color:guest?.coat?guest.skin:skinTone[id],vertexColors:true,roughness:.634}),'guest')
 for(const arm of rig.arms){
    const {n,sign:s}=arm,kind=s<0&&served?'potage':(armMode[person]||armMode[id])[s<0?0:1]
    const binding=rig.parts[n+'Hand'],bone=rig.nodes[n+'Hand']
    const mount=onJoint(rig,n+'ForeArm')
    const band=new Group()
    band.position.copy(binding.p)
    band.quaternion.setFromUnitVectors(v(0,1,0),binding.p.clone().sub(rig.parts[n+'ForeArm'].p).normalize())
    band.scale.setScalar(scale);mount.add(band)
    piece(band,sleeve,cloth)
    piece(band,shirt,shirtCloth)
    piece(band,fold,shirtCloth).position.y=-.0077
    piece(band,button,m.gold).position.set(s*.0382,-.013,.002)
    const palm=new Group(),mesh=models.getObjectByName(kind).clone()
    if(person==='charles')soupGrip(mesh)
    const size=scale/bone.getWorldScale(v()).x
    palm.scale.set(-s*size,size,size)
    mesh.material=id==='businessman'?m.light(new MeshStandardMaterial({color:0xfff5dc,roughness:.891})):fingertips(m,mesh,skin,'guest');mesh.castShadow=mesh.receiveShadow=true
    palm.add(mesh);bone.add(palm)
    arm.hand=palm;arm.shape=kind;arm.scale=scale
 }
}
