import {Vector3,Quaternion,Euler} from 'three'
import {mix,clamp,ease} from '../../run.js'
import {base} from '../house/layout.js'
const v=(x,y,z)=>new Vector3(x,y,z)
const quat=()=>new Quaternion()
const world=o=>o.getWorldPosition(v())
const attitude=o=>o.getWorldQuaternion(quat())
const {cos,sin,PI,max,min,sqrt}=Math

function place(bone,q){
    bone.quaternion.copy(attitude(bone.parent).invert().multiply(q))
    bone.updateWorldMatrix(false,false)
}
function leg(joints,side){
 const part=side>0?'Left':'Right'
 const hip=joints[part+'UpLeg'],knee=joints[part+'Leg'],foot=joints[part+'Foot']
 const upper=world(knee).sub(world(hip)),lower=world(foot).sub(world(knee))
 const l=upper.length(),r=lower.length()
 upper.normalize();lower.normalize()
 const q1=attitude(hip),q2=attitude(knee),q3=attitude(foot)
 return (speed,angle,hurry,bend,reach,offset)=>{
    let u=(angle/(PI*2)+.5*(side>0?1:0))%1
    const flight=clamp((u-.5)*2),swing=sin(flight*PI)
    const distance=mix(.487,.663,hurry)
    // Stance is linear in distance. The swing heel travels on a cubic
    // which has a horizontal tangent before the next strike.
    const forward=(u<.5?.5-u*2:ease(0,1,flight)-.5)*distance*speed
    const height=swing*swing*(.084+.059*hurry)*speed
    const roll=(.064*sin(2*PI*u)+.236*sin(2*PI*flight))*speed
    const spread=.105+.053*reach
    const z=forward-.016+offset*side-.027*reach
    const target=v(side*spread,base+.099+height+max(.161*roll,-.078*roll),z)
    const axis=target.clone().sub(world(hip))
    const len=clamp(axis.length(),Math.abs(r-l)+.001,l+r-.0001)
    axis.normalize()
    const bendAxis=v(side*.061,0,1)
    bendAxis.addScaledVector(axis,-axis.dot(bendAxis)).normalize()
    const d=(l*l+len*len-r*r)/(2*len)
    const shin=axis.clone().multiplyScalar(d).addScaledVector(bendAxis,sqrt(max(0,l*l-d*d)))
    const ankle=axis.multiplyScalar(len).sub(shin)
    place(hip,quat().setFromUnitVectors(upper,shin.normalize()).multiply(q1))
    place(knee,quat().setFromUnitVectors(lower,ankle.normalize()).multiply(q2))
    place(foot,quat().setFromEuler(new Euler(roll,side*.121*reach,0)).multiply(q3))
 }
}
export function stride(actor){
 const {root,joints}=actor
 const rest=joints.Hips.position.clone()
 const legs=[leg(joints,-1),leg(joints,1)]
 return (q,dip=0,lean=0,strideOffset=0)=>{
   const rate=ease(.024,1.21,q.speed)
   const hurry=ease(1.631,3.112,q.speed)
   const bob=(1-cos(q.stride*2))*.5
   const drop=dip+(.046-.032*bob+.032*hurry)*rate
   const point=v(.003+.018*rate*sin(q.stride),base+.89616-drop,.0114+lean)
   joints.Hips.position.copy(joints.Hips.parent.worldToLocal(point))
   joints.Hips.updateWorldMatrix(false,true)
   for(const leg of legs)leg(rate,q.stride,hurry,dip,clamp(4*dip),strideOffset)
 }
}
