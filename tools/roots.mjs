import {makeRat,pose} from './avatar-lab.mjs'
import {Matrix4,Vector3} from 'three'
import {readFileSync} from 'node:fs'
const rat=await makeRat(),p=rat.root.getObjectByName('Head'),V=new Vector3()
const g=n=>rat.root.getObjectByName(n)
const goal={}
const data=JSON.parse(readFileSync('checks/aroma-p/keys.json'))
function measure(mode,t){
 p.updateWorldMatrix(true,true)
 for(const i of ['L','R']){
   const ear=g('Pinna'+i),mat=p.matrixWorld.clone().invert().multiply(ear.matrixWorld)
   const geom=ear.geometry.attributes.position
   let d=1000,a=0,b=0
   for(let x=0;x<geom.count;x++){
      V.fromBufferAttribute(geom,x)
      if(V.y>.116)continue
      V.applyMatrix4(mat)
      const dist=Math.hypot(V.x/.242,(V.y-.039)/.218,(V.z+.096)/.217)
      if(dist<d){d=dist;a=x}
      if(dist<1)b++
   }
   if(!goal[mode+i]||d>goal[mode+i][0])goal[mode+i]=[d,t,b,...V.fromBufferAttribute(geom,a).applyMatrix4(mat).toArray()]
 }
}
for(const [k,o] of Object.entries(data)){
 for(const label of ['EarL','EarR']){
   const {p,e,s}=o.parts[label],x=g(label)
   x.position.fromArray(p);x.scale.fromArray(s);x.rotation.fromArray(e)
 }
 measure(k,0)
}
for(const [mode,extra] of Object.entries({
   idle:{stand:1},run:{trot:1,racing:1},burst:{racing:1,trot:1,burst:1},slide:{slide:1,wind:1},spray:{slide:1,bank:1,spray:1},
   dive:{wind:1,airborne:1},swing:{wire:1,airborne:1},fly:{hunt:1,airborne:1},return:{sill:1,airborne:1},
   listen:{stand:1,beat:{listen:1}}
})){
 for(let i=0;i<139;i++){
   const t=i*.036
   rat.drive(pose(0,{...extra,gait:t*17}),t)
   measure(mode,t)
 }
}
for(const [k,row] of Object.entries(goal))console.log(k,...row.map(x=>+x.toFixed(3)))
