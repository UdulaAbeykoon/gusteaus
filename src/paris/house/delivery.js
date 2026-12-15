import {ease} from '../../run.js'
import {diff} from '../cuisine/serviceFloor.js'
import {Group,Mesh,PlaneGeometry} from 'three'
import {servingRig} from './porteur.js'
import {grounding,velvetBow} from './silver.js'
import {envelope,passClearance} from './aisle.js'
import {base} from './layout.js'
import {isCrepe} from '../cuisine/crepes.js'
import {passBell} from '../cuisine/stations.js'
import {tableware} from '../cuisine/service.js'
import {patron} from '../cuisine/orders.js'
import {covers} from '../cuisine/tableside.js'
import {runnerStep} from './deliveryMotion.js'
function shade(parent,m,x,y,z){
 const material=m.soft.clone()
 material.color.setHex(0x4e2119);material.opacity=.709
 const o=new Mesh(new PlaneGeometry(.285,.285).rotateX(-Math.PI/2),material)
 o.position.set(x,y+.0013,z);parent.add(o)
 return o
}
export function roomService(scene,m,cast,map){
 const layer=new Group()
 layer.position.y=base;layer.name='Service des potages'
 scene.add(layer)
 const {root,rig,meshes,acting}=servingRig(cast.runner,cast.palms,m,'charles')
 root.name='Charles'
 layer.add(root)
 const ground=grounding(root,m)
 velvetBow(rig,m)
 const env=envelope(map,true),separate=passClearance(env.pieces)
 const hands=tableware(root,m)
 // Build an extra setting only when that guest receives a dish.
 // Each spoon disturbs only the liquid in its own bowl.
 const china=new Map()
 function setting(site){
    const {x,y,z,guest}=site
    const dish=tableware(layer,m)
    dish.bowl.position.set(x,y,z)
    dish.contact=shade(layer,m,x,y,z)
    china.set(guest,dish)
    return dish
 }
 const served=setting(covers.find(s=>s.guest===patron))
 const drop=shade(layer,m,passBell.x,passBell.y,passBell.z)
 let last,p,at,ledger
 const advance=r=>{
   const t=r.clock,orders=r.cooking.orders,q=orders.q
   if(t===last&&p?.q===q&&r.pos===at&&ledger===orders)return p
   ledger=orders
   const b=r.supportBlock
   const ride=b?.person==='charles'&&r.ground&&Math.abs(b.top-r.pos.y)<.004&&at===r.pos
   const X=b?.x,Y=b?.top,Z=b?.z
   last=t;at=r.pos
   p=runnerStep({root,rig,acting},q,t,orders.trip,orders.foot)
   p.held=!!orders.hands
   ground(p)
   hands.bowl.visible=p.held
   if(p.held){
      hands.bowl.position.copy(p.cup)
      const meal=orders.hands
      const facing=orders.trip?.road?.goal.yaw??.248
      hands.bowl.rotation.y=meal.art?diff(meal.turn,facing)*ease(20.453,27.731,p.q):0
      hands.set(orders.hands,orders.hands.spice)
   }
   drop.visible=!!orders.counter
   for(const site of covers){
      const id=site.guest,order=orders.atSeat(id)?.served
      const dish=china.get(id)||(order&&setting(site))
      if(!dish)continue
      dish.contact.visible=dish.bowl.visible=!!order
      const base=map.house.settings[id]
      if(base)base.top=base.y0+(isCrepe(order)?.047:order?.089:.0001)
      if(order){
         dish.bowl.rotation.y=order.turn||0
         dish.set(order,order.spice)
      }
   }
   root.updateWorldMatrix(false,true)
   env.pose(rig,p)
   if(ride&&Math.abs(b.x-X)+Math.abs(b.z-Z)+Math.abs(b.top-Y)<.069){
      r.pos.x+=b.x-X;r.pos.z+=b.z-Z
      r.pos.y=r.groundY=b.top
   }
   return p
 }
 function update(r,dining,kitchen,cam){
    layer.visible=dining||kitchen
    if(!layer.visible)return
    const frame=advance(r)
    const fine=Math.hypot(frame.x-cam.position.x,frame.z-cam.position.z)<(meshes[0].visible?6.4:5.9)
    meshes[0].visible=fine;meshes[1].visible=!fine
    root.visible=(frame.x> -9.6&&kitchen)||(frame.x< -7.09&&dining)
    for(const [id,dish] of china) dish.contact.visible=dish.bowl.visible=dining&&!!r.cooking.orders.atSeat(id)?.served
    drop.visible=kitchen&&!!r.cooking.orders.counter
 }
 function clear(r,dt){
    if(p&&Math.abs(r.pos.x-p.x)<.951&&Math.abs(r.pos.z-p.z)<.974)separate(r,dt)
 }
 return {root,rig,meshes,acting,hands,served,china,get frame(){return p},get orders(){return ledger},advance,update,clear,pieces:env.pieces}
}

