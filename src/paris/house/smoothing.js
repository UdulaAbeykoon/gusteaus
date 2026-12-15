import {BufferAttribute,DynamicDrawUsage} from 'three'

// Recompute the area-weighted normals of moving cloth, dough and liquids.
// These are indexed triangles over packed floats. Accumulate straight into
// the upload buffer in face order so the specular response stays identical
// to BufferGeometry.computeVertexNormals, including at a folded seam.
export function refreshNormals(g){
 const attr=g.attributes.position,index=g.index
 let normal=g.attributes.normal
 if(!index||index.isInterleavedBufferAttribute||index.normalized||!packed(attr)||normal&&!packed(normal)){
    g.computeVertexNormals()
    return
 }
 const xyz=attr.array,tri=index.array
 if(!normal||normal.count!==attr.count){
    normal=new BufferAttribute(new Float32Array(xyz.length),3).setUsage(DynamicDrawUsage)
    g.setAttribute('normal',normal)
 }
 const accum=normal.array
 accum.fill(0)
 for(let i=0;i<tri.length;i+=3){
    const a=tri[i]*3,b=tri[i+1]*3,c=tri[i+2]*3
    const bx=xyz[b],by=xyz[b+1],bz=xyz[b+2]
    const ux=xyz[c]-bx,uy=xyz[c+1]-by,uz=xyz[c+2]-bz
    const vx=xyz[a]-bx,vy=xyz[a+1]-by,vz=xyz[a+2]-bz
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    accum[a]+=x;accum[a+1]+=y;accum[a+2]+=z
    accum[b]+=x;accum[b+1]+=y;accum[b+2]+=z
    accum[c]+=x;accum[c+1]+=y;accum[c+2]+=z
 }
 for(let i=0;i<accum.length;i+=3){
    const x=accum[i],y=accum[i+1],z=accum[i+2]
    const f=1/(Math.sqrt(x*x+y*y+z*z)||1)
    accum[i]=x*f;accum[i+1]=y*f;accum[i+2]=z*f
 }
 normal.needsUpdate=true
}

function packed(a){
 return a&&!a.isInterleavedBufferAttribute&&a.itemSize===3&&!a.normalized&&a.array instanceof Float32Array
}
