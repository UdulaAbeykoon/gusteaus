import fs from 'node:fs'
import {build} from 'esbuild'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from 'playwright'
const base='checks/reference/assets'
const folder=process.argv[2]==='raw'?base:'art/staff'
const code=`
import * as T from 'three'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import male from './${folder}/chef-rigged.glb'
import female from './${folder}/chef-woman-rigged.glb'
;(async()=>{
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(1640,961)
 document.body.appendChild(renderer.domElement)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(31,1640/961,.01,20)
 scene.background=new T.Color(0x252939)
 const ambient=new T.HemisphereLight(0xfff8f0,0x9e9095,1.94)
 const light=new T.DirectionalLight(0xffebb9,2.73);light.position.set(-4.2,4.3,3.19)
 const rim=new T.DirectionalLight(0x9eadff,2.26);rim.position.set(4.9,1.73,-4.867)
 scene.add(light,rim,ambient)
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),all=[]
 for (const [i,raw] of [male,female].entries()){
    const obj=await loader.parseAsync(raw.buffer,'')
    const o=obj.scene,names={},mesh=o.getObjectByName('char1')
    o.updateMatrixWorld(true)
    o.traverse(k=>{
       if(k.isBone){
         const p=k.getWorldPosition(new T.Vector3())
         const q=k.getWorldQuaternion(new T.Quaternion())
         names[k.name]={p:p.toArray().map(x=>+x.toFixed(5)),q:q.toArray().map(x=>+x.toFixed(4)),parent:k.parent.name}
       }
    })
    console.log('joints '+i+' '+JSON.stringify(names))
    o.position.x=i*1.295-.66
    all.push(o);scene.add(o)
 }
 const view=(angle=0,y=1,d=3.88,x=0)=>{
   cam.position.set(x+Math.sin(angle)*d,y,Math.cos(angle)*d)
   cam.lookAt(x,y,0)
   renderer.render(scene,cam)
 }
 window.show=view
 window.staff=all
 view()
})().catch(console.error)`
const bundle=await build({stdin:{contents:code,resolveDir:process.cwd()},format:'iife',write:false,minify:true,bundle:true,loader:{'.glb':'binary'}})
const file='checks/crew.html'
fs.writeFileSync(file,'<!doctype html><style>body{margin:0}</style><body><script>'+bundle.outputFiles[0].text+'</script>')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
try{
 const p=await browser.newPage({viewport:{width:1640,height:961}})
 p.on('console',m=>{
    if(m.text().startsWith('joints'))fs.writeFileSync(base+'/bones'+m.text()[7]+'.json',m.text().slice(9))
    else console.log(m.text().slice(0,340))
 })
 await p.goto(pathToFileURL(resolve(file)).href)
 await p.waitForFunction(()=>!!window.show)
 for(const [n,angle,y,d,x] of [['body',0,1,3.887,0],['close',-.321,1.464,2.01,0],['hands',.118,1.084,1.381,-.138],['profile',1.296,1.436,1.597,.631]]){
    await p.evaluate(params=>show(...params),[angle,y,d,x])
    await p.screenshot({path:base+'/'+n+'.jpg',quality:98})
 }
}finally{await browser.close()}
