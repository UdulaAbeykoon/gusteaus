import {attention,presentation} from './attention.js'
import {model} from '../assets.js'
import {articulate,nearTable} from './joints.js'
import {expression} from './expression.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {Group,Matrix4,Sphere,Vector3} from 'three'
import {roomService} from './delivery.js'
import {aisle} from './aisle.js'
import {porter} from './porteur.js'
import {liveried} from './silver.js'
import suit from '../../../art/guests/businessman.glb'
import hands from '../../../art/guests/mains.glb'
import mentor from '../../../art/guests/teacher.glb'
import grey from '../../../art/guests/judge.glb'
import evening from '../../../art/guests/business-woman.glb'
import cap from '../../../art/guests/elderly-man.glb'
import shawl from '../../../art/guests/elderly-woman.glb'
import visitor from '../../../art/guests/man.glb'
import {tables,base,seats,pass,depth,sky} from './layout.js'
import {tableside} from './reservations.js'
import {diner} from './diner.js'
// The worktop mirror has the same plan view as the camera. Both see
// seated guests between the same two jambs. Reserve a generous radius
// for gestures and props, and leave all near-door shadows intact.
export function atDoor(eye){
 const d=eye.x-pass,z=eye.z,w=1.458
 if(d<3.716||Math.abs(z)>depth-.273||eye.y<base||eye.y>base+sky-.27)return null
 const lo=1.128*Math.hypot(d,w+z)
 const hi=1.128*Math.hypot(d,w-z)
 return actor=>{
    const x=pass-actor.x
    const a=x*z+actor.z*d,k=w*(d+x)
    return x<.461||a>=-k-lo&&a<=k+hi
 }
}
const data={teacher:mentor,judge:grey,'business-woman':evening,'elderly-man':cap,'elderly-woman':shawl,man:visitor}
export async function guests(loader){
 const [palms,service,...cuts]=await Promise.all([hands,suit,...Object.values(data)].map(async bytes=>(await model(loader,bytes)).scene))
 const originals=Object.fromEntries(Object.keys(data).map((key,i)=>[key,cuts[i]]))
 // Clone the armatures, keeping bind-space positions, textures and mesh
 // buffers shared. Dyes must be independent even on the same body type.
 function tailored(source){
    const figure=clone(source)
    const cloth=new Map()
    figure.traverse(o=>{
       if(!o.isSkinnedMesh)return
       if(!cloth.has(o.material))cloth.set(o.material,o.material.clone())
       o.material=cloth.get(o.material)
    })
    return figure
 }
 const actors=tableside.map(({model})=>tailored(originals[model]))
 return {actors,palms,service,runner:tailored(service)}
}
export function reception(scene,materials,cast,map){
 const {house}=map
 const hall=new Group()
 hall.name='Service du soir';hall.position.y=base;hall.visible=false
 scene.add(hall)
 const waiter=porter(cast.service,cast.palms,materials),setting=liveried(waiter,materials)
 const service=new Group();service.name='Service en salle';service.position.y=base;service.visible=false
 service.add(waiter.root);scene.add(service)
 waiter.setting=setting
 const corridor=aisle(waiter,map)
 const runner=roomService(scene,materials,cast,map)
 house.crossing=r=>{runner.advance(r);return corridor.advance(r)}
 house.serviceFrame=()=>waiter.frame
 house.clearLane=(r,dt)=>{corridor.clear(r,dt);runner.clear(r,dt)}
 function advance(run,cam){
    const frame=corridor.advance(run)
    const fine=Math.hypot(frame.x-cam.position.x,frame.z-cam.position.z)<(waiter.meshes[0].visible?6.4:5.9)
    waiter.meshes[0].visible=fine;waiter.meshes[1].visible=!fine
    setting.update(frame,run.interaction)
 }
 const company=tableside.map(({id,model,table,chair},j)=>{
    const rig=diner(id,cast.actors[j],cast.palms,materials)
    const seat=seats(tables[table])[chair]
    const {x,z,a}=seat
    hall.add(rig.root)
    rig.root.position.set(x,0,z)
    rig.root.rotation.y=a+Math.PI
    rig.root.updateWorldMatrix(true,true)
    const acting=expression(materials,id,rig,model)
    for(const o of rig.meshes){
       o.castShadow=o.receiveShadow=true
       o.material.roughness=.873
       materials.light(o.material,'guest')
       const local=new Matrix4().copy(o.matrixWorld).invert().multiply(rig.root.matrixWorld)
       o.boundingSphere=new Sphere(new Vector3(0,.776,.138),1.04).applyMatrix4(local)
    }
    // Clothes share the centimetre armature and the body's world bounds.
    if(acting.dinner)acting.dinner.boundingSphere=rig.meshes[0].boundingSphere
    const actor={...rig,id,x,z,seat,acting}
    const pose=articulate(actor,house.guests[id])
    const observe=attention(seat,base)
    let last=-1,frame
    actor.sample=(t,p,event,run)=>{
       if(t===last)return frame
       const orders=run?.cooking.orders||runner.orders
       const dish=orders?.atSeat(id)
       const busy=run?.cooking.active?.guest===id||dish?.served&&(t-dish.arrival)%13.862<8.517
       const sight=p?presentation(seat,observe(t,p,event,run),busy?null:waiter.frame):null
       frame=actor.update(t,sight,orders);last=t;pose()
       return frame
    }
    actor.sample(0)
    return actor
 })
 house.advance=nearTable(company)
 function update(run,visible,cam,hard,kitchen){
    runner.update(run,visible,kitchen,cam)
    service.visible=visible||kitchen
    if(service.visible)advance(run,cam)
    if(service.visible&&!visible&&waiter.frame.x< -9.09)service.visible=false
    hall.visible=visible
    if(!visible)return
    const door=run.room==='kitchen'&&atDoor(cam.position)
    for(const actor of company){
       actor.root.visible=!door||door(actor)
       const d=Math.hypot(actor.x-cam.position.x,actor.z-cam.position.z,base+.91-cam.position.y)
       const fine=d<(actor.meshes[0].visible?5.67:5.18)
       actor.meshes[0].visible=fine;actor.meshes[1].visible=!fine
       const a=actor.sample(run.clock,run.pos,run.interaction?.current,run)
       if(a.course)runner.china.get(actor.id)?.wake(actor.rig.spoon)
       actor.acting.set(a.blink,a.lookX,a.lookY,a.talk,a.notice,a.smile,a.flavour)
    }
 }
 return {company,waiter,update,corridor,runner}
}
