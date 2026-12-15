import * as T from 'three'
import {clamp,mix,ease} from '../../run.js'

export {mix,clamp,ease}
export const {PI,sin,cos,pow,sqrt,abs,min,max,exp,sign}=Math,TAU=2*PI
export const V=(...v)=>new T.Vector3(...v)
export const sq=x=>x*x
export const gaussian=(x,y=0)=>Math.exp(-x*x-y*y)
export const pigment=hex=>new T.Color(hex).toArray()
export const tint=(c,f)=>[c[0]*f,c[1]*f,c[2]*f]
export const wash=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
export function seed(n){
 return ()=>((n=Math.imul(1664525,n)+1013904223|0)>>>0)/4294967296
}

// Piecewise Hermite profiles. Monotone tangents prevent a sharp chin or
// eyelid crease overshooting at the transition to the softer cheek.
export function profile(rows){
 const last=rows.length-1
 const slopes=rows.map((row,i)=>{
   const l=rows[Math.max(0,i-1)],r=rows[Math.min(last,i+1)]
   return row.map((v,j)=>{
     const a=(v-l[j])/(row[0]-l[0]),b=(r[j]-v)/(r[0]-row[0])
     if(i===0)return b
     if(i===last)return a
     return a*b<=0?0:2*a*b/(a+b)
   })
 })
 return x=>{
   let i=0
   while(i<last-1&&x>rows[i+1][0])i++
   const a=rows[i],b=rows[i+1]
   const d=b[0]-a[0],u=clamp((x-a[0])/d),w=u*u*(3-2*u)
   const m=d*u*(1-u)
   const result=[]
   for(let j=1;j<a.length;j++)result.push(mix(a[j],b[j],w)+m*((1-u)*slopes[i][j]-u*slopes[i+1][j]))
   return result
 }
}
export function through(knots,t){
 const n=knots.length-1,r=clamp(t)*n,i=min(n-1,Math.floor(r)),u=r-i
 const a=knots[max(0,i-1)],b=knots[i],c=knots[i+1],d=knots[min(n,i+2)]
 return b.map((v,k)=>v+.5*u*(c[k]-a[k]+u*(2*a[k]-5*v+4*c[k]-d[k]+u*(3*(v-c[k])+d[k]-a[k]))))
}

// Area-weighted vertex normals for these densely packed indexed patches.
// Morph targets use the same topology, without a second set of GPU indices.
function patchNormals(p,idx){
 const n=new Float32Array(p.length)
 for(let i=0;i<idx.length;i+=3){
    const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2]
    const u=p[c]-p[b],v=p[c+1]-p[b+1],w=p[c+2]-p[b+2]
    const x=p[a]-p[b],y=p[a+1]-p[b+1],z=p[a+2]-p[b+2]
    const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x
    n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz
    n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz
    n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz
 }
 for(let i=0;i<n.length;i+=3){
    const x=n[i],y=n[i+1],z=n[i+2]
    const k=1/(sqrt(x*x+y*y+z*z)||1)
    n[i]=x*k;n[i+1]=y*k;n[i+2]=z*k
 }
 return new T.BufferAttribute(n,3)
}
// All portrait geometry is drawn in millimetres in the head's bind frame.
// Patches of the same material are welded into a single indexed draw.
export class Surface{
 p=[];c=[];uv=[];idx=[];seams=[]
 constructor(detail=1){ this.detail=detail }
 patch(columns,rows,point,reverse=false,wrap=false){
   const start=this.p.length/3
   const n=Math.max(3,Math.round(columns*this.detail)),h=Math.max(1,Math.round(rows*this.detail))
   for(let i=0;i<=h;i++){
     for(let j=0;j<=n;j++){
       const u=j/n,v=i/h
       const [x,y,z,col,s=u,t=v]=point(u,v,i,j)
       this.p.push(x,y,z)
       this.c.push(col[0],col[1],col[2])
       this.uv.push(s,t)
       if(i&&j){
          const a=start+(i-1)*(n+1)+j-1,b=a+1,d=a+n+1,c=d+1
          if(reverse)this.idx.push(a,d,b,b,d,c)
          else this.idx.push(a,b,d,b,c,d)
       }
     }
     if(wrap)this.seams.push(start+i*(n+1),start+i*(n+1)+n)
   }
 }
 egg(x,y,z,a,b,c,col,rot=null,n=20,m=13){
   const axis=rot?new T.Quaternion().setFromEuler(new T.Euler(...rot)):null
   this.patch(n,m,(s,t)=>{
     const u=TAU*s,v=PI*(t-.5),r=cos(v)
     const p=V(a*sin(u)*r,b*sin(v),c*cos(u)*r)
     if(axis)p.applyQuaternion(axis)
     return [x+p.x,y+p.y,z+p.z,typeof col==='function'?col(s,t,p):col]
   },false,true)
 }
 // Parallel transport keeps cross sections stable around hair curls.
 // A fifth knot component specifies a flatter second radius.
 stroke(knots,col,n=10,m=20,front=[0,0,1],offset=0){
   let A,B,P,w,h,axis=V(...front)
   this.patch(n,m,(s,t,i,j)=>{
     if(j===0){
       P=through(knots,t)
       const line=V(...through(knots,t+.001)).sub(V(...through(knots,t-.001))).normalize()
       A=V().crossVectors(axis,line)
       if(A.lengthSq()<1e-7)A=V().crossVectors(V(0,1,0),line)
       if(A.lengthSq()<1e-7)A=V().crossVectors(V(1,0,0),line)
       A.normalize()
       B=V().crossVectors(line,A);axis=B
       w=max(.001,P[3]);h=max(.001,P[4]??w)
     }
     const u=TAU*s,a=cos(u)*w,b=sin(u)*h
     const point=V(...P).addScaledVector(A,a).addScaledVector(B,b)
     return [point.x,point.y,point.z,typeof col==='function'?col(s,t,point):col,s+offset,t]
   },false,true)
 }
 geometry(morph=false){
    const geo=new T.BufferGeometry()
    const position=new T.Float32BufferAttribute(this.p,3)
    geo.setAttribute('position',position)
    if(!morph){
       geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
       geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
       geo.setIndex(this.idx)
    }
    const normal=patchNormals(position.array,this.idx),a=V(),b=V()
    geo.setAttribute('normal',normal)
    for(let i=0;i<this.seams.length;i+=2){
      const u=this.seams[i],v=this.seams[i+1]
      a.fromBufferAttribute(normal,u).add(b.fromBufferAttribute(normal,v)).normalize()
      normal.setXYZ(u,a.x,a.y,a.z);normal.setXYZ(v,a.x,a.y,a.z)
    }
    if(this.transitions){
       for(let i=0;i<this.transitions.length;i+=5){
          const k=this.transitions[i]
          b.fromArray(this.transitions,i+2)
          a.fromBufferAttribute(normal,k).lerp(b,this.transitions[i+1]).normalize()
          normal.setXYZ(k,a.x,a.y,a.z)
       }
    }
    return geo
 }
}
export function surfaceGeometry(name,surface,targets=[]){
 const geometry=surface.geometry()
 if(targets.length){
   for(const key of ['position','normal'])geometry.morphAttributes[key]=[]
   for(const shape of targets){
     const other=shape.geometry(true)
     for(const k of ['position','normal']){
       const attr=other.getAttribute(k)
       if(attr.count!==geometry.attributes[k].count)throw Error('Mismatched topology for '+name)
       geometry.morphAttributes[k].push(attr)
     }
   }
 }
 return geometry
}
export function piece(parent,name,surface,material,targets=[]){
 const geometry=surface.isBufferGeometry?surface:surfaceGeometry(name,surface,targets)
 const mesh=new T.Mesh(geometry,material)
 mesh.name=name;mesh.castShadow=mesh.receiveShadow=true
 parent.add(mesh)
 return mesh
}
