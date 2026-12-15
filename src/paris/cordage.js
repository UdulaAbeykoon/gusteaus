import * as T from 'three'
import {lineHeight,bedAt} from './mooring.js'
const tau=Math.PI*2
// Three right-handed strands. Their radial profiles overlap around a
// smaller core. texCoord.y follows a single turn even as the tide rises.
export function cordage(parent,lines){
 const spool=new T.MeshStandardMaterial({roughness:.841,metalness:.019,vertexColors:true})
 spool.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec2 thread;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nthread=uv;')
   shader.fragmentShader='varying vec2 thread;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float a=thread.y*43.982297-thread.x*3.82;
      float detail=1.-smoothstep(.53,3.616,max(abs(dFdx(a)),abs(dFdy(a))));
      float tone=sin(a+.739*sin(thread.x*236.))*.107+sin(a*3.3+thread.y)*.069;
      diffuseColor.rgb*=.942+detail*tone;
   `)
 }
 const updates=[]
 for(const b of lines){
    const rings=Math.ceil(b.length*56),around=3*6,xyz=[],ns=[],uv=[],cs=[],faces=[]
    const tint=new T.Color(),g=new T.BufferGeometry()
    for(let i=0;i<=rings;i++){
       const u=i/rings,d=u*b.length
       const step=d/.279
       for(let j=0;j<=around;j++){
          const phase=j/around,angle=tau*(phase+step)
          const c=Math.cos(angle),s=Math.sin(angle)
          const h=Math.cos(phase*tau*3),a=Math.sin(phase*tau*3)
          const r=.029+.0033*h
          xyz.push(b.x+d*b.ux+b.uz*c*r,lineHeight(b,u)-.032+s*r,b.z+d*b.uz-b.ux*c*r)
          const n=c-s*.33*a,m=s+c*.33*a,ax=-.19*a
          ns.push(b.uz*n+ax*b.ux,m,-b.ux*n+ax*b.uz)
          uv.push(d,phase*3)
          tint.set(j>=12?0xad8a57:0xbe9e6c)
          tint.multiplyScalar(.839+.197*h+.064*Math.sin(i*2.4+j*6.86))
          cs.push(tint.r,tint.g,tint.b)
          if(i&&j){
             const e=i*(around+1)+j,q=e-around-1
             faces.push(e-1,q-1,e,e,q-1,q)
          }
       }
    }
    const pos=new T.Float32BufferAttribute(xyz,3)
    pos.setUsage(T.DynamicDrawUsage)
    g.setIndex(faces);g.setAttribute('position',pos)
    g.setAttribute('color',new T.Float32BufferAttribute(cs,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(ns,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    const mesh=new T.Mesh(g,spool)
    mesh.receiveShadow=mesh.castShadow=true
    parent.add(mesh)
    let prior=lineHeight(b,1)
    updates.push(()=>{
       const y=lineHeight(b,1),dy=y-prior
       if(Math.abs(dy)<.0001)return
       for(let i=1;i<=rings;i++){
          const d=dy*bedAt(b,i/rings)
          for(let j=0;j<=around;j++){
             const k=(i*(around+1)+j)*3+1
             pos.array[k]=xyz[k]+=d
          }
       }
       pos.needsUpdate=true;prior=y
    })
 }
 return p=>{
    if(Math.abs(p.z-lines[0].z)>76||Math.abs(p.x-lines[0].x)>107)return
    for(const update of updates)update()
 }
}
