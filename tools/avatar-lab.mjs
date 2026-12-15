import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {Box3,Vector3} from 'three'
import {character,heroSize,pelvisY} from '../src/mouse.js'

export async function makeRat(){
 const asset=readFileSync(new URL('../art/Pip.glb',import.meta.url))
 const model=await new GLTFLoader().parseAsync(asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength),'')
 return character(model.scene)
}
export const pose=(stand=1,o={})=>({
 x:0,y:heroSize*pelvisY(stand),d:0,trot:0,gait:0,turn:0,pitch:1.419*stand,stand,
 roll:0,yaw:0,size:heroSize,sniff:0,grab:0,glide:0,speed:0,slide:0,climbing:0,airborne:0,
 floor:0,footY:0,surfaceAt:()=>0,dt:1/60,hard:true,...o
})
export function bounds(r){
 const parts=[],box=new Box3()
 r.root.updateMatrixWorld(true)
 const v=new Vector3()
 r.root.traverseVisible(x=>{
   if(!x.isMesh)return
   const b=new Box3(),p=x.geometry.attributes.position
   for(let i=0;i<p.count;i++)b.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(x.matrixWorld))
   box.union(b)
   parts.push({name:x.name,lo:b.min,hi:b.max})
 })
 parts.sort((a,b)=>a.lo.y-b.lo.y)
 return {parts,box}
}
if(process.argv[1]?.endsWith('/avatar-lab.mjs')){
  const rat=await makeRat()
  for(const stand of [1,.75,.5,.25,0]){
    rat.drive(pose(stand),1)
    const {parts,box}=bounds(rat)
    console.log(stand,box.getSize(new Vector3()).toArray().map(x=>+x.toFixed(4)),parts.slice(0,5).map(x=>[x.name,+x.lo.y.toFixed(5)]))
    if(stand===1||stand===0)console.log('joints (mm)',Object.fromEntries(Object.entries(rat.joints()).map(([k,v])=>[k,v.map(x=>Number((x*1000).toFixed(2)))])))
  }
}
