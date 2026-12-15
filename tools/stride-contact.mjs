// Inspect actual deforming surfaces in a complete load and suspension cycle.
import {pose,makeRat} from './avatar-lab.mjs'
import {gaitRate,footPhase,scurryBody} from '../src/hero/gait.js'
import {heroSize} from '../src/mouse.js'
import {Vector3} from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const rat=await makeRat(),pt=new Vector3()
const body=['FrontPawL','FrontPawR','BackPawL','BackPawR'].map(name=>rat.root.getObjectByName(name))
const steps=[],N=126
const cycles=[.43,1.57,3.58,9.67].map(speed=>({speed}))
cycles.push({speed:1.58,skitter:1},{speed:3.28,skitter:1},{speed:7.92,wind:1,racing:1,burst:1},{speed:7.92,wind:1,racing:1,burst:.5},{speed:7.92,wind:1,racing:1,burst:0})
const snout=rat.root.getObjectByName('Nose')
let lowest=1
for(const cycle of cycles){
 const {speed,burst=0}=cycle
 for(let i=0;i<N;i++){
   const g=2*Math.PI*i/N,t=g/gaitRate(speed,cycle.skitter)
   const p=pose(0,{gait:g,d:t*speed,...cycle,scurry:cycle.skitter,trot:1,pitch:.041*Math.sin(g)-.171*burst})
   if(cycle.skitter){
      const body=scurryBody(g)
      p.pitch+=body.pitch
      p.y+=body.lift*heroSize
   }
   p.y+=heroSize*(.025*Math.sin(g*2-1.066)+.013*Math.cos(g+.136))
   rat.drive(p,t);rat.root.updateMatrixWorld(true)
   const nostril=snout.geometry.attributes.position
   for(let j=0;j<nostril.count;j++)
       lowest=Math.min(lowest,pt.fromBufferAttribute(nostril,j).applyMatrix4(snout.matrixWorld).y)
   for(const palm of body){
     const fore=palm.name.startsWith('Front')
     const {contact,phase,lift}=footPhase(speed,g,fore,palm.name.endsWith('R')?1:-1,cycle.skitter)
     let h=1,tip='',spread=0
     palm.traverse(o=>{
       if(!o.isMesh)return
       const a=o.geometry.attributes.position
       for(let j=0;j<a.count;j++){
          pt.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld)
          if(pt.y<h){tip=o.name;h=pt.y}
          if(pt.y<.00024)spread++
       }
     })
     steps.push({speed,burst,skitter:cycle.skitter,i,tip,palm:palm.name,fore,contact,phase,lift,mm:+(1000*h).toFixed(3),spread})
   }
 }
}
fs.mkdirSync('checks',{recursive:true})
fs.writeFileSync('checks/strides.json',JSON.stringify(steps))
console.log('Minimum muzzle clearance',(lowest*1000).toFixed(2),'mm')
assert.ok(lowest>.001,'Nose grazes the floor')
for(const fore of [true,false])for(const contact of [true,false]){
  const rows=steps.filter(s=>s.fore===fore&&s.contact===contact)
  const peak=rows.reduce((a,b)=>a.mm>b.mm?a:b),low=rows.reduce((a,b)=>a.mm<b.mm?a:b)
  assert.ok(low.mm>=0,'toe through the ground')
  if(contact)assert.ok(peak.mm<.2,'load-bearing foot above the ground')
  else assert.ok(peak.mm>11,'paw drags through swing')
  console.log(fore?'front':'rear',contact?'support':'swing',rows.length,'range (mm)',low.mm,peak.mm,'lowest',low.tip,low.speed,'lift',low.lift.toFixed(3),'below',rows.filter(s=>s.mm<0).length)
}

