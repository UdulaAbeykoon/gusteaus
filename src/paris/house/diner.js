import {listen} from './aftertaste.js'
import {Group} from 'three'
import {figure,v,rot} from './posture.js'
import {manner} from './banquet.js'
import {respond} from './attention.js'
import {gesture,firstTaste} from './conversation.js'
import {tableside} from './reservations.js'

const fit={
 teacher:[.632,.012,.146,.153,.39,.00001,-.00022,.005],
 judge:[.60314,.01,.132,.143,.323,-.000289,.000031],
 'business-woman':[.558,-.006,.126,.127,.339,.00013,.00013],
 'elderly-man':[.6216,.017,.122,.151,.331,.00013,.00013],
 'elderly-woman':[.64842,.075,.157,.14,.376,-.00006,-.00025],
 man:[.557,.009,.13,.145,.344,-.00008,.00001]
}
export function diner(id,model,hands,m){
 const root=new Group()
 root.name=id;root.add(model)
 const rig=figure(root,model),seating=tableside.find(g=>g.id===id)
 const [height,forward,spread,heels,reach,right,left,split=.029]=fit[seating.model]
 const {legs,lean,bend,parts}=rig
 const both=parts.LeftUpLeg.p.clone().lerp(parts.RightUpLeg.p,.5)
 model.position.copy(v(0,height,forward).sub(both))
 model.updateMatrixWorld(true)
 const meshes=[]
 root.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
 meshes.sort((a,b)=>b.geometry.index.count-a.geometry.index.count)
 meshes.forEach((o,i)=>o.visible=!i)
 for(const leg of legs){
    const {n,sign:s}=leg
    leg.reach(v(s*heels,parts[n+'Foot'].p.y+(s<0?right:left),reach+s*split),v(s*spread,0,1))
    bend(n+'Foot',rot(0,s*.074))
 }
 const act=hands?manner(rig,seating,hands,m):null
 function update(t=0,sight,orders){
    // Conversation can run on this table's own rhythm. A plate placed
    // by the player must always use the actual moment of arrival.
    const now=t
    t+=seating.delay||0
    rig.space()
    const a=gesture(t,seating,orders)
    if(seating.service)firstTaste(a,orders?.atSeat(id),now)
    const partner=tableside[seating.pair]
    if(partner.service)listen(a,orders?.atSeat(partner.id),now,seating)
    respond(a,sight)
    lean(a.tilt,a.turn,a.roll,a.nod-a.tilt,a.yaw-a.turn,a.angle)
    act?.(t,a)
    root.updateWorldMatrix(false,true)
    return a
 }
 update()
 return {root,rig,meshes,update}
}
