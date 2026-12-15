import fs from 'node:fs'
import {build} from 'esbuild'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from 'playwright'
const base='checks/reference/assets'
const flags=process.argv.slice(2),raw=flags.includes('raw'),rig=flags.includes('rig'),dist=flags.includes('dist')
const people=flags.filter(s=>!['raw','rig','dist','face'].includes(s))
const folder=raw?base:'art/guests',savedir=raw?'checks/fittings':rig?'checks/posture':dist?'checks/distant':'checks/actors'
fs.mkdirSync(savedir,{recursive:true})
const code=`
import * as T from 'three'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
${rig?"import {diner} from './src/paris/house/diner.js';import {fitting} from './tools/fitting.mjs'":''}
;(async()=>{
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(796,1000);document.body.appendChild(renderer.domElement)
 const ortho=new T.OrthographicCamera(-.199,.199,.25,-.25,.01,5)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(21,796/1000,.014,40)
 scene.background=new T.Color(0x333542)
 const ambient=new T.HemisphereLight(0xfffbf5,0x9e9095,2.362)
 const light=new T.DirectionalLight(0xffeddf,2.536);light.position.set(-4.2,4.3,3.19)
 const rim=new T.DirectionalLight(0xabaeff,2.318);rim.position.set(4.9,1.73,-4.867)
 scene.add(light,rim,ambient)
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 let actor,aim,box,rig
 const init=async(id,raw)=>{
    if(actor)scene.remove(actor)
    const obj=await loader.parseAsync(raw,'')
    actor=obj.scene
    ${rig?"rig=diner(id,actor);actor=rig.root":''}
    actor.traverse(o=>{if(o.isSkinnedMesh&&!${raw}&&!${rig})o.visible=(o===o.parent.children.filter(n=>n.isSkinnedMesh).sort((a,b)=>b.geometry.index.count-a.geometry.index.count)[1])===${dist}})
    scene.add(actor)
    actor.updateMatrixWorld(true)
    const h=actor.getObjectByName('Head').getWorldPosition(new T.Vector3())
    const tip=actor.getObjectByName('head_end').getWorldPosition(new T.Vector3())
    aim=h.clone().lerp(tip,.356)
    box=new T.Box3().setFromObject(actor,true)
    window.actor=actor;window.rig=rig
    return {${rig?'near:fitting(rig,id),far:fitting(rig,id,true),':''}size:box.getSize(new T.Vector3()).toArray(),min:box.min.toArray(),head:h.toArray(),top:tip.toArray(),eyes:aim.toArray()}
 }
 const view=(angle=0,face=false,elev=0)=>{
   if(face==='plates'){
     const y=Math.round(box.max.y*100)/100-.213
     ortho.position.set(Math.sin(angle)*2,y,Math.cos(angle)*2)
     ortho.lookAt(0,y,0)
     renderer.render(scene,ortho)
     return
   }
   const foot=box.getSize(new T.Vector3()).y
   const d=face?1.267:foot*2.913
   const x=face?aim.x:0,y=face?aim.y:foot*.502,z=face?aim.z+.074:box.getCenter(new T.Vector3()).z
   cam.position.set(x+Math.sin(angle)*d,y+d*elev,z+Math.cos(angle)*d)
   cam.lookAt(x,y,z);renderer.render(scene,cam)
 }
 window.setup=async id=>init(id,await (await fetch(id)).arrayBuffer())
 window.show=view
})().catch(console.error)`
const bundle=await build({stdin:{contents:code,resolveDir:process.cwd()},format:'iife',write:false,minify:true,bundle:true,loader:{'.glb':'binary','.jpg':'empty','.png':'empty','.webp':'empty','.vol':'empty'}})
const file=savedir+'/bench.html'
fs.writeFileSync(file,'<!doctype html><style>body{margin:0}</style><body><script>'+bundle.outputFiles[0].text+'</script>')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
try{
 const p=await browser.newPage({viewport:{width:796,height:1000}})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,350))})
 p.on('pageerror',m=>console.log(m.message))
 await p.route('https://review.invalid/**',async route=>{
   const name=route.request().url().split('/').at(-1)
   if(name==='bench.html')return route.fulfill({path:file})
   if(!people.includes(name))return route.abort()
   return route.fulfill({path:folder+'/'+name+(raw?'-rigged':'')+'.glb',contentType:'model/gltf-binary'})
 })
 await p.goto('https://review.invalid/bench.html')
 await p.waitForFunction(()=>!!window.show)
 for(const id of people){
    const stat=await p.evaluate(n=>setup(n),id)
    console.log(id,stat.size.map(x=>x.toFixed(3)))
    fs.writeFileSync(savedir+'/'+id+'.json',JSON.stringify(stat))
    if(process.env.PROBE)continue
    for(const [n,angle,face,elevation] of [['front',0,'plates',0],['ear',Math.PI/2,'plates',0],['full',0,false,0],['body',.679,false,-.072],['side',1.571,false,0],['face',-.422,true,-.028],['eye',0,true,0],['profile',1.569,true,0]]){
       if(face==='plates'&&rig)continue
       if(!face&&flags.includes('face'))continue
       await p.evaluate(args=>show(...args),[angle,face,elevation])
       await p.screenshot({path:savedir+'/'+id+'-'+n+'.jpg',quality:97})
    }
 }
}finally{await browser.close()}
