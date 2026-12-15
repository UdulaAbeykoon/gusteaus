import {makeRat,pose} from './avatar-lab.mjs'
import {reach,offset,gripWidth,cordRadius} from '../src/paris/trapeze.js'
import {ease} from '../src/run.js'
import {Vector3} from 'three'
const rat=await makeRat()
const a=-.973,v=new Vector3(),anchor=v.clone()
const bodies=['PadFrontL','FrontSleeveL','Nose','Cheeks','PinnaL','FrontArmL','Chin','Coat','NailFrontL1']
const parts=bodies.map(n=>rat.root.getObjectByName(n)).filter(Boolean)
const inc=+process.argv[2]||1,max=+process.argv[3]||160,slope=+process.argv[4]||.6266
let g=Array(parts.length).fill(999),at=g.slice()
console.log('mm',parts.map(o=>o.name).join(' '))
for(let i=0;i<=max+.0001;i+=inc){
 let d=i*.001
 rat.drive(pose(0,{x:-.038,y:-reach*Math.cos(a)+d*(slope-.084*d),d:reach*Math.sin(a)-d,pitch:Math.PI*.5+a,wire:1,airborne:1,catchGap:d,duck:ease(.314,.063,d),anchor,gripWidth,floor:null}),6.81-.5*d)
 rat.root.updateMatrixWorld(true)
 let nearest
 const gaps=parts.map((o,k)=>{
    const p=o.geometry.attributes.position
    let min=999
    for(let j=0;j<p.count;j++){
       v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld)
       const h=Math.hypot(v.y,v.z)-cordRadius
       if(h<min){
          min=h
          if(!k)nearest=[v.y,v.z].map(t=>(t*1000).toFixed(2))
       }
    }
    if(min<g[k]){g[k]=min;at[k]=i}
    return +(min*1000).toFixed(3)
 })
 if(i<12&&inc>=1||i%10===0||gaps.some(a=>a<-.01))console.log(i.toFixed(2),gaps.slice(0,5).join(' '),nearest.join('/'))
}
console.log(g.map((v,i)=>+(v*1000).toFixed(3)+'@'+(+at[i].toFixed(2))).join(' '))
