import {Vector3,Quaternion,Euler,Matrix4} from 'three'
export const v=(x=0,y=0,z=0)=>new Vector3(x,y,z)
export const q=()=>new Quaternion()
export const rot=(x,y=0,z=0)=>q().setFromEuler(new Euler(x,y,z,'YXZ'))
const at=o=>o.getWorldPosition(v())
const quat=o=>o.getWorldQuaternion(q())
const rotate=(a,b)=>q().setFromUnitVectors(a,b)
export function figure(root,model){
 root.updateMatrixWorld(true)
 const nodes={},parts={}
 const matrix=new Matrix4(),turn=q()
 model.traverse(o=>{
    if(!o.isBone)return
    nodes[o.name]=o
    parts[o.name]={p:at(o),q:quat(o)}
 })
 const space=()=>{
    matrix.copy(root.matrixWorld).invert()
    turn.copy(quat(root))
 }
 space()
 const point=id=>at(nodes[id]).applyMatrix4(matrix)
 function aim(id,target){
    const o=nodes[id]
    o.quaternion.copy(quat(o.parent).invert()).multiply(turn).multiply(target)
    o.updateWorldMatrix(false,false)
 }
 const bend=(id,r)=>aim(id,r.multiply(parts[id].q))
 // The elbow and knee share a two-link solution. Swing the upper part
 // toward the pole first, then transport the lower part with the upper
 // rotation, so the sleeve does not rotate through itself.
 function chain(first,middle,last){
   const a=parts[first],b=parts[middle],c=parts[last]
   const upper=b.p.clone().sub(a.p),lower=c.p.clone().sub(b.p)
   const L=upper.length(),R=lower.length()
   upper.normalize();lower.normalize()
   const sample={target:v(),base:v(),mid:v(),margin:0}
   function reach(target,pole){
      const origin=point(first),delta=target.clone().sub(origin)
      const distance=delta.length(),d=Math.max(Math.abs(L-R)+.00006,Math.min(distance,L+R-.00006))
      delta.normalize()
      const mid=(L*L-R*R+d*d)/(2*d)
      const side=pole.addScaledVector(delta,-pole.dot(delta)).normalize()
      const a=delta.clone().multiplyScalar(mid).addScaledVector(side,Math.sqrt(Math.max(0,L*L-mid*mid)))
      const b=delta.multiplyScalar(d).sub(a)
      sample.margin=L+R-distance
      sample.target.copy(target);sample.base.copy(origin);sample.mid.copy(origin).add(a)
      const A=rotate(upper,a.normalize())
      const B=rotate(lower.clone().applyQuaternion(A),b.normalize()).multiply(A)
      bend(first,A);bend(middle,B)
      return sample
   }
   return {reach,L,R,sample}
 }
 const lean=(tilt,yaw=0,roll=0,nod=0,look=0,angle=0)=>{
   bend('Spine02',rot(tilt*.496,yaw*.362,roll*.475))
   bend('Spine01',rot(tilt*.763,yaw*.731,roll*.854))
   bend('Spine',rot(tilt,yaw,roll))
   bend('neck',rot(tilt+nod*.443,yaw+look*.503,roll+angle*.416))
   bend('Head',rot(tilt+nod,yaw+look,roll+angle))
 }
 const arms=[],legs=[]
 for(const sign of [-1,1]){
   const n=sign>0?'Left':'Right'
   legs.push({...chain(n+'UpLeg',n+'Leg',n+'Foot'),sign,n})
   arms.push({...chain(n+'Arm',n+'ForeArm',n+'Hand'),sign,n})
 }
 return {root,model,space,point,parts,nodes,aim,bend,arms,legs,lean}
}

