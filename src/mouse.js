import * as T from 'three'
import {groom} from './hero/groom.js'
import {tissue} from './hero/skin.js'
import {expression} from './hero/face.js'
import {locomotion} from './hero/body.js'
import {vibrissae} from './hero/vibrissae.js'
import {streamSupport} from './hero/support.js'
import {tailRig} from './hero/tail.js'
export const heroSize=.125
export {pelvisY,uprightPitch} from './hero/support.js'
export function character(model){
 const residue={value:new T.Vector4()}
 const marks=Array.from({length:6},()=>({value:new T.Vector2()}))
 const paws=['FrontPawL','FrontPawR','BackPawL','BackPawR']
 const root=model.getObjectByName('Pip'),parts={},materials=new Set()
 root.traverse(o=>{
   parts[o.name]=o
   if(!o.isMesh)return
   o.castShadow=true;o.receiveShadow=true
   // Each palm can land in a different puddle. Share the shader
   // across all four while keeping an independent pair of weights.
   const i=paws.indexOf(o.parent?.name)
   const mat=i>=0&&o.material.name==='Fingers'?(o.material=o.material.clone()):o.material
   const part=mat.name==='Mulberry'?4:i<0?5:i
   if(!materials.has(mat)){materials.add(mat);tissue(mat,residue,marks[part])}
   if(mat.name==='Whisker')o.castShadow=false
 })
 const whiskers=vibrissae(parts)
 const hair=groom(parts,residue),face=expression(parts),legs=locomotion(root,parts),tail=tailRig(root,parts)
 const coast=streamSupport(root,parts)
 let standing=0
 function drive(p,t){
    root.position.set(p.x,p.y,-p.d)
    root.scale.setScalar(p.size)
    // On the curved lip the pelvis comes over the toes. Keep the
    // simulation point between the heels, so the shift carries no speed.
    if(p.onRim){
       const crouch=p.bend*p.onRim,settle=p.taste*p.onRim
       const reach=(.208*crouch+.024*settle)*p.size
       root.position.x-=reach*Math.sin(p.yaw)
       root.position.z-=reach*Math.cos(p.yaw)
       root.position.y-=(.0776*crouch+.024*settle)*p.size
       p={...p,crouch,settle,yaw:p.yaw-.294*crouch}
    }
    // The pelvis rotates over the supporting hind leg. The direction
    // used by the planted toes stays in the player's travel frame.
    const sway=(p.skitter||0)*(-.147*Math.sin(p.gait-1.031)+.044*Math.cos(2*p.gait-1.317))
    root.rotation.set(p.pitch,p.yaw+sway,p.roll-.18*sway,'YXZ')
    if(p.bonnet)root.quaternion.slerp(p.bonnet.pose,p.bonnet.weight)
    standing=p.stand
    const stains=p.deposits
    residue.value.set(stains?.dust||0,stains?.wine||0,stains?.oil||0,p.soaked||0)
    marks[4].value.set(stains?.cream||0,stains?.coulis||0)
    for(let i=0;i<4;i++){
       const f=stains?.feet?.[i],s=i<2?.62:0
       marks[i].value.set(Math.max(s*marks[4].value.x,f?.kind==='cream'?f.load:0),
                          Math.max(s*marks[4].value.y,f?.kind==='sauce'?f.load:0))
    }
    hair(p,t);face(p,t)
    if(p.soft||p.trough&&Number.isFinite(p.floor))coast(p)
    legs(p,t);tail(p,t)
 }
 const v=new T.Vector3()
 return {root,drive,whiskers,get standing(){return standing},tail:tail.points,nose:out=>parts.Snout.getWorldPosition(out),grip:out=>parts.FrontPawR.getWorldPosition(out),
   joints:()=>Object.fromEntries(['FrontPawL','FrontPawR','BackPawL','BackPawR','Head','Snout','Tail00','FrontElbowR','BackElbowR'].map(k=>[k,parts[k].getWorldPosition(v).toArray()]))}
}
