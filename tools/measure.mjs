// Physical dimensions from the playable model and the shared collision layout.
import {makeRat,pose,bounds} from './avatar-lab.mjs'
import {createMap,tower} from '../src/paris/map.js'
import {serving,work,tables,west,pass,east,depth,sky,vault} from '../src/paris/house/layout.js'
import fs from 'node:fs'
const r=await makeRat(),map=createMap()
r.drive(pose(0),1)
const {parts,box}=bounds(r)
const body=parts.find(o=>o.name==='Groom Coat').hi.z-parts.find(o=>o.name==='Nose').lo.z
const tail=r.tail.reduce((sum,p,i)=>sum+(i?p.distanceTo(r.tail[i-1]):0),0)
r.drive(pose(1),1)
const sizes={
 units:'metres',
 rat:{body,tail,low:box.max.y,high:bounds(r).box.max.y,links:r.tail.length-1,
   strands:parts.filter(p=>p.name.startsWith('Groom ')).reduce((sum,p)=>sum+r.root.getObjectByName(p.name).geometry.attributes.position.count/5,0)},
 china:3.08*serving.s,prep:work.h,kitchen:[east-pass,2*depth,sky],dining:[pass-west,2*depth,vault],
 tables:tables.length,seats:tables.reduce((n,t)=>n+t.count,0),
 buildings:map.blocks.length+map.suburbs.buildings.length,colliders:map.colliders.length,anchors:map.anchors.length,bridges:map.bridges.length+map.banks.bridges.length,tower:tower.top
}
fs.mkdirSync('analysis',{recursive:true})
fs.writeFileSync('analysis/dimensions.json',JSON.stringify(sizes,null,2)+'\n')
console.log(sizes)
