import {coulis} from './coulis.js'
import {grains} from './grains.js'
import {tastedFood} from './refreshment.js'
import {liquidPatch} from './wine.js'
import {cabinet} from './cabinet.js'
import * as T from 'three'
import {base} from '../house/layout.js'
import {ease,clamp,mix} from '../../run.js'
const {PI,cos,sin,abs,min,max,hypot,sqrt,exp}=Math
const {Matrix4,Vector3,Object3D,Quaternion,Color}=T
const rotation=new Quaternion()
const scratch=new Matrix4(),relative=new Matrix4(),identity=new Matrix4(),temp=new Matrix4()
const vec=(x,y,z)=>new Vector3(x,y,z)
const hidden=new Matrix4().makeScale(1e-5,1e-5,1e-5)
function changePart(part,delta,skipShadow,m){
 if(part.replacement){
    part.replacement.matrix.copy(delta)
    part.replacement.matrixWorldNeedsUpdate=true
    return
 }
 const inst=part.mesh
 if(!inst)return
 const fade=skipShadow&&(part.material===m.soft||part.material===m.boxshade)
 const matrix=fade?hidden:scratch.multiplyMatrices(delta,part.start)
 if(inst.userData.movePart)inst.userData.movePart(part.id,matrix)
 else {
   inst.setMatrixAt(part.id,matrix)
   inst.instanceMatrix.needsUpdate=true
 }
 if(!inst.userData.roving){
    inst.userData.roving=true
    inst.boundingSphere.radius+=17
 }
}
function shadows(parent,m){
 const ink=m.soft.clone();ink.color.setHex(0x1c0815);ink.opacity=.83
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),ink,420)
 shadows.renderOrder=2;shadows.frustumCulled=false;shadows.count=0
 parent.add(shadows)
 let n=0
 const spot=new Object3D()
 const add=(x,y,z,w,depth,a=0)=>{
    if(n>=420)return
    spot.position.set(x,y+.00124,z)
    spot.rotation.set(-PI*.5,a,0,'YXZ')
    spot.scale.set(w,depth,1);spot.updateMatrix();shadows.setMatrixAt(n++,spot.matrix)
 }
 return d=>{
    n=0
    for(const item of d.items.values()){
       const {spec,r,h,body}=item
       if(item.stowed)continue
       if(!body||!item.changed){
          const broad=spec.kind==='long'||spec.kind==='carrot'||spec.kind==='crescent'
          const w=broad?item.rest.w:r*2,depth=broad?item.rest.d:r*2
          const slope=spec.kind==='carrot'?spec.args[5]:0
          add(spec.x,spec.y,spec.z,w*1.46,depth*1.46,slope)
          add(spec.x+.003,spec.y-.00024,spec.z+.005,w*2.163,depth*2.158,slope)
          continue
       }
       if(item.filling){
          // Track the actual contact edge under a rocking cup.
          const normal=body.vectorToLocalFrame({x:0,y:1,z:0})
          const tilt=hypot(normal.x,normal.z)
          if(tilt>.04){
             const edge=normal.y>.283?.795*r:r
             const v=d.transform(item,spec.x-normal.x*edge/tilt,spec.y+(normal.y>.283?0:h),spec.z-normal.z*edge/tilt)
             const y=d.below(v.x,v.y+.008,v.z,item)
             const k=1-ease(.006,.037,v.y-y)
             if(k>.013)add(v.x,y,v.z,k*r*1.377,k*r*.617,Math.atan2(v.x-body.position.x,v.z-body.position.z))
          }
       }
       const pot=item.liquid||spec.kind==='pepper'
       const start=d.transform(item,spec.x,spec.y+r,spec.z)
       const end=d.transform(item,spec.x,spec.y+h-r,spec.z)
       for(const t of pot?[0,.269,.486,.697,.864]:[.451]){
          const x=mix(start.x,end.x,t),y=mix(start.y,end.y,t),z=mix(start.z,end.z,t)
          const surface=d.below(x,y,z,item)
          const close=1-ease(r*.631,r*4.686,y-surface)
          const w=r*3.631*close*(pot&&t>.55?.623:1)
          if(w>.004)add(x,surface,z,w,w*1.12)
       }
    }
    shadows.count=n;shadows.instanceMatrix.needsUpdate=true
 }
}
export function cellar(k){
 const {group,m,pieces}=k
 const changes=new Map(),spills=[],shade=shadows(group,m)
 const sauces=coulis(k),seasoning=grains(k),update=cabinet(k,changePart),bites=tastedFood(k,changePart,changes)
 let dirty=true,torn=false
 return (r,hard=false)=>{
    const d=r.interaction?.dynamics
    if(!d)return
    bites(d)
    for(const row of k.carrots){
       const removed=r.interaction.recent.has(row.coin.key)
       if(removed===row.removed)continue
       row.removed=removed
       for(const part of row.parts)changePart(part,removed?hidden:identity,false,m)
    }
    seasoning(d)
    sauces(d)
    update(r)
    for(const item of d.items.values()){
       const {body,spec,version,origin,changed}=item
       const prior=changes.get(spec.key)||0
       if(version!==prior||changed&&hard){
          const prop=pieces.get(spec.key)
          if(changed){
             const {x,y,z,w}=body.quaternion
             relative.makeRotationFromQuaternion(rotation.set(x,y,z,w))
             relative.setPosition(body.position.x,body.position.y,body.position.z)
             relative.multiply(temp.makeTranslation(-origin.x,-origin.y,-origin.z))
          }else relative.identity()
          if(prop)for(const part of prop.list)changePart(part,relative,changed,m)
          changes.set(spec.key,version)
          dirty=true
       }
    }
    for(let i=0;i<d.puddles.length;i++){
       const state=spills[i]??=liquidPatch(group,m)
       state.update(d.puddles[i],d,r.clock)
    }
    for(let i=d.puddles.length;i<spills.length;i++)spills[i].root.visible=false
    if(d.tangle!==torn){
       torn=d.tangle
       for(const part of pieces.get('vine').list)changePart(part,torn?hidden:identity,false,m)
    }
    if(dirty){shade(d);dirty=false}
 }
}
