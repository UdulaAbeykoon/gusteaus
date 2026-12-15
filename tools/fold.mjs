// Fit pinna angles to the airborne gesture with a projected depth test.
// Positions in the output are in the 514 × 902 reference coordinate system.
import {makeRat} from './avatar-lab.mjs'
import {Vector3,Euler,Matrix4,Object3D} from 'three'
import fs from 'node:fs'
const id=process.argv[2]||'laiton-f',frames=JSON.parse(fs.readFileSync('checks/'+id+'/records.json'))
const {root}=await makeRat()
const mesh=n=>root.getObjectByName(n)
const r=frames.r419,{anatomy:k}=r,V=new Vector3()
const union=new Matrix4().fromArray(r.view),head=new Matrix4().fromArray(k.Head.m),hip=new Matrix4().fromArray(k.Pip.m)
const eye=new Vector3().fromArray(r.camera)
const parts=['Head','EarL','EarR','Cheeks','Coat','FrontArmL','FrontArmR','FrontSleeveL','FrontSleeveR']
const screen=mat=>{
 const q=new Matrix4().set(257,0,0,257,0,-451,0,451,0,0,1,0,0,0,0,1)
 return q.multiply(union).multiply(mat)
}
const depth=new Float32Array(514*902).fill(1)
function skin(n,mat){
 const a=mesh(n).geometry.attributes.position,p=screen(mat)
 const B=[999,999,0,0]
 for(let i=0;i<a.count;i++){
   V.fromBufferAttribute(a,i).applyMatrix4(p)
   const x=V.x|0,y=V.y|0
   B[0]=Math.min(B[0],x);B[1]=Math.min(B[1],y);B[2]=Math.max(B[2],x);B[3]=Math.max(B[3],y)
   const l=x+y*514
   for(let k=-3;k<=3;k++)for(let j=-3;j<=3;j++){
      const q=l+514*k+j
      if(V.z<depth[q])depth[q]=V.z
   }
 }
 console.log(n,B.join(','))
}
const H=new Object3D()
H.position.fromArray(k.Head.p);H.rotation.fromArray(k.Head.e)
if(process.argv[3]){
 H.position.y=+process.argv[3];H.position.z=+process.argv[4];H.rotation.y=+process.argv[5]
}
H.updateMatrix()
const upper=hip.clone().multiply(H.matrix),base=screen(upper)
const via=mat=>upper.clone().multiply(head.clone().invert()).multiply(mat)
for(const n of parts.slice(3))skin(n,n==='Cheeks'?via(new Matrix4().fromArray(k[n].m)):new Matrix4().fromArray(k[n].m))
const goal={R:[280,392,310,455],L:[222,391,249,458]}
const q=new Matrix4(),bone=new Object3D()
const cloud=['L','R'].map((s,i)=>{
 const pos=mesh('Pinna'+s).geometry.attributes.position
 return Array.from({length:Math.ceil(pos.count/11)},(_,j)=>new Vector3().fromBufferAttribute(pos,j*11))
})
function test(vec,out=false){
 const [x,y,z,px,py,pz]=vec
 let error=0
 for(let i=0;i<2;i++){
    const s=i?'R':'L',sign=i?1:-1
    bone.position.set(sign*px,py,pz)
    bone.rotation.set(x,sign*y,sign*z,'YXZ')
    bone.scale.set(.978,1.023,.94);bone.updateMatrix()
    q.multiplyMatrices(base,bone.matrix)
    const B=[999,999,0,0]
    let nearest=42,seen=0,over=0,roots=0
    for(const v of cloud[i]){
       V.copy(v).applyMatrix4(bone.matrix)
       const d=(V.x/.242)**2+((V.y-.039)/.218)**2+((V.z+.096)/.217)**2
       nearest=Math.min(nearest,d)
       if(d<1)roots++
       V.copy(v).applyMatrix4(q)
       if(V.z>depth[(V.x|0)+514*(V.y|0)]-.000014){
          over++
          continue
       }
       seen++
       B[0]=Math.min(B[0],V.x);B[1]=Math.min(B[1],V.y);B[2]=Math.max(B[2],V.x);B[3]=Math.max(B[3],V.y)
    }
    const ratio=over/(seen+over)
    error+=B.reduce((a,v,j)=>a+((v-goal[s][j])/(j%2?10:8))**2,0)
    error+=Math.max(0,nearest-.889)**2*541+Math.max(0,ratio-.28)**2*274
    error+=Math.max(0,.637-nearest)**2*260
    if(out)console.log(s,B.map(v=>v|0).join(','),'inside',roots,'hidden',ratio.toFixed(2),nearest.toFixed(2))
 }
 error+=((px-.163)/.037)**2+((py-.191)/.041)**2+((pz+.027)/.078)**2
 return error
}
const compare=process.argv[6]?.split(',').map(Number)
if(compare){ console.log('trial',test(compare,true));process.exit() }
const initial=k.EarR.e.slice(0,3).concat(k.EarR.p)
console.log('was',test(initial,true).toFixed(1))
let seed=193121
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
const bounds=[[.57,3.06],[-1.734,1.734],[-1.447,1.447],[.082,.198],[.076,.219],[-.136,.116]]
const rank=Array.from({length:142},()=>{const vec=bounds.map(([l,h])=>l+rng()*(h-l));return {vec,loss:test(vec)}})
for(let j=0;j<79;j++){
 rank.sort((a,b)=>a.loss-b.loss)
 for(let i=9;i<rank.length;i++){
    const a=rank[0|rng()*11].vec
    const vec=bounds.map(([l,h],i)=>Math.max(l,Math.min(h,a[i]+(rng()-.5)*(h-l)*(.01+.348*(1-j/79)**2.645))))
    rank[i]={vec,loss:test(vec)}
 }
}
const row=rank[0]
console.log(row.vec.map(v=>+v.toFixed(4)),test(row.vec,true).toFixed(2))

