import {Vector3} from 'three'

// A small spatial index over the moving support, in world metres.
// Use the asymmetric shoulder cap and the changing contact patch of the
// palm, including the webs between the knuckles, as independent surfaces.
const {floor,abs,min,max}=Math
export function landingPad(mesh,palm=false){
 const index=mesh.geometry.index.array
 const p=mesh.geometry.attributes.position
 const used=[],points=new Map()
 for(let i=0;i<index.length;i+=3){
    const id=index[i]
    if(!palm&&(p.getX(id)<.044||p.getY(id)<1.182||p.getX(id)>.402))continue
    for(let j=i;j<i+3;j++){
       const k=index[j]
       if(!points.has(k))points.set(k,new Vector3())
       used.push(points.get(k))
    }
 }
 const vertices=Array.from(points)
 const n=palm?40:24,scale=n/.187
 const boxes=Array.from({length:n*n},()=>[])
 const ceiling=new Float64Array(n*n)
 let cx=0,cz=0,Y=0,outside=0
 const slot=d=>floor(d*scale+n*.5)
 function project(origin){
    cx=origin.x;cz=origin.z;Y=origin.y
    outside=Y-(palm?.016:.081)
    ceiling.fill(outside)
    for(const box of boxes)box.length=0
    mesh.updateWorldMatrix(true,false)
    for(const [id,v] of vertices)mesh.getVertexPosition(id,v).applyMatrix4(mesh.matrixWorld)
    for(let i=0;i<used.length;i+=3){
       const a=used[i],b=used[i+1],c=used[i+2]
       const high=max(a.y,b.y,c.y),low=min(a.y,b.y,c.y)
       if(high<Y-(palm?.068:.124)||low>Y+.049)continue
       const x0=max(0,slot(min(a.x,b.x,c.x)-cx))
       const x1=min(n-1,slot(max(a.x,b.x,c.x)-cx))
       const z0=max(0,slot(min(a.z,b.z,c.z)-cz))
       const z1=min(n-1,slot(max(a.z,b.z,c.z)-cz))
       // Include the same barycentric edge tolerance as the exact test.
       const bound=high+(high-low)*.00002+1e-10
       for(let j=z0;j<=z1;j++)for(let k=x0;k<=x1;k++){
          const cell=j*n+k
          boxes[cell].push(i)
          ceiling[cell]=max(ceiling[cell],bound)
       }
    }
    origin.y=top(cx,cz)
    return top
 }
 function top(x,z){
    const i=slot(x-cx),j=slot(z-cz)
    // A sleeve can fall away more than 54 mm near the outer heel.
    // Use the safety level only outside the patch. It must never prop
    // up an actual point of cloth merely because it lies below that level.
    if(i<0||i>=n||j<0||j>=n)return outside
    let y=palm?outside:-Infinity
    for(const k of boxes[i+j*n]){
       const a=used[k],b=used[k+1],c=used[k+2]
       const u=b.x-a.x,v=b.z-a.z,s=c.x-a.x,t=c.z-a.z
       const det=u*t-v*s
       if(abs(det)<1e-11)continue
       const dx=x-a.x,dz=z-a.z
       const r=(dx*t-dz*s)/det,q=(dz*u-dx*v)/det
       if(r<-.00001||q<-.00001||r+q>1.00001)continue
       const h=a.y+(b.y-a.y)*r+(c.y-a.y)*q
       if(h<Y+.046)y=max(y,h)
    }
    return y===-Infinity?outside:y
 }
 // A sole has thousands of vertices. Once one touches the palm, vertices
 // above this conservative bound cannot change the supporting height.
 top.ceiling=(x,z)=>{
    const i=slot(x-cx),j=slot(z-cz)
    return i<0||i>=n||j<0||j>=n?outside:ceiling[i+j*n]
 }
 return project
}

