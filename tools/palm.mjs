// Sculpt the five utensil grips in wrist coordinates. Units here are mm.
// +Y follows the metacarpals, +Z points into the grip, +X along the handle.
// A smooth union is only used at the webbing and around the phalangeal joints.
// This preserves the negative space between the fingertips.
import {BufferAttribute,BufferGeometry,MeshBasicMaterial,Vector3} from 'three'
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
import {Document,NodeIO,Logger} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {meshopt} from '@gltf-transform/functions'
import {writeFileSync} from 'node:fs'

await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
export function casting(N=168,half=97,offset=[0,43,24],triangles=13250){
const doc=new Document(),scene=doc.createScene('Les mains'),buf=doc.createBuffer()
doc.setLogger(new Logger(Logger.Verbosity.WARN))
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
const cell=2*half/N
const volume=new MarchingCubes(N,new MeshBasicMaterial(),false,false,226000)
volume.isolation=0
const {field}=volume
const sat=a=>Math.min(1,Math.max(0,a)),sq=a=>a*a
const vec=p=>new Vector3(...p)
const grad=(a,b,c)=>{const t=sat((c-a)/(b-a));return t*t*(3-2*t)}
function sculpt(A,B=A,k=4,rx=1,ry=1,rz=1){
 const rmax=Math.max(A[3],B[3])+k+cell*3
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
// Approximate local occlusion by walking away from a surface in its tangent
// hemisphere. This remains stable through the small contact shadows in motion.
function occlusion(x,y,z){
 let sum=0
 for(let j=0;j<26;j++){
    const v=1-(j+.5)/13,a=2.399963*j,r=Math.sqrt(1-v*v)
    const R=j%2===0?5.5:10.9
    const i=Math.round((x+Math.cos(a)*r*R-offset[0]+half)/cell)
    const h=Math.round((y+v*R-offset[1]+half)/cell)
    const k=Math.round((z+Math.sin(a)*r*R-offset[2]+half)/cell)
    sum+=sat(.5+(field[(k*N+h)*N+i]??-90)*.35)
 }
 return sat((sum-10)/13)
}
function cast(name,joints,nails,s=1){
 volume.update()
 const verts=volume.geometry.getAttribute('position')
 const target=new BufferGeometry()
 target.setAttribute('position',new BufferAttribute(verts.array.slice(0,volume.count*3),3))
 target.scale(half,half,half).translate(...offset)
 const welded=mergeVertices(target,.002),p=welded.getAttribute('position')
 const [idx,error]=MeshoptSimplifier.simplify(welded.index.array,p.array,3,3*triangles,.00273,['Prune'])
 welded.setIndex(new BufferAttribute(idx,1))
 const g=mergeVertices(welded,.002)
 g.computeVertexNormals()
 const pos=g.getAttribute('position'),normal=g.getAttribute('normal'),v=new Vector3(),n=new Vector3()
 const colours=new Float32Array(pos.count*3)
 const beds=nails.map(([a,b,dorsal])=>{
   const u=vec(b).sub(vec(a)).normalize()
   const w=vec(dorsal);w.addScaledVector(u,-u.dot(w)).normalize()
   const c=vec(b).addScaledVector(u,-2.2*s)
   return {u,w,c,r:b[3],x:u.clone().cross(w)}
 })
 for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i);n.fromBufferAttribute(normal,i)
   let nail=0,cream=0,knuckle=0
   for(const {u,w,c,r,x} of beds){
     const q=v.clone().sub(c),d=q.dot(u)/r
     if(Math.abs(d)>1.37||n.dot(w)<.265||q.dot(w)<.53*r)continue
     const h=grad(1.296,.791,sq(q.dot(x)/r/.658)+sq(d/.793))
     nail=Math.max(nail,h);cream=Math.max(cream,h*grad(.127,.705,d))
   }
   for(const j of joints){
     const d=sq(v.x-j[0])+sq(v.y-j[1])+sq(v.z-j[2])
     knuckle=Math.max(knuckle,grad(2.41,.95,d/sq(j[3])))
   }
   const ao=occlusion(v.x,v.y,v.z)
   const red=1-.331*ao-.026*knuckle-.059*nail+.088*cream
   const green=1-.583*ao-.177*knuckle-.139*nail+.43*cream
   const blue=1-.631*ao-.14*knuckle+.025*nail+.425*cream
   colours.set([Math.min(1,red),Math.min(1,.794*green),Math.min(1,.715*blue)],i*3)
 }
 g.scale(.001,.001,.001)
 const attribute=(array,type)=>doc.createAccessor().setBuffer(buf).setType(type).setArray(array)
 const prim=doc.createPrimitive()
   .setAttribute('POSITION',attribute(pos.array,'VEC3'))
   .setAttribute('NORMAL',attribute(normal.array,'VEC3'))
   .setAttribute('COLOR_0',attribute(colours,'VEC3'))
   .setIndices(attribute(g.index.array,'SCALAR'))
 const mesh=doc.createMesh(name).addPrimitive(prim)
 // Preserve the coordinate system of the fingertip and the bend of each
 // joint. The runtime material draws cuticles in the moving hand's frame.
 const details=[]
 for(const [i,{u,w,c,r}] of beds.entries()){
    const finger=i===4?joints.slice(-2):joints.slice(i*3,i*3+3)
    const [b,a,m]=finger.reverse()
    const from=vec(b).sub(vec(a)).normalize()
    const middle=from.clone().add(u).normalize()
    const upper=m?vec(a).sub(vec(m)).normalize().add(from).normalize():from
    details.push([c.x,c.y,c.z,r,...u.toArray(),0,...w.toArray(),0,...b,...middle.toArray(),0,...a,...upper.toArray(),0])
 }
 const palm=details.flat().map(x=>Math.round(x*10000)*.0001)
 scene.addChild(doc.createNode(name).setMesh(mesh).setExtras({palm}))
 console.log(name,g.index.count/3,'triangles',pos.count,'points',+error.toFixed(5))
}
async function publish(file){
await doc.transform(meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:14,quantizeNormal:10}))
const data=await io.writeBinary(doc)
writeFileSync(file,data)
console.log(data.length,'bytes')

}
return {cast,publish,field,N,half,offset,cell,sculpt,sat,sq,grad}
}
