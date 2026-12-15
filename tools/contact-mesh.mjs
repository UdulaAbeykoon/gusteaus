import * as T from 'three'
import {MeshBVH} from 'three-mesh-bvh'
import {base} from '../src/paris/house/layout.js'
const local=new T.Matrix4().makeTranslation(0,-base,0)
const identity=new T.Matrix4()
const fmt=value=>+(1000*value).toFixed(3)
const two=v=>v.toArray().map(f=>+f.toFixed(5))
// Avoid CPU skins with a bind transform in this test. The walking pose
// is built from the live limbs, individually skinned fingers and tail.
function wrap(parts){
   let count=0,triangles=0
   for(const part of parts){
      const geo=part.geometry
      part.begin=count;part.first=triangles
      count+=geo.attributes.position.count
      triangles+=(geo.index?.count||geo.attributes.position.count)/3
   }
   const v=new T.Vector3()
   const positions=new Float32Array(3*count),indices=new Uint32Array(3*triangles)
   const g=new T.BufferGeometry(),e=new T.Matrix4()
   g.setAttribute('position',new T.BufferAttribute(positions,3))
   g.setIndex(new T.BufferAttribute(indices,1))
   let i=0
   for(const {geometry:g,begin} of parts){
      if(g.index)for(const ix of g.index.array)indices[i++]=begin+ix
      else for(let n=0;n<g.attributes.position.count;n++)indices[i++]=begin+n
   }
   function update(){
      for(const {geometry:g,begin,matrix,actor} of parts){
         const a=g.attributes.position
         const m=actor?e.multiplyMatrices(local,actor.matrixWorld).elements:matrix.elements
         for(let j=0,k=3*begin;j<a.count;j++){
            let x=a.getX(j),y=a.getY(j),z=a.getZ(j)
            if(actor?.userData.deform){actor.userData.deform(v.set(x,y,z));x=v.x;y=v.y;z=v.z}
            positions[k++]=m[0]*x+m[4]*y+m[8]*z+m[12]
            positions[k++]=m[1]*x+m[5]*y+m[9]*z+m[13]
            positions[k++]=m[2]*x+m[6]*y+m[10]*z+m[14]
         }
      }
      g.computeBoundingBox()
      if(g.boundsTree)g.boundsTree.refit()
   }
   update()
   const tree=g.boundsTree=new MeshBVH(g,{indirect:true,maxLeafSize:7})
   return {g,tree,box:g.boundingBox,update,triangles,partAt:face=>parts.findLast(p=>face>=p.first)}
}
function closest(A,B,mm=44){
   const q=new T.Vector3()
   for(const key of ['x','y','z'])q[key]=Math.max(0,B.box.min[key]-A.box.max[key],A.box.min[key]-B.box.max[key])
   if(q.length()>mm*.001)return
   const a={},b={}
   if(!A.tree.closestPointToGeometry(B.g,identity,a,b,.000002,mm*.001))return
   // closestPointToGeometry reports the BVH leaf address. Recover
   // the original concatenated triangle index before naming a mesh.
   const face=B.tree.resolveTriangleIndex(b.faceIndex)
   const triangle=new T.Triangle().setFromAttributeAndIndices(B.g.attributes.position,...B.g.index.array.subarray(3*face,3*face+3))
   if(a.distance===0&&b.point.lengthSq()===0){
      // A coplanar intersection is reported with a null segment by
      // ExtendedTriangle. Recover a shared point on the original faces.
      const i=A.tree.resolveTriangleIndex(a.faceIndex)
      const left=new T.Triangle().setFromAttributeAndIndices(A.g.attributes.position,...A.g.index.array.subarray(3*i,3*i+3))
      const candidate=new T.Vector3()
      let error=Infinity
      for(const [l,r] of [[left,triangle],[triangle,left]]){
         for(const p of [l.a,l.b,l.c]){
            candidate.copy(p)
            for(let j=0;j<25;j++){
               r.closestPointToPoint(candidate,q)
               l.closestPointToPoint(q,candidate)
               const d=candidate.distanceToSquared(q)
               if(d<error){error=d;b.point.copy(q)}
               if(d<1e-17)break
            }
         }
      }
      if(error>1e-9)throw Error('Unresolved coplanar contact '+A.name+' '+B.name)
      a.point.copy(b.point)
   }
   if(triangle.closestPointToPoint(b.point,q).distanceToSquared(b.point)>1e-9)throw Error('Invalid hit mapping '+A.name+' '+B.name+' @ '+b.point.toArray())
   return {mm:fmt(a.distance),hit:two(a.point),other:two(b.point),face}
}

export {wrap,closest}
