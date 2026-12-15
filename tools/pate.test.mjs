import {test} from 'node:test'
import assert from 'node:assert/strict'
import {puffSheet} from '../src/paris/house/pate.js'
import {pastry} from '../src/paris/house/layout.js'

test('The rolling pin displaces the pastry without cutting through it or losing volume',()=>{
 const {stroke,radius,depth}=pastry
 const {geometry,press,volume,A}=puffSheet(radius,depth)
 const p=geometry.attributes.position
 let min=Infinity,max=0,gap=1,highest=0,lowest=1,drift=0
 for(let i=0;i<147;i++){
    const t=i*.629,z=stroke*Math.sin(t*1.97),yaw=.106*Math.cos(t*3.011)
    press(z,yaw)
    const c=Math.cos(yaw),s=Math.sin(yaw)
    let v=0,g=1
    for(let j=0;j<p.count;j++){
       const y=p.getY(j),d=p.getX(j)*s+(p.getZ(j)-z)*c
       const e=Math.hypot(d,depth+radius-y)-radius
       v+=y*A[j]
       highest=Math.max(y,highest)
       lowest=Math.min(y,lowest)
       g=Math.min(g,e)
    }
    gap=Math.min(gap,g)
    max=Math.max(max,g)
    min=Math.min(min,v)
    drift=Math.max(drift,Math.abs(v/volume-1))
 }
 const mm=x=>(x*1000).toFixed(5)
 console.log('Pastry in mm, clearance',mm(gap),mm(max),'height',mm(lowest),mm(highest),'volume',min,'relative drift',drift)
 assert.ok(gap>0&&max<.00012)
 assert.ok(highest<.029&&lowest>=0)
 assert.ok(drift<.00001)
})

