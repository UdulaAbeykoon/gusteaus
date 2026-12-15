// Solve the grip in the wrist space of the actual skinned paw. Units
// in the report are millimetres. Use --find to repeat the search.
import {Vector3,Matrix4} from 'three'
import {makeRat} from './avatar-lab.mjs'
import {flexors} from '../src/hero/paws.js'
const {root}=await makeRat()
const palm=root.getObjectByName('FrontPawR'),skin=palm.getObjectByName('PadFrontR')
const {position}=skin.geometry.attributes
const flex=flexors(palm,true),size=125
const digits=palm.children.filter(x=>x.userData.span)
const nails=digits.map(o=>o.children[0].children[0])
const inverse=new Matrix4(),temp=new Matrix4(),v=new Vector3()
let ids=Array.from({length:10},()=>[])
for(let i=0;i<position.count;i++){
 const x=position.getX(i),z=-position.getZ(i),d=Math.max(0,Math.min(3,Math.round(x/.027+1.5)))
 const w=z<=.047?0:1+d+(z>.086?4:0)
 ids[w].push(i)
}
let testCount=0
const radius=+(process.env.CORD||4.6)
function find([Y,Z,curl,bend,asym,spread,...rest],report=false,fast=true){
 testCount++
 flex(spread,curl,bend,asym,0,null,rest.length?{base:rest.slice(0,4),tip:rest.slice(4),pressure:1}:null)
 palm.updateWorldMatrix(true,true)
 inverse.copy(palm.matrixWorld).invert()
 const gap=[]
 const P=position.array
 for(const points of ids.slice(0,9)){
   let r=100
   for(let j=0;j<points.length;j+=fast?7:1){
     const i=3*points[j],y=P[i+1]-Y,z=P[i+2]-Z
     r=Math.min(r,y*y+z*z)
   }
   gap.push(Math.sqrt(r)*size-radius)
 }
 const wrap=[]
 for(let i=0;i<nails.length;i++){
   const nail=nails[i],M=temp.multiplyMatrices(inverse,nail.matrixWorld)
   const P=nail.geometry.attributes.position
   let r=100
   for(let j=0;j<P.count;j+=fast?7:1){
      v.fromBufferAttribute(P,j).applyMatrix4(M)
      const y=v.y-Y,z=v.z-Z
      r=Math.min(r,y*y+z*z)
   }
   gap.push(Math.sqrt(r)*size-radius)
   v.setFromMatrixPosition(M)
   wrap.push(Math.atan2(Z-v.z,v.y-Y))
 }
 if(report)console.log('palm, proximal pads, tips, nails',gap.map(x=>+x.toFixed(2)).join(' '),'wrap',wrap.map(x=>+x.toFixed(2)).join(' '))
 let cost=0
 for(let i=0;i<gap.length;i++){
   const d=gap[i]
   if(i>8){cost+=Math.max(.063-d,0)**2*42+Math.max(0,d-1.26)**2*.046;continue}
   cost+=Math.max(-.367-d,0)**2*49
   cost+=Math.max(d+.082,0)**2*(i===0?19:i<=4?1:7)
   cost+=(d+.137)**2*.3
 }
 return cost+wrap.reduce((s,y)=>s+Math.max(1.911-y,0)**2*6+Math.max(y-2.35,0)**2*7,0)
}
const a=.436
const w=[-(1.63*Math.cos(a)+4*Math.sin(a))/size,(1.63*Math.sin(a)-4*Math.cos(a))/size,-.998,-.677,0,.79]
console.log('first grip');find(w,true,false)
const x=process.argv.slice(2).map(Number)
if(x.length>=6)find(x,true,false)
if(!process.argv.includes('--find'))process.exit()
const B=[[-.079,-.05],[-.056,-.007],[0,0],[0,0],[0,0],[.683,1.157],...Array(4).fill([-1.082,-.184]),...Array(4).fill([-1.771,-.166])]
let seed=+(process.env.S||30948)
const rng=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
const rand=(x,i,step)=>Math.max(B[i][0],Math.min(B[i][1],x+(rng()-.5)*(B[i][1]-B[i][0])*step))
const R=Array.from({length:53},()=>{const x=B.map(([l,h])=>l+rng()*(h-l));return {x,cost:find(x)}})
for(let j=0;j<152;j++){
   R.sort((a,b)=>a.cost-b.cost)
   for(let i=j===96?0:5;i<R.length;i++){
      const old=R[0|rng()*9].x,x=old.map((v,i)=>rand(v,i,.006+.373*(1-j/152)**2.99))
      R[i]={x,cost:find(x,false,j<96)}
   }
}
R.sort((a,b)=>a.cost-b.cost)
const g=R[0]
console.log('best',testCount,g.x.map(x=>x.toFixed(5)).join(' '),'score',g.cost.toFixed(3))
find(g.x,true,false)

