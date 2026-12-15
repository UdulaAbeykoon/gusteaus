import {Vector3,Quaternion,Euler} from 'three'
import {grasp} from '../trapeze.js'
import {mix,ease} from '../../run.js'
import {flavours} from './stations.js'
const {sin,cos,PI}=Math
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const key=new Quaternion(),rim=new Quaternion()
// The two contact patches are on the same lower arc of the skin.
// Work in the animated head's frame to include its angle and jaw motion.
export function catchSlice(d){
 const {snack,nibble:t}=d
 if(!snack)return
 const {f}=snack,food=flavours[f.id]
 const chew=ease(.489,.834,t)
 const swallow=ease(.789,1.078,t)
 const grab=ease(.114,.499,t)*(1-ease(.864,1.289,t))
 const handle=.0173
 const diameter=mix(handle,handle*.43,swallow)
 const scale=diameter/food.r
 const grip=snack.grip??={grips:[],q:new Quaternion(),centre:V()}
 grip.grab=grab;grip.scale=scale
 grip.lift=head=>{
    head.getWorldQuaternion(grip.q)
    const high=mix(-.538,-.376-.016*cos(29.32*t),chew)
    const reach=mix(-.337,-.481,chew)
    head.localToWorld(grip.centre.set(0,high,reach))
    grip.q.multiply(key.setFromEuler(new Euler(.074*sin(t*11.66),0,.06*cos(t*7.2))))
    for(const s of [-1,1]){
       const goal=V(s*.83,-.379,.029).multiplyScalar(diameter)
       goal.applyQuaternion(grip.q).add(grip.centre)
       rim.setFromEuler(new Euler(-.071,-s*.381,-s*.881,'ZYX'))
       const q=grip.q.clone().multiply(rim)
       const wrist=goal.clone().sub(V(0,grasp.y,grasp.z).applyQuaternion(q).multiplyScalar(.125))
       grip.grips[s>0?1:0]={goal,q,wrist}
    }
    grip.q.multiply(key.setFromAxisAngle(V(0,1,0),PI/2))
 }
 return grip
}
