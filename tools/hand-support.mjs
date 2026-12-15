// Examine the area of the plate reachable without extending the shoulder.
// This uses the exported hand, its actual runtime flexors and the same
// triangle surfaces as the playable serving.
import fs from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {china,purée,roundSlice} from '../src/paris/house/cuts.js'
import {plateSurface} from '../src/paris/house/courses.js'
import {fan} from '../src/paris/house/plating.js'
import {base,serving} from '../src/paris/house/layout.js'
import {byGlass} from '../src/paris/house/mise.js'
import {heroSize} from '../src/mouse.js'
import {palmContact,flexors} from '../src/hero/paws.js'
const samples=JSON.parse(fs.readFileSync('checks/paws/contact.json'))
const food=fan()
const geometries=[china(),purée(food)]
for(const p of food){const {surf,shell}=roundSlice(p);geometries.push(surf,shell)}
const plate=new T.Group()
geometries.forEach(g=>plate.add(new T.Mesh(g)))
const area=process.argv.includes('main')?'kitchen':'windowSide'
const side=process.argv.includes('right')?'R':'L'
const dish=area==='kitchen'?serving:byGlass
plate.position.set(dish.x,dish.h+.0004,dish.z)
plate.rotation.y=dish===byGlass?.011:.173
plate.scale.setScalar(dish.s)
const at=plateSurface(plate)(plate,base)
const file=fs.readFileSync('art/Pip.glb')
const model=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
const hand=model.scene.getObjectByName('FrontPaw'+side)
hand.removeFromParent()
const a=hand.children.find(o=>o.name.startsWith('Pad')).geometry.attributes.position
const fingers=hand.children.filter(o=>o.userData.span)
const flex=flexors(hand,true),rotate=palmContact(hand,true)
const data=samples[area].find(p=>p.frame===42),h=data.gaps.find(g=>g.joint===hand.name)
const yaw=h.yaw,stand=1-.69*data.bend,sign=side==='R'?1:-1
const p={size:heroSize,dishAt:at,hard:true,dt:1/60}
const trig=new T.Vector3()
function trial(lateral,reach){
 const correction=trig.set(lateral*heroSize,0,-reach*heroSize).applyAxisAngle(new T.Vector3(0,1,0),yaw)
 hand.position.fromArray(h.wrist).add(correction)
 hand.scale.setScalar(heroSize)
 hand.rotation.set(0,yaw,0,'YXZ')
 hand.rotateZ(-sign*stand*.157)
 hand.rotateX(-1.23*stand*(1-data.bend))
 hand.rotateY(sign*stand*.257*(1-.77*data.bend))
 const touch=rotate(p,1)
 flex(1.059,0,0,0,1,touch)
 hand.updateMatrixWorld(true)
 const zones=[hand.localToWorld(new T.Vector3(0,-.031,-.003)),hand.localToWorld(new T.Vector3(0,-.031,-.038)),...fingers.map(o=>o.children[0].localToWorld(new T.Vector3(0,-.019,-o.userData.span*.343)))]
 const gap=zones.map(()=>1)
 let lowest=1
 for(let i=0;i<a.count;i++){
   if(a.getY(i)>-.011)continue
   trig.fromBufferAttribute(a,i).applyMatrix4(hand.matrixWorld)
   const g=trig.y-at(trig.x,trig.z)
   if(g<lowest)lowest=g
   for(let k=0;k<zones.length;k++){
      const radius=k===0?.0046:k===1?.0067:.00171
      const c=zones[k]
      if(g<gap[k]&&(trig.x-c.x)**2+(trig.z-c.z)**2<radius*radius)gap[k]=g
   }
 }
 return gap.map(x=>1000*(x-lowest)+.13)
}
const round=v=>+v.toFixed(3)
console.log(area,hand.name,'predicted',trial(0,0).map(round),'observed',h.supports)
const results=[]
for(let x=-9;x<=9;x++)for(let z=-9;z<=9;z++){
  const lat=x*.01,advance=z*.01
  const gap=trial(lat,advance)
  const local=[trial(lat+.002,advance+.005),trial(lat,advance-.003)]
  const score=Math.max(...gap)+.151*gap.reduce((s,x)=>s+x,0)+Math.hypot(x,z)*.036+.366*Math.max(...local.flat())
  results.push({score,lat,advance,gap,local})
}
results.sort((a,b)=>a.score-b.score)
for(const row of results.slice(0,6))console.log(...[row.score,row.lat,row.advance].map(round),row.gap.map(round).join(' '))
fs.writeFileSync('checks/paws/'+area+side+'.json',JSON.stringify(results))

