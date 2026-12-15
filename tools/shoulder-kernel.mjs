import {MeshBVH} from 'three-mesh-bvh'
import {BufferGeometry,BufferAttribute,Vector3,Matrix4,Triangle} from 'three'

const V=()=>new Vector3(),A=V(),B=V(),C=V(),M=new Matrix4(),inverse=new Matrix4()
export function skin(node){
 const {geometry:g}=node
 const p=g.attributes.position
 const geo=new BufferGeometry()
 const position=new BufferAttribute(new Float32Array(p.count*3),3)
 geo.setAttribute('position',position)
 geo.setIndex(g.index.clone())
 const result={},triangle=new Triangle()
 let bvh
 function update(){
    node.updateWorldMatrix(true,false)
    for(let j=0;j<p.count;j++){
       node.getVertexPosition(j,A)
       position.setXYZ(j,A.x,A.y,A.z)
    }
    if(!bvh)bvh=new MeshBVH(geo,{maxLeafSize:7})
    else bvh.refit()
    inverse.copy(node.matrixWorld).invert()
 }
 function query(q,range){
    if(!bvh.closestPointToPoint(q,result,0,range))return range
    const start=3*result.faceIndex
    triangle.setFromAttributeAndIndices(position,geo.index.getX(start),geo.index.getX(start+1),geo.index.getX(start+2))
    triangle.getNormal(B)
    const sign=B.dot(C.subVectors(q,result.point))>=0?1:-1
    return sign*result.distance
 }
 function gap(mesh,limit,sample=1,signed=false){
    M.multiplyMatrices(inverse,mesh.matrixWorld)
    mesh.geometry.boundsTree??=new MeshBVH(mesh.geometry,{indirect:true,maxLeafSize:7})
    const p=mesh.geometry.attributes.position
    let best=limit
    for(let j=0;j<p.count;j+=sample){
       A.fromBufferAttribute(p,j)
       mesh.userData.deform?.(A)
       const dis=query(A.applyMatrix4(M),limit)
       best=Math.min(best,signed?dis:Math.abs(dis))
    }
    if(!signed&&best<limit&&bvh.intersectsGeometry(mesh.geometry,M))return -Math.max(best,.00001)
    return best
 }
 return {update,gap}
}
export function contact(node,scale=1){
 const s=skin(node)
 s.update()
 return target=>{
    target.updateWorldMatrix(true,false)
    return s.gap(target,.086/scale,4,false)*scale
 }
}
export function analysis(e){
 const chef=e.crew.linguini,face=skin(chef.face.root.getObjectByName('Visage'))
 const coat=skin(chef.root.getObjectByName('Linguini · veste'))
 const hat=skin(chef.face.root.getObjectByName('Plis de coton'))
 const rat=e.subject().root
 const names=['Nose','Cheeks','Chin','PinnaL','PinnaR','Coat','PadBackL','PadBackR','PadFrontL','PadFrontR']
 const parts=names.map(name=>rat.getObjectByName(name))
 function gap(body,scale,skip,mask=names){
    body.update()
    const result={}
    for(const [i,o] of parts.entries())if(o&&mask.includes(o.name)){
       const d=body.gap(o,57/scale,o.name.startsWith('Pad')?2:skip,body===coat)
       result[names[i]]=+(d*scale).toFixed(3)
    }
    return result
 }
 return (k,precise)=>{
    rat.updateWorldMatrix(true,true)
    const skin=gap(face,chef.face.root.getWorldScale(A).x*1000,precise?1:17)
    const cloth=k>29&&k<87?gap(coat,1000,precise?1:27,['Coat','PadBackL','PadBackR','PadFrontL','PadFrontR']):{}
    const toque=k>79?gap(hat,chef.face.root.getWorldScale(A).x*1000,precise?1:13):{}
    const surface=k>=33&&k<=82?[chef.left,chef.right].map(hand=>hand.aligned.children.find(m=>m.visible&&m.name==='plateau')).find(Boolean):null
    let hand
    if(surface){
       surface.updateWorldMatrix(true,false)
       const tray=contact(surface,surface.getWorldScale(A).y)
       hand=Object.fromEntries(parts.filter(p=>p?.name.startsWith('PadBack')).map(v=>[v.name,+(1000*tray(v)).toFixed(4)]))
    }
    return {k,skin,cloth,toque,hand}
 }
}
