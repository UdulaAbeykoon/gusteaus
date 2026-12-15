import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3,Vector4,PerspectiveCamera,ShaderLib} from 'three'
import {motionHistory,motionTags} from '../src/paris/poseMotion.js'
import {makeRat,pose} from './avatar-lab.mjs'
const pip=await makeRat()
const rig=motionTags(pip.root,pip.tail)
function token(label){
   const p=pip.root.getObjectByName(label)
   const m=p.material,sh={uniforms:{},vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader}
   m.onBeforeCompile(sh)
   assert.ok(sh.fragmentShader.includes('gl_FragColor.a=actorTag;'))
   return sh.uniforms.actorTag.value
}
test('Sharing skin and nail shaders preserves independent paw motion',()=>{
   for(const [p,j] of [['FrontL',4],['FrontR',7],['BackL',10],['BackR',13]]){
      const limb=p.slice(0,-1),side=p.slice(-1)
      assert.equal(token('Groom '+limb+'Arm'+side),(8+j)/128)
      assert.equal(token('Groom '+limb+'Sleeve'+side),(8+j+1)/128)
      assert.equal(token('Pad'+p),(40+j+2)/128)
   }
   assert.equal(token('Groom Coat'),8/128)
   assert.equal(token('Groom Cheeks'),9/128)
   assert.equal(token('PinnaL'),42/128)
   assert.equal(token('PinnaR'),43/128)
   const distinct=new Set(),compiled=new Set()
   pip.root.traverse(o=>{
      if(o.material?.name!=='Nail')return
      distinct.add(token(o.name))
      compiled.add(o.material.customProgramCacheKey())
   })
   assert.equal(distinct.size,4)
   assert.equal(compiled.size,1)
})
test('Reprojection follows every joint and both ends of a moving tail through a camera orbit',()=>{
 const cam=new PerspectiveCamera(68,1.21,.009,1164)
 const motion=motionHistory(),{jointFrame,trailDelta,worldRow}=motion.uniforms
 const last=new Matrix4(),view=new Matrix4()
 const d=new Vector3(.013,-.007,.021)
 let points=[],chain=[]
 for(let i=0;i<=13;i++){
   const t=i/60
   const cut=i===0||i===10
   pip.drive(pose(0,{speed:1.57,gait:i*.41,d:1.57*t,trot:1,skitter:1,scurry:true,yaw:-t*.48,hard:cut}),t)
   pip.root.updateMatrixWorld(true)
   cam.position.set(-.25+Math.sin(2*t)*.372,.261,.446-.91*t)
   cam.lookAt(.02,.083,-1.24*t);cam.updateMatrixWorld()
   view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   motion.update(view,last,!cut,rig)
   const q=rig.nodes.map(b=>d.clone().applyMatrix4(b.matrixWorld).applyMatrix4(view))
   const w=Array.from({length:7},(_,j)=>{
      const f=j*26/6,k=Math.min(Math.floor(f),25)
      return pip.tail[k].clone().lerp(pip.tail[k+1],f-k).applyMatrix4(view)
   })
   for(let j=0;j<q.length;j++){
      const prev=q[j].clone().applyMatrix4(jointFrame[j])
      assert.ok(prev.distanceTo(cut?q[j]:points[j])<1e-8,'joint '+j)
   }
   if(!cut){
      const street=view.clone().invert().premultiply(last)
      for(let j=0;j<7;j++){
         const z=new Vector4(...w[j].toArray(),1)
         const r=z.clone().applyMatrix4(street).addScaledVector(trailDelta[j],z.dot(worldRow))
         const h=new Vector3(r.x,r.y,r.z).multiplyScalar(1/r.w)
         assert.ok(h.distanceTo(chain[j])<1e-9,'tail link '+j)
      }
   }else assert.ok(trailDelta.every(a=>a.lengthSq()===0))
   points=q;chain=w;last.copy(view)
 }
})
