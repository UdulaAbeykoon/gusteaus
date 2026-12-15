import {wrap,closest} from './contact-mesh.mjs'
import {Matrix4,Vector3} from 'three'
import {base} from '../src/paris/house/layout.js'
import {chives,maple,warmer} from '../src/paris/house/mise.js'

const round=x=>Math.round(1e4*x)/1e4
// Include every instance of the moving object. Element transforms vary
// with the chef's arms and the live player's position each frame.
function payload(group){
 const parts=[]
 group.traverse(o=>{
   if(!o.isMesh||o.geometry.isInstancedBufferGeometry||o.name.startsWith('Groom')||o.material.name==='Whisker')return
   for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
      const row={geometry:o.geometry,actor:o}
      if(o.isInstancedMesh){
         const matrix=new Matrix4(),tr=new Matrix4()
         o.getMatrixAt(j,tr)
         row.actor={name:o.name,get matrixWorld(){return matrix.multiplyMatrices(o.matrixWorld,tr)},userData:{}}
      }
      parts.push(row)
   }
 })
 if(!parts.length)throw Error('No triangles in '+group.name)
 return wrap(parts)
}
function frame(){
 const {root}=paris.engine.subject()
 let scene=root
 while(scene.parent)scene=scene.parent
 const c=scene.getObjectByName('Commis'),tool=scene.getObjectByName('Ciboulette')
 const left=c.getObjectByName('LeftHand'),right=c.getObjectByName('RightHand')
 const group=tool.parent
 group.updateWorldMatrix(true,true)
 const props=[tool,left,right].map(payload)
 const axis=new Vector3(),finger=new Vector3(),wrist=new Vector3()
 const sockets=[left,right].map(o=>[o,o.children.find(p=>p.children.some(h=>h.name&&h.isMesh))])
 function angles(){
    return sockets.map(([hand,socket])=>{
       hand.parent.getWorldPosition(axis)
       hand.getWorldPosition(wrist)
       axis.subVectors(wrist,axis).normalize()
       finger.set(0,1,0).transformDirection(socket.matrixWorld)
       return round(finger.angleTo(axis)*180/Math.PI)
    })
 }
 const tick=()=>{group.updateWorldMatrix(true,true);for(const item of props)item.update()}
 return {root,props,tick,angles}
}
window.reachTest=()=>{
 const {props,tick,angles}=frame()
 const out=[]
 for(let h=0;h<=20;h++){
    const hold=h/20,rec={hold,margin:99,error:0,bend:[0,0],gap:[99,99,99],farthest:[0,0,0],nearHand:99}
    for(let j=0;j<95;j++){
       const a=j*2.399963
       const cue={look:(1+Math.cos(a))*.5,hold,turn:1.13*Math.sin(3*a),nod:.281+.59*Math.sin(a)}
       const s=paris.engine.staffPose(j*.1267,cue)
       tick()
       rec.margin=Math.min(rec.margin,...s.slice(6).map(k=>round(k.margin*1000)))
       rec.error=Math.max(rec.error,...s.slice(6).map(k=>round(k.error*1000)))
       angles().forEach((a,i)=>rec.bend[i]=Math.max(rec.bend[i],a))
       props.forEach(({box},i)=>{
          rec.gap[i]=Math.min(rec.gap[i],round((box.min.y-warmer.h-maple.h)*1000))
          rec.farthest[i]=Math.min(rec.farthest[i],round(box.min.z))
       })
       const c=closest(props[0],props[1],Math.min(22,rec.nearHand))
       if(c)rec.nearHand=c.mm
    }
    out.push(rec)
 }
 return out
}
window.testService=({mode,hz,dir,t,offset=0})=>{
 const {run:r,engine:e}=paris
 const target=chives.x-.028,rev=dir<0,begin=rev?-3.299:-4.209
 const dt=1/hz,yaw=Math.PI*.5*dir
 r.reset({x:begin,z:-6.114+offset,y:base+warmer.h+(rev?0:maple.h),yaw,facing:yaw,pitch:.024})
 r.clock=t
 paris.still(dt,true)
 const {props,tick,angles,root}=frame(),rat=payload(root)
 let rest=0,returning=false,jumped=false
 const out=[]
 for(let i=0;i<4.2*hz;i++){
    const d=(r.pos.x-target)*dir
    if(mode==='turn'&&d>-.058)returning=true
    if(mode==='stop'&&d>-.149)rest+=dt
    if(mode==='leap'&&d>-.347&&!jumped){r.jump();jumped=true}
    const pause=rest>0&&rest<1.04
    r.step(dt,{z:pause?0:returning?-1:1,sniff:pause,sprint:mode==='sprint',walk:mode==='walk'})
    paris.still(dt)
    if(Math.abs(r.pos.x-target)<.54){
       tick();root.updateWorldMatrix(true,true);rat.update()
       const mm=props.map(item=>{
          const g=closest(item,rat,78)
          return g?[g.mm,rat.partAt(g.face).actor.name,g.hit,g.other]:[78]
       })
       out.push({i,x:round(r.pos.x),z:round(r.pos.z),gap:mm,eye:round(e.stats().distance),visible:e.stats().visible,bend:angles()})
    }
    if(returning?d<-.316:d>.444)break
 }
 return {trace:out,tri:[rat,...props].map(a=>a.triangles),finish:round(r.pos.x)}
}


// Include the cuffs when the rat crosses the short side of the board.
let station
window.sleeveGap=()=>{
 if(!station){
    const {root}=paris.engine.subject()
    let scene=root
    while(scene.parent)scene=scene.parent
    const c=scene.getObjectByName('Commis')
    const props=[c.getObjectByName('LeftForeArm'),c.getObjectByName('RightForeArm'),scene.getObjectByName('Ciboulette')]
    station={props:props.map(payload),rat:payload(root),root,parent:c.parent}
 }
 const {props,rat,root,parent}=station
 parent.updateWorldMatrix(true,true)
 root.updateWorldMatrix(true,true)
 rat.update()
 return props.map(mesh=>{
    mesh.update()
    const g=closest(mesh,rat,41)
    return g?[g.mm,rat.partAt(g.face).actor.name,g.hit,g.other]:[41]
 })
}
