// Offline silhouette study. Solve the rotating ear shells against two
// hand-marked outlines of the hanging pose. The game reads no image data.
import {makeRat} from './avatar-lab.mjs'
import {Vector3,Matrix4,Object3D} from 'three'
import fs from 'node:fs'
const id=process.argv[2]||'diagonal-e',frame=process.argv[3]||419
const r=JSON.parse(fs.readFileSync('checks/'+id+'/records.json'))['r'+frame]
const {root}=await makeRat(),part=n=>root.getObjectByName(n)
const k=r.anatomy,v=new Vector3(),world=n=>new Matrix4().fromArray(k[n].m)
const lens=new Matrix4().set(257,0,0,257+(+process.argv[4]||0),0,-451,0,451+(+process.argv[5]||0),0,0,1,0,0,0,0,1).multiply(new Matrix4().fromArray(r.view))
const step=2,ox=148,oy=292,w=116,h=115,n=w*h
const samples=Float64Array.from({length:n},()=>1),skin=samples.slice()
const N=new Float64Array(22000)
function raster(depth,g,m){
 const p=g.attributes.position,q=g.index.array
 for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(m)
   N[i*3]=(v.x-ox)/step;N[i*3+1]=(v.y-oy)/step;N[i*3+2]=v.z
 }
 for(let i=0;i<q.length;i+=3){
    const l=q[i]*3,r=q[i+1]*3,s=q[i+2]*3
    const x=N[l],y=N[l+1],z=N[l+2],X=N[r],Y=N[r+1],Z=N[r+2],u=N[s],a=N[s+1],b=N[s+2]
    const L=Math.max(0,Math.ceil(Math.min(x,X,u))),R=Math.min(w-1,Math.floor(Math.max(x,X,u)))
    if(R<L)continue
    const A=Math.max(0,Math.ceil(Math.min(y,Y,a))),B=Math.min(h-1,Math.floor(Math.max(y,Y,a)))
    if(B<A)continue
    const det=(X-x)*(a-y)-(u-x)*(Y-y)
    if(Math.abs(det)<1e-9)continue
    const p=(a-y)/det,t=(u-x)/det,f=(X-x)/det,d=(Y-y)/det
    for(let j=A;j<=B;j++)for(let k=L;k<=R;k++){
       const i=k+w*j,M=p*(k-x)-t*(j-y),F=f*(j-y)-d*(k-x)
       if(M<0||F<0||M+F>1)continue
       const D=z+M*(Z-z)+F*(b-z)
       if(D<depth[i])depth[i]=D
    }
 }
}
for(const n of ['Cheeks','Coat','FrontArmL','FrontArmR','FrontSleeveL','FrontSleeveR'])raster(skin,part(n).geometry,lens.clone().multiply(world(n)))
const goal=new Uint8Array(n)
const shapes=[
 [[222,402],[241,405],[249,413],[247,424],[229,452],[224,451],[226,420]],
 [[280,409],[290,404],[306,407],[309,452],[306,455],[284,431],[279,421]]]
let required=0
for(let i=0;i<n;i++){
 const X=ox+i%w*step,Y=oy+Math.floor(i/w)*step
 for(const poly of shapes){
   let inner=0
   for(const [j,[x,y]] of poly.entries()){
     const [u,v]=poly[(j+1)%poly.length]
     if((y<Y)!==(v<Y)&&X<x+(Y-y)*(u-x)/(v-y))inner^=1
   }
   goal[i]|=inner
 }
 required+=goal[i]
}
const head=lens.clone().multiply(world('Head')),pins=['L','R'].map(s=>part('Pinna'+s).geometry)
const plate=new Object3D(),screen=new Matrix4()
const cloud=[]
const test=([a,b,c,x,y,z],out=false)=>{
 let loss=0,count=0,match=0
 samples.fill(1)
 for(let i=0;i<2;i++){
   const s=i?1:-1
   plate.position.set(x*s,y,z)
   plate.rotation.set(a,b*s,c*s,'YXZ')
   plate.scale.set(.978,1.023,.94);plate.updateMatrix()
   const g=pins[i],p=g.attributes.position
   let d=20
   if(!i)for(let j=0;j<p.count;j+=9){
      if(p.getY(j)>.088)continue
      v.fromBufferAttribute(p,j).applyMatrix4(plate.matrix)
      d=Math.min(d,(v.x/.242)**2+((v.y-.039)/.218)**2+((v.z+.096)/.217)**2)
   }
   if(!i){
     loss+=Math.max(0,d-.856)**2*8+.974*Math.max(0,.527-d)**2
     if(loss>1.69&&!out)return loss+1.7
   }
   raster(samples,g,screen.multiplyMatrices(head,plate.matrix))
 }
 let distance=0
 for(let i=0;i<n;i++)if(samples[i]+.000487<skin[i]){
    count++
    if(goal[i])match++
    else{
       const dx=Math.abs(Math.abs(ox+i%w*step-265.5)-30)
       const dy=Math.abs(oy+Math.floor(i/w)*step-426)
       distance+=Math.max(0,dx-13)**2+Math.max(0,dy-24)**2
    }
 }
 const iou=match/(required+count-match)
 loss+=1-iou+distance/1930300+(.0037*((x-.17)/.049)**2+.0037*((y-.181)/.05)**2+.0018*((z+.018)/.088)**2)
 if(out)console.log('IoU',iou.toFixed(4),'area',count,'target',required,'score',loss.toFixed(5))
 return loss
}
const initial=[.58,-1.678,-.714,.143,.142,.057]
test(initial,true)
let state=+(process.env.SEED??906)
const rng=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296
const limits=[[-3.18,3.18],[-3.14,3.14],[-2.571,2.571],[.088,.204],[.097,.218],[-.105,.088]]
const rank=Array.from({length:94},(_,i)=>{
 const v=i?limits.map(([l,r])=>l+(r-l)*rng()):initial
 return {v,l:test(v)}
})
for(let i=0;i<72;i++){
 rank.sort((a,b)=>a.l-b.l)
 const u=.002+.193*(1-i/72)**3.235
 for(let j=9;j<rank.length;j++){
    const origin=rank[0|rng()*12].v
    const v=limits.map(([l,r],k)=>Math.min(r,Math.max(l,origin[k]+(rng()-.5)*(r-l)*u)))
    rank[j]={v,l:test(v)}
 }
}
console.log(rank[0].v.map(v=>+v.toFixed(4)).join(','))
test(rank[0].v,true)
