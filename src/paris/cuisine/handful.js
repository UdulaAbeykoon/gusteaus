import {liftCarrot} from './rondelles.js'
import {Vector3,Quaternion,Euler} from 'three'
import {ease} from '../../run.js'
import {produce} from './market.js'
import {agaric} from './agaric.js'
import {mouthful} from './mouthful.js'
import {flavours} from './stations.js'
import {base} from '../house/layout.js'
const {cos,sin,max,min,PI}=Math
const V=()=>new Vector3(),Q=()=>new Quaternion()
const xAxis=new Vector3(1,0,0),yAxis=new Vector3(0,1,0)
const flavoursInOrder=['green','tomato','aubergine','carrot','squash','onion','mushroom']
export const tasteNote=c=>c?.crumb?.kind||(c?.type==='taste'&&!c.collect?flavoursInOrder[c.food]:undefined)
const wet=new Set(['jam','broth','cream','lemon','butter','berry','scallop','mousse'])
// Position the bite by the cut edge, not the middle of its bounding box.
// Thin rounds have their cut face along X. Their top edge touches the two
// incisors, their opposite edges rest between the pads of the fingers.
function portion(c){
 const crumb=c.crumb?.shape!=='cut'&&c.crumb
 const geo=crumb?mouthful(crumb):c.cap!==undefined?agaric(c.cap,c.cap+1):produce(c.food,2)
 const scale=c.round?.scale??(crumb?.0186:.0167/flavours[c.food].r)
 const sx=c.round?.width??scale*(crumb?1:.661)
 const xyz=geo.attributes.position
 let top=-Infinity,left=Infinity,right=-Infinity,front=Infinity,back=-Infinity
 for(let i=0;i<xyz.count;i++){
    const x=xyz.getX(i)*sx,y=xyz.getY(i)*scale,z=xyz.getZ(i)*scale
    left=min(z,left);right=max(z,right)
    front=min(x,front);back=max(x,back)
    top=max(top,y)
 }
 const finish=!crumb?'market':wet.has(crumb.shape)?'wet':'dry'
 return {geo,scale,sx,left,right,front,back,top,finish}
}
export function handful(){
 let record,index,portionNow
 const position=V(),point=V(),axes=Q(),orientation=Q(),local=Q(),scale=V()
 const start=V(),offset=V(),euler=new Euler()
 const left={point:V(),frame:Q()},right={point:V(),frame:Q()}
 const bite={left,right,position,scale,orientation,point}
 function align(head,root){
    const {t}=record
    const {sx,scale:s,left:L,right:R,front,back,top}=portionNow
    const lift=ease(.362,.713,t)
    const cycle=cos((t-.862)*29.318)
    const descend=1-ease(.412,.837,t)
    // Take three progressively smaller mouthfuls. A tiny pull away
    // from the incisors separates the chewing strokes.
    const size=record.collect?1:(1-.328*ease(.846,.936,t))*(1-.556*ease(1.061,1.152,t))*(1-ease(1.253,1.357,t))
    const appear=record.round?1:record.cap!==undefined?ease(.396,.452,t):ease(.351,.414,t)
    const radius=size*appear
    scale.set(radius*sx,radius*s,radius*s)
    const pull=(1-cycle)*.00037*ease(.864,.976,t)
    head.localToWorld(point.set(0,-.209,-.433))
    head.getWorldQuaternion(axes)
    const tilt=.298+.054*cycle+.094*descend
    axes.multiply(local.setFromAxisAngle(xAxis,tilt))
    orientation.copy(axes).multiply(local.setFromAxisAngle(yAxis,PI*.5))
    const height=max(.0002,top*size-.00148+pull)
    const across=(R+L)*.5
    const forward=(front+back)*.5
    offset.set(-across*size,-height,forward*size).applyQuaternion(axes)
    const origin=record.step||record.origin
    const dx=record.x-origin.x,dz=record.z-origin.z
    const length=Math.hypot(dx,dz)
    const catchAt=min(length,record.sourceKey?.123:.106)
    const reach=catchAt/max(length,.0001)
    start.set(origin.x+reach*dx,base+record.y+(record.sourceKey?.003:.013),origin.z+reach*dz)
    position.copy(point).add(offset).lerp(start,1-lift)
    position.y+=.0111*sin(lift*PI)
    if(record.round)liftCarrot(record.round,t,position,orientation)
    bite.reach=record.round?ease(.2,.38,t)*(1-ease(.413,.592,t)):0
    const letGo=record.collect?ease(.739,1.032,t):ease(1.227,1.51,t)
    bite.amount=ease(.173,.394,t)*(1-letGo)
    bite.pinch=ease(.28,.426,t)*(1-(record.collect?ease(.723,.905,t):ease(1.156,1.414,t)))
    for(const sign of [-1,1]){
       const hand=sign<0?left:right
       const side=(sign<0?-L:R)*size
       const x=sign*(side+.00481+.00058*descend-.00389*bite.reach)
       hand.point.set(x,-.0025-.00073*sign,.00781-forward*size-.00412*bite.reach).applyQuaternion(axes).add(position)
       root.worldToLocal(hand.point)
       euler.set(.221+.071*descend,sign*(.236+.112*descend),-sign*1.427,'YXZ')
       hand.frame.copy(root.quaternion).invert().multiply(axes).multiply(local.setFromEuler(euler))
    }
 }
 bite.align=align
 return c=>{
    if(c?.type!=='taste'||c.collect&&!c.round||c.fromMouth||c.t>=1.512)return null
    if(record!==c||index!==c.food){
       record=c;index=c.food
       portionNow=portion(c)
       bite.geo=portionNow.geo;bite.finish=portionNow.finish
    }
    return bite
 }
}
