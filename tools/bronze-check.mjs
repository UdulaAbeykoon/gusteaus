import * as T from 'three'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import assert from 'node:assert/strict'
import {wings} from '../src/paris/plumes.js'
import {reliefAt,underside,positionHorse,registerCast} from '../src/paris/bronze.js'
import {createMap,random} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import profile from '../art/Pegase.json' with {type:'json'}

const bytes=readFileSync('art/Pegase.glb')
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
scene.add(new T.Mesh(wings()))
registerCast(scene.children[0],scene.children[1].geometry)
scene.traverse(o=>{if(o.material)o.material.side=T.DoubleSide})
const map=createMap(),rng=random(3160)
const b=map.banks.pylons[1],horse=map.colliders.find(k=>k.bronze&&k.x===b.x&&k.z===b.z)
scene.rotation.y=positionHorse(b.s,b.side)
scene.position.set(b.x,horse.top,b.z);scene.updateMatrixWorld(true)
const column=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
const report={},mm=x=>Math.round(x*1e5)/100
for(const grid of [true,false]){
 const error=[],lower=[]
 for(let i=0;i<755;i++){
   const unit=grid?profile.R*2/(profile.N-1):1e-6
   const u=unit*Math.round((rng()-.5)*3.89/unit),w=unit*Math.round((rng()-.5)*3.856/unit)
   const p=column.ray.origin.set(u,5,w).applyMatrix4(scene.matrixWorld)
   const hit=column.intersectObject(scene)
   if(hit.length===0)continue
   const y=horse.top+reliefAt(horse,p.x,p.z)
   error.push(Math.abs(y-hit[0].point.y))
   lower.push(Math.abs(underside(horse,p.x,p.z)-Math.max(horse.top,hit.at(-1).point.y)))
 }
 const summary=sample=>{
    sample.sort((a,b)=>a-b)
    return {n:sample.length,median:mm(sample[sample.length>>1]),p90:mm(sample[Math.floor(sample.length*.90)]),over10mm:sample.filter(x=>x>.01).length}
 }
 report[grid?'grid':'interpolated']={top:summary(error),bottom:summary(lower)}
 console.log(grid?'grid':'off-grid',report[grid?'grid':'interpolated'])
}
let n=0,c=0,low=99
for(const b of map.banks.pylons)for(const v of [-1,1])for(const sprint of [0,1])for(const dt of [1/30,1/60,1/120])for(const offset of [-.606,0,.606]){
 const r=new Explorer(map)
 r.reset({x:b.x+offset,z:b.z+v*4.6,y:.19,yaw:v>0?0:Math.PI,pitch:0})
 let high=0
 for(let i=0;i<7/dt;i++){
    r.step(dt,{z:1,sprint})
    high=Math.max(high,r.pos.y)
 }
 n++
 if(high>20)c++
 low=Math.min(low,high)
}
report.climbs={n,passed:c,min:low}
mkdirSync('checks/bridge',{recursive:true})
writeFileSync('checks/bridge/contacts.json',JSON.stringify(report,null,2))
assert.equal(c,n)
for(const view of [report.grid,report.interpolated])for(const s of [view.top,view.bottom])assert.ok(s.p90<.2&&s.over10mm===0)
console.log(report.climbs)
