import * as T from 'three'
import {deflection,marquise as a} from './marquise.js'

// One lattice drives the cloth, stitching and the powder. Displace the
// actual vertices so shadow passes, collision probes and reflections all
// sample the bent canvas. The buffers remain static between landings.
export function tension(scene){
 const n=198,m=205,stride=n+1
 const w=2*a.r/n,d=(a.z0-a.z1)/m
 const shift=new Float32Array((n+1)*(m+1)),gx=shift.slice(),gz=shift.slice()
 const items=[]
 scene.traverse(o=>{
    if(!o.userData.marquise)return
    const {position:p,normal:k}=o.geometry.attributes
    const N=p.count,index=new Uint32Array(N),uv=new Float32Array(N*2)
    p.setUsage(T.DynamicDrawUsage);k.setUsage(T.DynamicDrawUsage)
    for(let i=0;i<N;i++){
       const u=Math.max(0,Math.min(n,(p.getX(i)+a.r)/w)),v=Math.max(0,Math.min(m,(p.getZ(i)-a.z1)/d))
       const x=Math.min(n-1,Math.floor(u)),z=Math.min(m-1,Math.floor(v))
       index[i]=x+stride*z
       uv[2*i]=u-x;uv[2*i+1]=v-z
    }
    items.push({p,k,N,index,uv,base:p.array.slice(),up:k.array.slice()})
    o.geometry.computeBoundingSphere();o.geometry.boundingSphere.radius+=.07
 })
 const lerp=(v,i,x,z)=>(v[i]*(1-x)+v[i+1]*x)*(1-z)+(v[i+stride]*(1-x)+v[i+stride+1]*x)*z
 let moving=false
 return hit=>{
    if(!moving&&!hit)return
    moving=!!hit
    if(hit){
       for(let j=0,q=0;j<=m;j++)for(let i=0;i<=n;i++,q++)shift[q]=deflection(hit,i*w-a.r,a.z1+j*d)
       for(let j=1;j<m;j++)for(let i=1,t=stride*j+1;i<n;i++,t++){
          gx[t]=(shift[t+1]-shift[t-1])/(2*w)
          gz[t]=(shift[t+stride]-shift[t-stride])/(2*d)
       }
    }
    for(const {p,k,N,index,uv,base,up} of items){
       const xyz=p.array,v=k.array
       if(!hit){xyz.set(base);v.set(up)}
       else for(let i=0,j=0;i<N;i++,j+=3){
          const u=uv[2*i],z=uv[2*i+1],cell=index[i]
          xyz[j+1]=base[j+1]+lerp(shift,cell,u,z)
          v[j]=up[j]-up[j+1]*lerp(gx,cell,u,z)
          v[j+2]=up[j+2]-up[j+1]*lerp(gz,cell,u,z)
       }
       p.needsUpdate=true;k.needsUpdate=true
    }
 }
}

