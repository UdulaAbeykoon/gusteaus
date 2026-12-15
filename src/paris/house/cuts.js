import * as T from 'three'
import {coulis} from './plating.js'
import {grid} from './grid.js'
const tau=Math.PI*2

// Geometry in the serving's local axes, also used by the contact tests.
export function china(){
 const profile=[[0,.047],[.704,.047],[.753,.004],[.786,.003],[.8,.034],[1.04,.043],[1.23,.067],[1.414,.113],[1.513,.138],[1.535,.149],[1.54,.161],[1.534,.175],[1.522,.182],[1.453,.167],[1.231,.113],[1.101,.096],[1.06,.094],[0,.094]]
 return new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),80)
}
export function purée(slices){
 const bed=coulis(slices)
 const layer=grid(192,86,(u,v)=>{
    const a=u*tau
    const r=v*(1.061+.018*Math.cos(5*a+.67)+.017*Math.cos(8*a)+.012*Math.sin(13*a+.145)+.009*Math.sin(27*a))
    const x=r*Math.cos(a),z=r*Math.sin(a)
    return [x,bed(x,z)-.026*Math.max(0,(v-.973)/.027)**2,z]
 })
 return layer
}
export function roundSlice(piece){
 const verts=[],uv=[],tri=[],side=[],polys=[]
 const {id,t,thick,X,Z,rim,y}=piece
 const u=id%2*.5+.25,v=id>1?.25:.75
 const steps=64,bands=17
 const point=(a,r)=>{
    const x=X+Math.cos(a)*r,z=Z+Math.sin(a)*r
    return [x,y(x,z),z]
 }
 for(let j=0;j<=steps;j++){
   const a=j*tau/steps,r= rim(a)
   const off=side.length/3
   for(const [w,h] of [[.976,.043],[.991,.086],[.999,.181],[1,.383],[1,.723],[.994,.912],[.979,.982]]){
     const [x,top,z]=point(a,r*w)
     side.push(x,top-thick*h,z)
   }
   if(j)for(let k=0;k<6;k++){
     const n=off+k
     polys.push(n-7,n,n+1,n-7,n+1,n-6)
   }
   for(let i=0;i<=bands;i++){
     const f=i/bands
     const [x,top,z]=point(a,r*.976*f)
     verts.push(x,top-thick*.043*f**10,z)
     uv.push(u+.236*Math.cos(a+t)*f,v+.236*Math.sin(a+t)*f)
     if(!i||!j)continue
     const n=j*(bands+1)+i
     tri.push(n-bands-2,n-1,n,n-bands-2,n,n-bands-1)
   }
 }
 // Close the underside. From a low orbit the bottom of the next
 // lifted slice is visible between the rim and the pepper coulis.
 const start=side.length/3,rings=6
 for(let j=0;j<=steps;j++)for(let i=0;i<=rings;i++){
    const a=tau*j/steps,f=i/rings
    const [x,h,z]=point(a,rim(a)*.979*f)
    side.push(x,h-thick*(1-.018*f**6),z)
    if(!i||!j)continue
    const n=start+j*(rings+1)+i
    polys.push(n-rings-2,n,n-1,n-rings-2,n-rings-1,n)
 }
 const geometry=(pos,index)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    const colors=new Float32Array(pos.length)
    const underside=pos===side
    for(let i=0;i<pos.length;i+=3){
       const under=underside&&i>=start*3
       const k=piece.shade(pos[i],pos[i+1]+(underside?.022:0),pos[i+2])*(under?.48:1)
       colors[i]=.112+.888*k;colors[i+1]=k;colors[i+2]=.034+.966*k
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    g.setIndex(index);g.computeVertexNormals();return g
 }
 const surf=geometry(verts,tri)
 surf.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const shell=geometry(side,polys)
 return {surf,shell}
}

