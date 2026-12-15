import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Group,Scene,PerspectiveCamera,WebGLRenderTarget} from 'three'
import {shine,counterPatch} from '../src/paris/house/shine.js'
import {base,work} from '../src/paris/house/layout.js'
const lens=new PerspectiveCamera(53,1.556,.014,3140),pane=new Group()
pane.position.set(0,base+work.h,work.z)
pane.scale.set(work.w,work.d,1)
const project=counterPatch()
function look(x,y,z,pitch,yaw,aspect){
 lens.aspect=aspect
 lens.position.set(x,base+y,z)
 lens.rotation.set(-pitch,yaw,0,'YXZ')
 lens.updateProjectionMatrix();lens.updateMatrixWorld(true)
}
test('Reflection culling rejects an invisible counter and preserves the entire visible sliver, even from just above a corner',()=>{
 look(0,1.76,4.04,-.089,.156,1.61)
 lens.fov=30;lens.updateProjectionMatrix()
 assert.equal(project(lens,pane),null)
 lens.fov=53
 let seen=0,empty=0
 const v=new Vector3()
 for(const aspect of [.424,.763,1,1.64,2.23]){
    for(let i=0;i<96;i++){
       look(1.857*Math.sin(i*1.933),work.h+.039+1.33*Math.sin(i*3.62)**2,3.468+1.68*Math.cos(i*7.863),
            .173+.643*Math.sin(i*2.076),i*1.38,aspect)
       const q=project(lens,pane)
       if(!q)empty++
       for(let j=0;j<=17;j++)for(let k=0;k<=8;k++){
          v.set((j/17-.5)*work.w,0,(k/8-.5)*work.d).add(pane.position).project(lens)
          if(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))>1)continue
          seen++
          const u=(1-v.x)*.5,t=(1+v.y)*.5
          assert.ok(q&&q.l<=u+1e-8&&q.r>=u-1e-8&&q.b<=t+1e-8&&q.t>=t-1e-8)
       }
    }
 }
 assert.ok(seen>800&&empty>40)
})
test('The cropped reflection preserves pixel positions, restores the viewport outside the kitchen and leaves the main camera alone',()=>{
 const scene=new Scene(),rt=new WebGLRenderTarget(640,410)
 const trim=shine(scene,pane,rt)
 look(.3,1.454,4.114,.036,-.216,1.63)
 assert.ok(trim(lens,true))
 const {x,y,z:w,w:h}=rt.viewport
 assert.ok(w*h>0&&w*h<640*410)
 const copy=lens.clone(),projection=lens.projectionMatrix.clone()
 scene.onBeforeRender(null,scene,lens,null)
 assert.ok(projection.equals(lens.projectionMatrix))
 scene.onBeforeRender(null,scene,copy,rt)
 for(let j=0;j<29;j++){
    const point=new Vector3(j/23-.65,Math.sin(j),-1.361)
    const a=point.clone().applyMatrix4(projection),b=point.clone().applyMatrix4(copy.projectionMatrix)
    assert.ok(Math.abs((1+a.x)*320-(1+b.x)*w/2-x)<1e-7)
    assert.ok(Math.abs((1+a.y)*205-(1+b.y)*h/2-y)<1e-7)
    assert.ok(Math.abs(a.z-b.z)<1e-9)
 }
 assert.ok(trim(lens,false))
 assert.deepEqual(rt.viewport.toArray(),[0,0,640,410])
 assert.equal(pane.userData.mirrorCrop,null)
})


test('The kitchen reflection reuses the main pose and always restores automatic updates',()=>{
 const scene=new Scene(),glass=new Group()
 glass.position.copy(pane.position);glass.scale.copy(pane.scale)
 const states=[]
 glass.onBeforeRender=function(_,world,cam,token){
    assert.equal(this,glass)
    states.push([world.matrixWorldAutoUpdate,cam.matrixWorldAutoUpdate,token])
    if(token==='fail')throw Error('restore')
    return token
 }
 const enable=shine(scene,glass,new WebGLRenderTarget(640,410))
 look(.3,1.454,4.114,.036,-.216,1.63)
 assert.equal(enable(lens,true),true)
 assert.equal(glass.onBeforeRender(null,scene,lens,'reflection'),'reflection')
 assert.equal(scene.matrixWorldAutoUpdate,true)
 assert.throws(()=>glass.onBeforeRender(null,scene,lens,'fail'),/restore/)
 assert.equal(scene.matrixWorldAutoUpdate,true)
 glass.onBeforeRender(null,scene,lens.clone(),'probe')
 enable(lens,false)
 glass.onBeforeRender(null,scene,lens,'street')
 assert.deepEqual(states,[[false,true,'reflection'],[false,true,'fail'],[true,true,'probe'],[true,true,'street']])
})
