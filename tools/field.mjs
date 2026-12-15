// Reusable smooth-union field for small original sculptural details.
// Pass metric stations, radius and the local profile of each section.
import {BufferAttribute,BufferGeometry,MeshBasicMaterial,Vector3} from 'three'
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
import {Document,NodeIO,Logger} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {meshopt} from '@gltf-transform/functions'
import {writeFileSync} from 'node:fs'

await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])

export function fieldSculpture(title,N=186,half=2.73,offset=[0,2.259,0]){
const doc=new Document(),scene=doc.createScene(title),buf=doc.createBuffer()
doc.setLogger(new Logger(Logger.Verbosity.WARN))
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
const cell=2*half/N
const volume=new MarchingCubes(N,new MeshBasicMaterial(),false,false,476000)
volume.isolation=0
const {field}=volume
const sat=a=>Math.min(1,Math.max(0,a)),sq=a=>a*a
const clear=()=>field.fill(-12)
clear()
function sculpt(A,B=A,k=.037,rx=1,ry=1,rz=1){
 const rmax=Math.max(A[3],B[3])+k+cell*3.34
 const R=[rx,ry,rz]
 const start=offset.map((x,i)=>Math.max(0,Math.floor((Math.min(A[i],B[i])-rmax*R[i]+half-x)/cell)))
 const end=offset.map((x,i)=>Math.min(N-1,Math.ceil((Math.max(A[i],B[i])+rmax*R[i]+half-x)/cell)))
 const u=(B[0]-A[0])/rx,v=(B[1]-A[1])/ry,w=(B[2]-A[2])/rz,d=B[3]-A[3]
 const inv=1/Math.max(1e-8,u*u+v*v+w*w),min=Math.min(rx,ry,rz)
 for(let l=start[2];l<=end[2];l++){
    const z=(l*cell-half+offset[2]-A[2])/rz
    for(let j=start[1];j<=end[1];j++){
       const y=(j*cell-half+offset[1]-A[1])/ry
       let f=(l*N+j)*N+start[0]
       for(let i=start[0];i<=end[0];i++,f++){
          const x=(i*cell-half+offset[0]-A[0])/rx
          const t=sat((x*u+y*v+z*w)*inv)
          const a=field[f],b=min*(A[3]+t*d-Math.sqrt(sq(x-t*u)+sq(y-t*v)+sq(z-t*w)))
          const h=sat(.5+.5*(b-a)/k)
          field[f]=a+h*(b-a)+k*h*(1-h)
       }
    }
 }
}

const sphere=(p,r,k=.052)=>sculpt([...p,r],undefined,k)
const mass=([x,y,z],rx,ry,rz,k=.057)=>{
 const r=Math.min(rx,ry,rz)
 sculpt([x,y,z,r],undefined,k,rx/r,ry/r,rz/r)
}
const path=(points,k=.036,u=1,v=1,w=1)=>{
 for(let i=1;i<points.length;i++)sculpt(points[i-1],points[i],k,u,v,w)
}
const ray=Array.from({length:45},(_,i)=>{
 const y=1-(i+.5)/22.5,t=i*2.399963229,s=Math.sqrt(1-y*y)
 return new Vector3(Math.cos(t)*s,y,Math.sin(t)*s)
})
const dir=new Vector3()
function occlusion(v,n){
 let sum=0,weights=0
 for(const [j,r] of ray.entries()){
    const side=r.dot(n)
    if(side<-.32)continue
    dir.copy(r).addScaledVector(n,.394).normalize()
    const weight=.289+.711*dir.dot(n)
    for(let i=0;i<3;i++){
       const distance=cell*(2.56+i*3.437)
       const x=Math.round((v.x+dir.x*distance-offset[0]+half)/cell)
       const y=Math.round((v.y+dir.y*distance-offset[1]+half)/cell)
       const z=Math.round((v.z+dir.z*distance-offset[2]+half)/cell)
       const k=weight/(1+i*.59)
       sum+=k*sat(.5+.68*(field[(z*N+y)*N+x]??-60)/cell)
       weights+=k
    }
 }
 return sat(sum/weights*1.914)
}
function extract(name,limit=30000,tint=null){
 volume.normal_cache?.fill(0)
 volume.update()
 if(volume.count/3>476000)throw Error('Increase volume buffer')
 const verts=volume.geometry.getAttribute('position')
 const target=new BufferGeometry()
 target.setAttribute('position',new BufferAttribute(verts.array.slice(0,volume.count*3),3))
 target.scale(half,half,half).translate(...offset)
 const welded=mergeVertices(target,.00019),p=welded.getAttribute('position')
 const [idx,error]=MeshoptSimplifier.simplify(welded.index.array,p.array,3,3*limit,.00341,['Prune'])
 welded.setIndex(new BufferAttribute(idx,1))
 const g=mergeVertices(welded,.00019)
 g.computeVertexNormals()
 const pos=g.getAttribute('position'),normal=g.getAttribute('normal'),v=new Vector3(),n=new Vector3()
 const colours=new Float32Array(pos.count*3)
 for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);n.fromBufferAttribute(normal,i)
    const ao=occlusion(v,n)
    colours.set(tint?tint(v,n,ao):[1-.772*ao,1-.868*ao,1-.941*ao],3*i)
 }
 const attribute=(array,type)=>doc.createAccessor().setBuffer(buf).setType(type).setArray(array)
 const prim=doc.createPrimitive()
   .setAttribute('POSITION',attribute(pos.array,'VEC3'))
   .setAttribute('NORMAL',attribute(normal.array,'VEC3'))
   .setAttribute('COLOR_0',attribute(colours,'VEC3'))
   .setIndices(attribute(g.index.array,'SCALAR'))
 const mesh=doc.createMesh(name).addPrimitive(prim)
 scene.addChild(doc.createNode(name).setMesh(mesh))
 console.log(name,g.index.count/3,'triangles',pos.count,'points',+error.toFixed(5))
 return g
}

async function save(path){
 await doc.transform(meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:14,quantizeNormal:11}))
 const data=await io.writeBinary(doc)
 writeFileSync(path,data)
 console.log(path,data.length,'bytes')
}
return {mass,path,sphere,extract,save,clear,cell}
}
