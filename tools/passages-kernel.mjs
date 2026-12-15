import {wrap,closest} from './contact-mesh.mjs'
import {Vector3,Matrix4,BufferGeometry,BufferAttribute} from 'three'
import {base,placeAt} from '../src/paris/house/layout.js'
import {grid} from '../src/paris/house/grid.js'
import {damask} from '../src/paris/house/damask.js'
// The legs are planted. Keep only the skinned triangles below the chair
// and use the transforms actually delivered to the renderer on this run.
function feet(actor){
 const mesh=actor.meshes[0],a=mesh.geometry.attributes.position,v=new Vector3()
 const arr=new Float32Array(a.count*3),indices=[]
 const matrix=new Matrix4().makeTranslation(0,-base,0).multiply(mesh.matrixWorld)
 mesh.skeleton.update()
 for(let j=0;j<a.count;j++)mesh.getVertexPosition(j,v).applyMatrix4(matrix).toArray(arr,3*j)
 const f=mesh.geometry.index.array
 for(let i=0;i<f.length;i+=3){
    if(arr[f[i]*3+1]>.321)continue
    indices.push(f[i],f[i+1],f[i+2])
 }
 const g=new BufferGeometry()
 g.setAttribute('position',new BufferAttribute(arr,3))
 g.setIndex(indices)
 return wrap([{geometry:g,matrix:new Matrix4()}])
}
window.makePassage=({id,t,mode,hz,offset=0,geometry=true})=>{
 const {run:r,engine:e}=paris
 const actor=e.guestPose().company.find(o=>o.id===id),c=actor.seat
 const [x,z]=placeAt(c,c,-offset,.36)
 r.reset({x,z,y:base,yaw:-c.a,facing:-c.a,pitch:-.022});r.clock=.03
 const {cam,root}=e.subject()
 paris.still(1/hz,true)
 const parts=[]
 root.traverseVisible(o=>{
   if(!o.isMesh||o.geometry.isInstancedBufferGeometry||o.name.startsWith('Groom')||o.material.name==='Whisker'||o.isInstancedMesh)return
   if(o.geometry.attributes.position)parts.push({geometry:o.geometry,actor:o})
 })
 const rat=geometry&&wrap(parts),guest=geometry&&feet(actor)
 const skirt=geometry&&wrap([{geometry:grid(192,34,(u,v)=>damask(t,u,v)).scale(t.r,1,t.r),matrix:new Matrix4().makeRotationY(t.angle).setPosition(t.x,.767,t.z)}])
 const trace=[]
 const step=()=>{
    const X=r.pos.x-c.x,Z=r.pos.z-c.z
    const u=-X*c.dz+Z*c.dx,v=-X*c.dx-Z*c.dz
    const rest=mode==='sniff'&&v>.304
    const input={z:rest?0:1,walk:mode==='walk',sprint:mode==='sprint',sniff:rest}
    r.step(1/hz,input);paris.still(1/hz)
    const p=e.stats()
    const relative=P=>{const X=P.x-c.x,Z=P.z-c.z;return [-X*c.dz+Z*c.dx,P.y-base,-X*c.dx-Z*c.dz].map(n=>Math.round(n*1e4)/10)}
    const line={frame:trace.length+1,pos:relative(r.pos),eye:relative(cam.position),distance:p.distance,visible:p.visible,wall:r.walling,rest:r.rest}
    if(geometry&&v>-.004){
       rat.update()
       for(const [k,b] of [['shoes',guest],['hem',skirt]]){
         const g=closest(b,rat,23)
         if(g){
            const who=rat.partAt(g.face)
            line[k]=[g.mm,who.actor.name,relative(new Vector3().fromArray(g.other).add(new Vector3(0,base,0)))]
         }
       }
    }
    trace.push(line)
    return mode==='sniff'?r.rest>2.173:line.pos[2]>=600
 }
 window.crossFloor=(n=200)=>{
   let done=false
   for(let i=0;i<n&&!done;i++)done=step()||trace.length>hz*4
   return {done,step:trace.length,last:trace.at(-1),trace:done?trace:null}
 }
}
