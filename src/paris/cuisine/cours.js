// The cutting edge travels with the row of cut planes. The wrist and
// finger targets are sampled from the very same transform as the blade.
import {Vector3,Quaternion} from 'three'
import {mix,ease} from '../../run.js'
import {fungus,base,chefs} from '../house/layout.js'
import {capX,capZ} from './champignons.js'
import {manchon} from '../house/grip.js'
const V=(x,y,z)=>new Vector3(x,y,z),Q=()=>new Quaternion()
const point=o=>o.getWorldPosition(V())
const pose=o=>o.getWorldQuaternion(Q())
const {sin,cos,max,min,sqrt,abs}=Math
const place=(bone,q)=>{
 bone.quaternion.copy(pose(bone.parent).invert().multiply(q))
 bone.updateWorldMatrix(false,false)
}
const restX=fungus.x-.176,restZ=fungus.z+.045
export function placeTool(knife,p){
 const lift=p?.hand||0,high=p?.raised??1
 const rock=mix(.019,.011+.118*high,lift)
 const slide=(high-.5)*.023
 const height=.00043+lift*(.071*high+.0032)+.041*sin(lift*Math.PI)
 const x=mix(restX,capX+(p?.edge||0),lift)
 const z=mix(restZ,capZ+.017+slide,lift)
 knife.rotation.set(rock,0,0,'YXZ')
 knife.position.set(x,fungus.y+height+.096*sin(rock),z)
}

function sidestep(actor,s){
 const {joints}=actor
 const name=s>0?'Left':'Right'
 const hip=joints[name+'UpLeg'],shin=joints[name+'Leg'],foot=joints[name+'Foot']
 const zero=[hip,shin,foot].map(o=>o.quaternion.clone())
 const anchor=point(foot),u=point(shin).sub(point(hip)),v=anchor.clone().sub(point(shin))
 const l=u.length(),r=v.length()
 u.normalize();v.normalize()
 const [a,b,c]=[hip,shin,foot].map(pose)
 const restAxis=anchor.clone().sub(point(hip)).normalize()
 const pole=u.clone().addScaledVector(restAxis,-restAxis.dot(u)).normalize()
 if(pole.z<.4)pole.set(s*.06,0,1)
 return offset=>{
    if(!offset){
       ;[hip,shin,foot].forEach((o,i)=>o.quaternion.copy(zero[i]))
       hip.updateWorldMatrix(false,true)
       return
    }
    const axis=anchor.clone().add(offset).sub(point(hip))
    const d=min(l+r-.00003,max(abs(l-r)+.00001,axis.length()))
    axis.normalize()
    const away=pole.clone().addScaledVector(axis,-pole.dot(axis)).normalize()
    const k=(l*l+d*d-r*r)/(2*d)
    const upper=axis.clone().multiplyScalar(k).addScaledVector(away,sqrt(max(0,l*l-k*k)))
    const lower=axis.multiplyScalar(d).sub(upper)
    place(hip,Q().setFromUnitVectors(u,upper.normalize()).multiply(a))
    place(shin,Q().setFromUnitVectors(v,lower.normalize()).multiply(b))
    place(foot,c)
 }
}
export function shiftStation(actor){
 const {root}=actor
 const legs=[sidestep(actor,-1),sidestep(actor,1)]
 let moved=false
 return p=>{
    if(!p&&!moved)return
    moved=!!p
    root.position.x=chefs.baker.x+(p?.shift||0)
    root.position.y=p?-.058*p.move*p.move:0
    root.updateWorldMatrix(false,true)
    legs[0](p?.right)
    legs[1](p?.left)
 }
}

export function lessonLean(p,t,lean){
    const {shift,release,hand,reach,pressing,glance,move}=p
    const fade=ease(0,.43,shift)
    const strength=release
    const bob=.014*sin(t*2.97)
    const bend=.191+.137*reach+.054*pressing-.054*move-.039*glance
    const watch=.356+.041*reach+.062*hand-.166*glance+.018*cos(2.91*t)
    const facing=mix(-.241,.099,hand)+.071*(1-reach)
    const goal=[bend,.097*fade-.107*reach*(1-hand)+.039*pressing,
       -.071*move+.023*reach+bob,watch,mix(facing,.681-.307*fade,glance),-.047*reach+.097*glance+bob]
    for(let i=0;i<6;i++)lean[i]=mix(lean[i],goal[i],strength)
}
export function teach(actor,tool,p,t,s,contact,fingers,palm){
 const {shift,release,pick,hand,reach,offer,pressing}=p
 const pass=sin(reach*Math.PI)
 const rest=V(chefs.baker.x+shift+s*.185,base+1.124+.013*sin(t*3.32+s),chefs.baker.z+.281)
 const tangent=V(-s*.332,-.416,1),normal=V(0,-1,-.14)
 let target,along,inward
 if(s<0){
    target=V(0,.042,-.151).applyQuaternion(tool.quaternion).add(tool.position)
    target.y+=base
    along=manchon.along.clone().applyQuaternion(tool.quaternion)
    inward=manchon.normal.clone().applyQuaternion(tool.quaternion)
 }else{
    const guard=hand*(1-offer)
    target=V(capX+.0856+.00158*pressing+.046*(1-guard),base+fungus.y+.03696+.076*(1-guard)+.005*(1-guard)*sin(2.87*t),
          capZ-.053+.032*guard+.014*offer)
    along=V(-.47-.365*offer,-.284,1)
    inward=V(-.277*offer,-1,-.177)
 }
 rest.lerp(target,reach)
 rest.y+=.067*pass
 contact.lerp(rest,release)
 fingers.lerp(tangent.lerp(along,reach),release)
 palm.lerp(normal.lerp(inward,reach),release)
 actor[s>0?'left':'right'].shape(s>0?release>.51?'repos':'grip':pick>.527?'manche':release>.54?'repos':'grip')
}

export function lessonEyes(p,t,pin,player,powder){
 const {release,reach,glance,pressing,pick,hand}=p
 const ingredient=V().copy(pin)
 ingredient.lerp(V(restX,base+fungus.y+.052,restZ-.137),release)
 ingredient.lerp(V(capX,base+fungus.y+.031,capZ),max(pick,hand))
 if(player)ingredient.lerp(V().copy(player).add(V(0,.112,0)),glance)
 return {powder,ingredient,work:.957,joy:.187*release+.583*glance+.061*pressing,
   surprise:.374*glance,talk:glance*(.288+.243*cos(t*21.4)),squint:.223*pressing}
}
