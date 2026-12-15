// Evaluate both wrist orientation and load, including during the
// independent turns to check what is happening elsewhere in the kitchen.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='checks/counter'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:960,height:665}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,420))})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?clean&test')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 const data=await p.evaluate(()=>{
    paris.freeze(true)
    const {run:r,engine:e}=paris
    r.warp('windowSide');r.clock=1.2;paris.still(1/60,true)
    const {root}=e.subject()
    let scene=root
    while(scene.parent)scene=scene.parent
    const a=root.position.clone(),b=a.clone(),c=a.clone(),normal=a.clone(),finger=a.clone(),axis=a.clone(),v=a.clone(),w=a.clone()
    const all=[],profiles={},stew=[]
    for(const name of ['Commis','Pâtissière','Poissonnier','Saucier']){
       const actor=scene.getObjectByName(name)
       let cloth
       actor.traverse(o=>{if(o.isSkinnedMesh)cloth=o})
       for(const side of ['Left','Right']){
          const key=name+'-'+side
          const elbow=actor.getObjectByName(side+'ForeArm'),wrist=actor.getObjectByName(side+'Hand')
          const socket=wrist.children.find(o=>o.children.some(h=>h.name&&h.isMesh))
          const grip=socket.children.find(o=>o.name&&o.isMesh)
          all.push({key,actor,cloth,elbow,wrist,socket,grip,measure:[]})
       }
    }
    const scaled=a=>a.map(n=>Math.round(100*n)/100)
    for(const {key,cloth,elbow,wrist,socket,grip} of all){
       elbow.getWorldPosition(b);wrist.getWorldPosition(c)
       axis.copy(c).sub(b).normalize()
       normal.set(0,0,1).transformDirection(socket.matrixWorld)
       v.crossVectors(normal,axis).normalize()
       normal.crossVectors(axis,v)
       const points=[]
       for(const obj of [cloth,grip]){
          for(let i=0;i<obj.geometry.attributes.position.count;i++){
             obj.getVertexPosition(i,w).applyMatrix4(obj.matrixWorld).sub(c).multiplyScalar(1000)
             const h=w.dot(axis)
             if(h< -119||h>64||w.length()>148)continue
             points.push(scaled([Number(obj===grip),h,w.dot(v),w.dot(normal)]))
          }
       }
       profiles[key]=points
    }
    for(let i=0;i<2160;i++){
       const t=i/60
       const poses=e.staffPose(t)
       if(i%3===0){
          const point=o=>o.getWorldPosition(v).toArray()
          for(const {key,actor,elbow,wrist,socket} of all){
             if(!['Poissonnier-Right','Saucier-Right'].includes(key))continue
             const tool=scene.getObjectByName(key.startsWith('P')?'Louche':'Cuillère')
             const shaft=a.set(0,1,0).applyQuaternion(tool.getWorldQuaternion(tool.quaternion.clone()))
             stew.push({t,key,actor:point(actor),a:point(elbow.parent),b:point(elbow),c:point(wrist),tool:point(tool),shaft:shaft.toArray()})
          }
       }
       for(const {actor,elbow,wrist,socket,measure} of all){
          elbow.getWorldPosition(b);wrist.getWorldPosition(c)
          socket.updateWorldMatrix(true,false)
          finger.set(0,1,0).transformDirection(socket.matrixWorld)
          normal.set(0,0,1).transformDirection(socket.matrixWorld)
          axis.copy(c).sub(b).normalize()
          const angle=Math.acos(Math.max(-1,Math.min(1,axis.dot(finger))))
          const twist=Math.asin(v.crossVectors(finger,normal).dot(axis))
          const pitch=Math.asin(normal.dot(axis))
          measure.push(scaled([t,angle*180/Math.PI,twist*180/Math.PI,pitch*180/Math.PI]))
       }
    }
    return {profiles,stew,hands:all.map(({key,measure})=>({key,measure}))}
 })
 writeFileSync(dir+'/hands.json',JSON.stringify(data))
 for(const {key,measure} of data.hands){
   const peak=k=>measure.reduce((a,b)=>Math.abs(a[k])>Math.abs(b[k])?a:b)
   const min=measure.reduce((a,b)=>a[1]<b[1]?a:b)
   console.log(key,min[1],peak(1)[1],peak(2)[2],peak(3)[3],peak(1)[0]+'s')
   assert.ok(measure.every(q=>q.every(Number.isFinite)))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
