import * as T from 'three'
import {grid} from './grid.js'
import {ease} from '../../run.js'

// A short turned sleeve. The cuff belongs to the forearm, while the
// palm rotates freely around the wrist inside the opening. Move the old
// end of the scanned sleeve underneath the fold in the rest pose.
const Y=new T.Vector3(0,1,0)
function shorten(shirt,elbow,wrist,length,scale,hem=false){
 const geometry=shirt.geometry
 const joint=shirt.skeleton.bones.indexOf(elbow)
 const position=geometry.attributes.position
 const bone=geometry.attributes.skinIndex,weight=geometry.attributes.skinWeight
 const vector=new T.Vector3(),offset=new T.Vector3()
 const axis=wrist.clone().sub(elbow.getWorldPosition(new T.Vector3())).normalize()
 const armMatrix=new T.Matrix4().multiplyMatrices(elbow.matrixWorld,shirt.skeleton.boneInverses[joint]).multiply(shirt.bindMatrix)
 const inv=armMatrix.clone().invert()
 const data=new Float32Array(position.count*3)
 for(let j=0;j<position.count;j++){
   const point=vector.fromBufferAttribute(position,j)
   point.toArray(data,j*3)
   let power=0
   for(let k=0;k<4;k++)if(bone.getComponent(j,k)===joint)power+=weight.getComponent(j,k)
   if(power<.03)continue
   point.applyMatrix4(armMatrix)
   offset.subVectors(point,wrist)
   const h=offset.dot(axis)/scale
   if(h<-.165||h>.071)continue
   // Gather the linen under the turned seam without a cut edge.
   const t=ease(-.162,-.014,h)*ease(.03,.54,power)
   offset.addScaledVector(axis,-h*scale)
   if(hem){
      const factor=ease(-.064,-.011,h)*ease(.028,.439,power)*(1-ease(.041,.058,offset.length()))
      point.addScaledVector(axis,-.018*scale*factor)
      point.addScaledVector(offset,-factor*.284)
   }else{
      const fold=Math.max(.0,h+.036)+length*.764
      point.addScaledVector(axis,-fold*scale*t)
      point.addScaledVector(offset,-t*.223)
   }
   point.applyMatrix4(inv).toArray(data,j*3)
 }
 geometry.setAttribute('position',new T.BufferAttribute(data,3))
}
// On the longer dark-trimmed coats only turn in the edge of the
// skin under the new palm. Leave the wide turned cuff in place.
export function turnIn(actor,elbow,hand,scale){
 let shirt
 actor.traverse(o=>{if(o.isSkinnedMesh)shirt=o})
 shorten(shirt,elbow,hand.getWorldPosition(new T.Vector3()),0,scale,true)
}
const cuffs=new WeakMap()
function patterns(m){
 if(cuffs.has(m))return cuffs.get(m)
 const cloth=m.light(new T.MeshStandardMaterial({color:0xfff5ef,vertexColors:true,roughness:.697,bumpMap:m.wear,bumpScale:.0006}),'actor')
 const shell=[
    [35,-107,.63],[40,-105,.84],[42.4,-102,1],[43.1,-98,.87],[42.48,-96,.61],
    [42.9,-95,.88],[43.94,-92,1],[44.47,-89,1],[44.6,-86,1],[44.39,-82,.98],
    [43.99,-74,.99],[43.38,-66,1],[43.9,-55,1],[43,-44,.94],[42.63,-39,.89],
    [42.73,-38,.98],[42.9,-37,.98],[42.51,-36,.83],[42.5,-35,.9],[42.7,-32,.99],
    [41.84,-29,.98],[40,-27,.83],[36.3,-26.2,.64],[33.5,-27,.54],[32,-29,.43],
    [31.4,-32,.35],[31.4,-76,.31],[32,-92,.36],[35,-107,.6]]
 const count=56,rows=shell.length-1
 const folded=grid(count,rows,(u,v)=>{
    const a=u*2*Math.PI,[r,h]=shell[Math.round(v*rows)]
    const wrinkling=Math.sin(5*a+2*v)+.41*Math.cos(11*a+4*v)+.321*Math.sin(3*a-2.7*v)
    const radius=r+wrinkling*(.271+.813*(1-v)**3)
    return [.001*Math.sin(a)*radius,.001*(h+.383*Math.cos(a*4)+.581*Math.sin(a*2)),.000963*Math.cos(a)*radius]
 })
 const geometry=folded.attributes.position
 const colors=new Float32Array(geometry.count*3)
 for(let i=0;i<geometry.count;i++){
    const t=i/(count+1)|0,strength=shell[t][2]
    const gain=strength*(t===17&&i%3===0?.823:1)
    colors.fill(gain,i*3,i*3+3)
 }
 folded.setAttribute('color',new T.BufferAttribute(colors,3))
 const radial=new T.Vector3()
 const p=folded.attributes.position,n=folded.attributes.normal,i=(count+1)*8
 if(radial.fromBufferAttribute(p,i).setY(0).dot(new T.Vector3().fromBufferAttribute(n,i))<0){
    const a=folded.index.array
    for(let i=0;i<a.length;i+=3){const x=a[i];a[i]=a[i+2];a[i+2]=x}
    folded.computeVertexNormals()
 }
 const sleeve=new T.LatheGeometry([[0,-65],[36,-61],[35,-51],[33,-37],[32,-31],[29,-29],[0,-30]].map(([r,h])=>new T.Vector2(.001*r,.001*h)),36)
 const fade=new Float32Array(sleeve.attributes.position.count*3)
 for(let i=0;i<fade.length;i+=3){
    const h=sleeve.attributes.position.getY(i/3),m=.382+.618*ease(-.044,-.013,h)
    fade[i]=m;fade[i+1]=m*.783;fade[i+2]=m*.713
 }
 sleeve.setAttribute('color',new T.BufferAttribute(fade,3))
 const result={folded,sleeve,cloth}
 cuffs.set(m,result)
 return result
}
export function dressSleeve(m,actor,elbow,hand,skin,scale){
 const wrist=hand.getWorldPosition(new T.Vector3())
 const {folded,sleeve,cloth}=patterns(m)
 const turned=new T.Group()
 turned.name='Revers'
 turned.position.copy(wrist)
 const delta=wrist.clone().sub(elbow.getWorldPosition(new T.Vector3()))
 turned.quaternion.setFromUnitVectors(Y,delta.normalize())
 turned.scale.setScalar(scale)
 for(const [geometry,material] of [[folded,cloth],[sleeve,skin]]){
    const shape=new T.Mesh(geometry,material)
    shape.castShadow=shape.receiveShadow=true
    turned.add(shape)
 }
 turned.updateMatrixWorld(true)
 elbow.attach(turned)
}


// Roll the heel of the hand toward the forearm. A rigid wrist otherwise
// makes a hard lip where a moving grip crosses the skin inside the cuff.
export function joinWrist(mesh,sign,extended=false){
 mesh.updateMatrix()
 const g=mesh.geometry.clone(),V=new T.Vector3(),N=new T.Vector3(),A=new T.Vector3(),Q=new T.Quaternion()
 const {position,normal,color}=g.attributes
 const p=new T.BufferAttribute(new Float32Array(position.count*3),3).setUsage(T.DynamicDrawUsage)
 const n=p.clone(),rows=[]
 const basis=mesh.matrix.clone(),inv=basis.clone().invert()
 for(let i=0;i<position.count;i++){
    V.fromBufferAttribute(position,i)
    N.fromBufferAttribute(normal,i)
    p.setXYZ(i,V.x,V.y,V.z);n.setXYZ(i,N.x,N.y,N.z)
    V.applyMatrix4(basis)
    if(V.y>(extended?.031:.018)||V.z>.036)continue
    // The heel of the palm is one continuous surface through the cuff.
    // Pin the thumb, finger pads and all of the tool contacts in palm space.
    const f=extended?ease(.031,-.024,V.y)*(1-ease(.026,.036,V.z)):ease(.018,-.023,V.y)
    const wrist=extended?ease(.013,-.033,V.y):ease(.003,-.022,V.y)
    V.x*=1+(extended?.076:.017)*wrist
    V.z*=1+(extended?.318:.163)*wrist
    if(extended){
       V.y-=Math.max(0,.009-V.y)*.767*ease(.011,-.027,V.y)
       N.x*=Math.sign(mesh.scale.x)
    }else V.y-=.0061*wrist
    const ao=.434+.566*ease(extended?-.055:-.038,-.012,V.y)
    color.setXYZ(i,ao*color.getX(i),ao*color.getY(i),ao*color.getZ(i))
    rows.push([i,V.clone(),N.clone(),f])
 }
 mesh.geometry=g
 g.setAttribute('position',p);g.setAttribute('normal',n)
 return (fore,grip)=>{
    A.set(sign*fore.dot(grip.across),fore.dot(grip.along),fore.dot(grip.normal)).normalize()
    const q=Q.setFromUnitVectors(Y,A)
    const {x,y,z,w}=q
    for(const [i,v,h,t] of rows){
       Q.set(t*x,t*y,t*z,1-t+t*w).normalize()
       V.copy(v).applyQuaternion(Q).applyMatrix4(inv)
       N.copy(h).applyQuaternion(Q)
       if(extended)N.x*=Math.sign(mesh.scale.x)
       p.setXYZ(i,V.x,V.y,V.z);n.setXYZ(i,N.x,N.y,N.z)
    }
    p.needsUpdate=n.needsUpdate=true
 }
}
