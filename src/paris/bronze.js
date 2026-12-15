import {walkBelow} from './canal.js'
import {offsetAt} from './mooring.js'
import profile from '../../art/Pegase.json' with {type:'json'}
const {N,R,table}=profile,centre=(N-1)*.5,t=centre/R
function decode(encoded){
 const binary=atob(encoded),grid=new Uint16Array(N*N)
 for(let i=0;i<grid.length;i++)grid[i]=binary.charCodeAt(i*2)+binary.charCodeAt(i*2+1)*256
 return grid
}
const upper=decode(table),lower=decode(profile.under)
export {positionHorse,bronzeAt} from './seine.js'
// Bilinear interpolation on continuous patches. At a silhouette, choose the
// nearest surface. Averaging over empty space would create an invisible ramp.
export function underside(b,x,z){
 if(b.canal)return walkBelow(b,z)
 if(b.berth&&!b.gangway)return b.y0+offsetAt(b.berth,x,z)
 return b.bronze?b.top+reliefAt(b,x,z,lower):b.y0
}
export function reliefAt(b,x,z,grid=upper){
 const u=x-b.x,v=z-b.z,{cos,sin}=b.bronze
 const U=centre+t*(u*cos-v*sin),V=centre+t*(v*cos+u*sin)
 const X=Math.floor(U),Z=Math.floor(V)
 if(X<0||Z<0||X>=N-1||Z>=N-1)return 0
 const base=Z*N+X
 if(cast)return cast(base,U,V,grid===lower)
 const A=grid[base],B=grid[base+1],C=grid[base+N],D=grid[base+N+1]
 const i=U-X,j=V-Z
 if(Math.max(A,B,C,D)-Math.min(A,B,C,D)>167)return grid[base+(i>.5?1:0)+(j>.5?N:0)]*.001
 return ((A+(B-A)*i)*(1-j)+(C+(D-C)*i)*j)*.001
}
export function contactEdge(axis,b,p,previous,level){
 let lo=previous,hi=p[axis]
 for(let i=0;i<9;i++){
   const t=(lo+hi)*.5
   const y=reliefAt(b,axis==='x'?t:p.x,axis==='z'?t:p.z)
   if(y>level)hi=t;else lo=t
 }
 return lo
}

// A one-time planar index of the decoded glTF and the feather meshes.
// The offline height field supports physics-only tools with no graphics.
// During play, use the exact triangles even on discontinuous ridge edges.
let cast=null
export function registerCast(horse,feathers){
 const bins=Array(N*N)
 const triangles=[]
 const feed=(g,shift,scale)=>{
    const p=g.getAttribute('position'),points=new Float64Array(p.count*3)
    for(let i=0;i<p.count;i++){
       points[i*3]=centre+t*((scale?.x||1)*p.getX(i)+(shift?.x||0))
       points[i*3+1]=(scale?.y||1)*p.getY(i)+(shift?.y||0)
       points[i*3+2]=centre+t*((scale?.z||1)*p.getZ(i)+(shift?.z||0))
    }
    const ids=g.index.array
    for(let i=0;i<ids.length;i+=3){
       const on=ids[i]*3,a=ids[i+1]*3,b=ids[i+2]*3
       const x=points[on],z=points[on+2],h=points[on+1]
       const u=points[a]-x,v=points[a+2]-z,U=points[b]-x,V=points[b+2]-z
       const det=u*V-v*U
       if(Math.abs(det)<1e-12)continue
       const id=triangles.length
       triangles.push(x,z,h,V/det,-U/det,-v/det,u/det,points[a+1]-h,points[b+1]-h)
       const x0=Math.floor(x+Math.min(0,u,U)),x1=Math.floor(x+Math.max(0,u,U))
       const z0=Math.floor(z+Math.min(0,v,V)),z1=Math.floor(z+Math.max(0,v,V))
       for(let y=z0;y<=z1;y++)for(let c=x0;c<=x1;c++)(bins[y*N+c]??=[]).push(id)
    }
 }
 feed(horse.geometry,horse.position,horse.scale)
 feed(feathers)
 const faces=new Float64Array(triangles)
 cast=(base,X,Z,bottom)=>{
    let best=bottom?100:-100
    const addresses=bins[base]
    if(!addresses)return 0
    for(let i=0;i<addresses.length;i++){
       const k=addresses[i],x=X-faces[k],z=Z-faces[k+1]
       const u=faces[k+3]*x+faces[k+4]*z
       if(u<0||u>1)continue
       const v=faces[k+5]*x+faces[k+6]*z
       if(v<0||v+u>1)continue
       const y=faces[k+2]+faces[k+7]*u+faces[k+8]*v
       best=bottom?Math.min(best,y):Math.max(best,y)
    }
    return best===100?0:Math.max(0,best)
 }
}
