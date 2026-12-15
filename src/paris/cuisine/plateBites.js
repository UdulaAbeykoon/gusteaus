import {Box3,Matrix4,Ray,Vector3} from 'three'
import {ease} from '../../run.js'
const {sin,cos,abs,min,max,sqrt}=Math
// The outer rows of the draped slice, its skin and lower face are
// displaced together. The two rounded cutouts follow the incisor pair.
export function tastedPlates(first,second){
 const plates=[]
 for(const [side,group] of [['main',first],['north',second]]){
    const sets=[]
    for(const obj of group.children)if(obj.userData.sections){
       if(side==='north')obj.geometry=obj.geometry.clone()
       const geometry=obj.geometry
       sets.push({geometry,segments:obj.userData.sections,source:geometry.getAttribute('position').array.slice()})
    }
    const grains=group.children.filter(o=>o.userData.perSlice).map(o=>({
       n:o.userData.perSlice,matrices:o.instanceMatrix,data:o.instanceMatrix.array.slice()
    }))
    plates.push({group,side,sets,grains,key:''})
 }
 return function refresh(bites){
    for(const plate of plates){
       const {group,side,sets}=plate
       const row=bites.filter(b=>b.side===side)
       const current=row.map(b=>b.key+(b.removed?'*':'')).join(' ')
       if(current===plate.key)continue
       plate.key=current
       for(const {n,matrices,data} of plate.grains){
          matrices.array.set(data)
          for(const b of row)if(b.removed){
             for(let i=b.index*n;i<(b.index+1)*n;i++)matrices.array[i*16+13]=.047
          }
          matrices.needsUpdate=true
       }
       for(const {geometry,source,segments} of sets){
          const attribute=geometry.getAttribute('position'),data=attribute.array
          data.set(source)
          for(const b of row){
             const part=segments.find(p=>p.id===b.index)
             if(!part)continue
             const {X,Z,w,offset,count}=part
             if(b.removed){
                // Collapse just these triangles inside the porcelain.
                data.fill(0,3*offset,3*(offset+count))
                continue
             }
             const dx=-sin(b.angle-group.rotation.y),dz=cos(b.angle-group.rotation.y)
             for(let i=offset;i<offset+count;i++){
                const u=source[3*i]-X,v=source[3*i+2]-Z
                const a=u*dx+v*dz,h=-u*dz+v*dx
                const reach=abs(abs(h)-.147*w)
                const size=w*.208
                if(a<.48*w||reach>size)continue
                const k=ease(.48,.97,a/w)
                const bite=sqrt(max(0,size*size-reach*reach))
                const delta=(bite+.038*w)*k
                data[i*3]-=dx*delta;data[i*3+2]-=dz*delta
             }
          }
          attribute.needsUpdate=true;geometry.computeVertexNormals()
       }
    }
 }
}

const local=new Ray(),point=new Vector3()
// A plate contains ~100k triangles in eight batches. Each short run of
// adjacent indices follows one strip across the face of a vegetable.
// Skip whole strips before testing the real cut edges. Update after a
// bite deforms a plate, independently for each of the two servings.
const bounds=new WeakMap(),a=new Vector3(),b=new Vector3(),c=new Vector3()
const tray=new Matrix4()
function strips(geometry){
 const pos=geometry.attributes.position,indices=geometry.index.array
 const prior=bounds.get(geometry)
 if(prior?.version===pos.version)return prior.strips
 const strips=[]
 for(let first=0;first<indices.length;first+=3*72){
    const end=min(indices.length,first+3*72)
    const box=new Box3()
    for(let i=first;i<end;i++)box.expandByPoint(point.fromBufferAttribute(pos,indices[i]))
    strips.push({first,end,box})
 }
 bounds.set(geometry,{strips,version:pos.version})
 return strips
}
export function onServing(raycaster,meshes){
 let best=Infinity,selected=null
 for(const mesh of meshes){
    const g=mesh.geometry
    if(!g.boundingSphere)g.computeBoundingSphere()
    local.copy(raycaster.ray).applyMatrix4(tray.copy(mesh.matrixWorld).invert())
    if(!local.intersectsSphere(g.boundingSphere))continue
    const pos=g.attributes.position,index=g.index.array
    for(const {first,end,box} of strips(g)){
       if(!local.intersectsBox(box))continue
       for(let i=first;i<end;i+=3){
          a.fromBufferAttribute(pos,index[i])
          b.fromBufferAttribute(pos,index[i+1])
          c.fromBufferAttribute(pos,index[i+2])
          if(!local.intersectTriangle(a,b,c,true,point))continue
          const distance=point.applyMatrix4(mesh.matrixWorld).distanceTo(raycaster.ray.origin)
          if(distance>=best)continue
          const segment=mesh.userData.sections.find(s=>index[i]>=s.offset&&index[i]<s.offset+s.count)
          if(segment){
             best=distance
             selected={index:segment.id,distance}
          }
       }
    }
 }
 return selected
}
