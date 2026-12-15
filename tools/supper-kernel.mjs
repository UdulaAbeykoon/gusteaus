// Browser-only geometry checks for the table service. Measure the final
// skinned position, including the small jaw correction in expression.js.
import {Vector3,Matrix4,BufferGeometry,Float32BufferAttribute} from 'three'
import {MeshBVH} from 'three-mesh-bvh'
const p=new Vector3(),m=new Matrix4(),n=new Matrix4()
const mm=x=>Math.round(x*1e6)/1e3
function meshPart(mesh,inside){
 const pos=mesh.geometry.attributes.position,ix=mesh.geometry.index.array
 const mapping=new Map(),indices=[]
 for(let i=0;i<ix.length;i+=3){
   if(!inside(p.fromBufferAttribute(pos,ix[i])))continue
   for(let j=0;j<3;j++){
      const k=ix[i+j]
      if(!mapping.has(k))mapping.set(k,mapping.size)
      indices.push(mapping.get(k))
   }
 }
 const geometry=new BufferGeometry()
 const a=new Float32BufferAttribute(new Float32Array(mapping.size*3),3)
 geometry.setAttribute('position',a);geometry.setIndex(indices)
 const list=Uint32Array.from(mapping.keys())
 const load=(before)=>{
    mesh.skeleton.update()
    for(let i=0;i<list.length;i++){
       const index=list[i]
       p.fromBufferAttribute(pos,index)
       if(before)before(p)
       mesh.applyBoneTransform(index,p)
       p.applyMatrix4(mesh.matrixWorld)
       a.setXYZ(i,p.x,p.y,p.z)
    }
    if(geometry.boundsTree)geometry.boundsTree.refit()
    else geometry.boundsTree=new MeshBVH(geometry)
    geometry.computeBoundingBox()
    return geometry
 }
 return {load,geometry}
}
function closest(g,h,matrix){
 if(!g.boundsTree)g.boundsTree=new MeshBVH(g,{indirect:true})
 if(!h.boundsTree)h.boundsTree=new MeshBVH(h,{indirect:true})
 const a={},b={}
 if(!g.boundsTree.closestPointToGeometry(h,matrix,a,b,.000001,.024))return [24]
 return [mm(a.distance),...a.point.toArray().map(mm),...b.point.toArray().map(mm)]
}
const sat=x=>Math.min(1,Math.max(0,x))
const ease=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
function checkSoup(actor,scene,step){
 const face=meshPart(actor.meshes[0],p=>p.y>.593&&p.z>.029)
 const rig=actor.rig,spoon=actor.root.getObjectByName('Consommé')
 const [bowl,handle]=spoon.children,rows=[]
 let china
 scene.traverse(o=>{if(o.geometry?.name==='Soupière')china=o.geometry})
 if(!china)throw Error('Missing bowl')
 const intoBowl=new Matrix4().makeTranslation(0,-.7747,-.576)
 const local=actor.root.matrixWorld.clone().invert()
 const intoChair=new Matrix4().multiplyMatrices(intoBowl,local)
 const head=rig.nodes.Head,bind=rig.parts.Head
 const wrist=rig.arms[0].hand.children[0]
 let grip
 let talk=0
 function mouth(p){
    const x=p.x*.89,y=(p.y+1)*.89,z=p.z*.89
    const d=1.5686-y
    const jaw=ease(-.008,.024,d)*(1-ease(.037,.097,d))*(1-ease(.016,.081,Math.abs(x)))*ease(.042,.09,z)
    p.y-=jaw*talk*.0083;p.z-=jaw*talk*.0039
 }
 for(let frame=0;frame<2080;frame+=step){
    const a=actor.update(frame/60)
    const row={frame,c:a.cycle,sip:a.sip,close:a.sipClose}
    talk=a.talk
    if(a.cycle>=2.917&&a.cycle<5.579){
       const faceGeom=face.load(mouth)
       const gap=closest(faceGeom,bowl.geometry,bowl.matrixWorld)
       const facePoint=new Vector3(...gap.slice(1,4).map(x=>x*.001))
       const at=head.worldToLocal(facePoint).multiplyScalar(head.getWorldScale(p).x).applyQuaternion(bind.q).add(bind.p)
       row.mouth=gap.length===1?[24]:[gap[0],...at.toArray().map(mm),...gap.slice(4)]
       row.shaft=closest(faceGeom,handle.geometry,handle.matrixWorld)[0]
    }
    if(a.cycle<=2.723){
       row.bowl=closest(china,bowl.geometry,m.multiplyMatrices(intoChair,bowl.matrixWorld))
       row.steel=closest(china,handle.geometry,m.multiplyMatrices(intoChair,handle.matrixWorld))
    }
    if(frame%193===0){
       row.hand=closest(wrist.geometry,handle.geometry,m.copy(wrist.matrixWorld).invert().multiply(handle.matrixWorld))
    }
    rows.push(row)
 }
 return rows
}
window.supperProbe=(step=1)=>{
 const dinner=paris.engine.guestPose(),actors=dinner.company
 let scene=actors[0].root
 while(scene.parent)scene=scene.parent
 for(const actor of actors)actor.root.updateWorldMatrix(true,true)
 return checkSoup(actors.find(q=>q.id==='teacher'),scene,step)
}
