// Photograph the assembled skinned cooks at work, with an unobstructed
// view of the full silhouette. Only the measurement script hides scenery.
import {play} from './kitchen-live.mjs'
import {build} from 'esbuild'
import {base,chefs} from '../src/paris/house/layout.js'
import {startCook} from '../src/paris/cuisine/serviceFloor.js'
import fs from 'node:fs'
const [id='podium',roles='0123',views='front,side,low,back',...args]=process.argv.slice(2)
const names=['Linguini','Colette','Horst','Skinner']
const program=`
import * as T from 'three'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(714,1016)
renderer.toneMapping=T.ACESFilmicToneMapping
const aspect=714/1016
const scene=new T.Scene()
scene.background=new T.Color(0x423947)
scene.add(new T.HemisphereLight(0xffdcc7,0xeba486,.46))
const sun=new T.DirectionalLight(0xfff1e4,1.33);sun.position.set(-.81,1.21,.86);scene.add(sun)
const camera=new T.PerspectiveCamera(28,aspect,.05,14)
const v=(...a)=>new T.Vector3(...a)
const world=paris.engine.subject().root
let game=world
while(game.parent)game=game.parent
const box=m=>{
    const b=new T.Box3()
    m.traverseVisible(o=>{
       if(o.isMesh){
          const point=v(),count=o.geometry.getAttribute('position').count
          for(let i=0;i<count;i++){
             o.getVertexPosition(i,point)
             b.expandByPoint(point.applyMatrix4(o.matrixWorld))
          }
       }
    })
    return {...b,width:b.max.x-b.min.x,height:b.max.y-b.min.y}
}
window.inspectCook=({n,key,name,x,z,base,pose})=>{
 const r=paris.run
 r.warp('kitchen')
 r.pos.x=x+(n===0?0:.4);r.pos.z=z+(n>1?-1.5:1.5)
 r.clock=pose??[1.4,1.79,2.13,3.612][n]
 paris.still(1/60,true)
 const actor=game.getObjectByName(['Saucier','Pâtissière','Poissonnier','Commis'][n])
 const saved=actor.parent
 scene.attach(actor);scene.updateMatrixWorld(true)
 const skeleton=actor.getObjectByName(name+' · veste')
 skeleton.skeleton.update()
 const model=box(actor),head=box(actor.getObjectByName(name)),uniform=box(skeleton)
 const centre=.5*(model.max.y+model.min.y)
 const target=v(x,centre,z),f=n<2?1:-1
 const a=({front:0,three:.45,low:-.356,side:1.514,back:3.43})[key]??0
 const tilt=key==='low'?-.319:0
 camera.position.set(f*Math.sin(a)*Math.cos(tilt),Math.sin(tilt),f*Math.cos(a)*Math.cos(tilt)).multiplyScalar(2.31*model.height).add(target)
 camera.lookAt(target)
 renderer.render(scene,camera)
 const img=renderer.domElement.toDataURL('image/jpeg',.97)
 saved.attach(actor)
 return {img,model,head,uniform}
}
`
const [code]=(await build({stdin:{contents:program,resolveDir:process.cwd()},bundle:true,minify:true,write:false})).outputFiles
await play(id,async(p,shoot,dir)=>{
 await p.addScriptTag({content:code.text})
 const log=[]
 for(const i of roles){
    const n=+i,name=names[n]
    const {x,z}=[startCook,chefs.baker,chefs.elder,chefs.commis][n]
    for(const key of views.split(',')){
       const {img,model,head,uniform}=await p.evaluate(data=>window.inspectCook(data),{n,key,name,x,z,base})
       fs.writeFileSync(dir+'/'+key+i+'.jpg',Buffer.from(img.split(',')[1],'base64'))
       if(key!==views.split(',')[0])continue
       log.push({name,model,head,uniform})
       console.log(name,[model.min.y-base,model.max.y-base,model.height,uniform.width,head.height,head.width].map(q=>Math.round(1000*q)))
    }
 }
 fs.writeFileSync(dir+'/stand.json',JSON.stringify(log))
})

