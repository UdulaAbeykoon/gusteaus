import {Vector3,Matrix4} from 'three'
import {base} from '../src/paris/house/layout.js'
import {warmer} from '../src/paris/house/mise.js'

// Reproject the final assembled service using 64-bit world coordinates,
// independently of the query in plate space used by the limb solver.
export function probe(root){
 let scene=root
 while(scene.parent)scene=scene.parent
 const dish=scene.getObjectByName('Window course')
 dish.updateWorldMatrix(true,true)
 const centre=dish.getWorldPosition(new Vector3())
 const r=.189,inc=543,n=Math.ceil(2*r*inc)+1,bins=Array.from({length:n*n},()=>[])
 const left=centre.x-r,top=centre.z-r
 const u=x=>Math.floor((x-left)*inc),v=z=>Math.floor((z-top)*inc)
 const count=new Float64Array(n*n);count.fill(warmer.h+.0005)
 for(const mesh of dish.children){
   if(!mesh.geometry||mesh.isInstancedMesh||mesh.material.transparent)continue
   const p=mesh.geometry.attributes.position,ix=mesh.geometry.index?.array
   const m=new Matrix4().makeTranslation(0,-base,0).multiply(mesh.matrixWorld)
   const vertices=Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i).applyMatrix4(m))
   for(let i=0;i<(ix?ix.length:p.count);i+=3){
      const a=vertices[ix?ix[i]:i],b=vertices[ix?ix[i+1]:i+1],c=vertices[ix?ix[i+2]:i+2]
      const det=(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)
      if(Math.abs(det)<1e-14)continue
      const tri={a,b,c,inv:1/det,x0:Math.min(a.x,b.x,c.x),x1:Math.max(a.x,b.x,c.x),z0:Math.min(a.z,b.z,c.z),z1:Math.max(a.z,b.z,c.z)}
      const peak=Math.max(a.y,b.y,c.y)
      for(let x=Math.max(0,u(tri.x0));x<=Math.min(n-1,u(tri.x1));x++)for(let z=Math.max(0,v(tri.z0));z<=Math.min(n-1,v(tri.z1));z++){
         const k=x+z*n
         count[k]=Math.max(count[k],peak)
         bins[k].push(tri)
      }
   }
 }
 return (x,z,min)=>{
    const j=u(x),l=v(z)
    if(j<0||j>=n||l<0||l>=n)return warmer.h+.0005
    const index=j+l*n
    if(count[index]<min)return count[index]
    let y=warmer.h+.0005
    for(const {a,b,c,inv,x0,x1,z0,z1} of bins[index]){
       if(x<x0||x>x1||z<z0||z>z1)continue
       const m=((x-a.x)*(c.z-a.z)-(z-a.z)*(c.x-a.x))*inv
       if(m<0||m>1)continue
       const w=((b.x-a.x)*(z-a.z)-(b.z-a.z)*(x-a.x))*inv
       if(w>=0&&w+m<=1)y=Math.max(y,a.y+(b.y-a.y)*m+(c.y-a.y)*w)
    }
    return y
 }
}
