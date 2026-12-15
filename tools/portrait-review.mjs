// Contact sheets from the game's Three.js actor rigs. To regenerate the
// guidebook portraits, run node tools/portrait-review.mjs atlas-art 0123 miniature
// and copy checks/atlas-art/brigade.webp to art/staff after reviewing the sheet.
import sharp from 'sharp'
import {fit} from './cast-framing.mjs'
import {chromium} from 'playwright'
import {build} from 'esbuild'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const [id='model',actors='0123',views='face,three,profile,low,blink',quality='1']=process.argv.slice(2)
const dir='checks/'+id
fs.mkdirSync(dir,{recursive:true})
const script=`
import * as T from 'three'
import {portrait} from './src/paris/cast/portrait.js'
import {clientele} from './src/paris/cast/supper.js'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(716,812)
renderer.setPixelRatio(1.5)
document.body.appendChild(renderer.domElement)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(26,716/812,.01,20)
scene.background=new T.Color(${views==='miniature'?'0x71343a':'0x544451'})
const amb=new T.HemisphereLight(0xfff8f4,0xd7b4a7,1.467)
const key=new T.DirectionalLight(0xffecd5,2.07);key.position.set(-2,3,2.42)
const rim=new T.DirectionalLight(0xdee5ff,3.52);rim.position.set(4.9,1.71,-4.43)
const edge=new T.DirectionalLight(0xffd799,1.82);edge.position.set(-2,1.133,-1.73)
scene.add(key,rim,amb,edge)
const m={light:v=>v}
let model
window.actor=i=>{
 if(model)model.root.removeFromParent()
 const t=performance.now()
 model=portrait(m,${process.argv.includes('salon')?'clientele[i]':'i'},${Number(quality)})
 scene.add(model.root)
 return Math.round(performance.now()-t)
}
window.view=(a,h,r,tilt=0,e={},x=0,z=.022,roll=0,fov=26)=>{
 cam.fov=fov;cam.updateProjectionMatrix()
 model.emote(.174,{blink:0,...e})
 cam.position.set(x+Math.sin(a)*Math.cos(tilt)*r,h+Math.sin(tilt)*r,z+Math.cos(tilt)*Math.cos(a)*r)
 cam.lookAt(x,h,z)
 cam.rotateZ(roll)
 renderer.render(scene,cam)
 return [renderer.domElement.toDataURL('image/jpeg',.975),renderer.info.render.calls,renderer.info.render.triangles]
}`
const bundle=await build({stdin:{contents:script,resolveDir:process.cwd()},format:'iife',bundle:true,write:false,minify:true})
const html=resolve(dir,'studio.html')
fs.writeFileSync(html,'<!doctype html><body><script>'+bundle.outputFiles[0].text+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal']})
try{
 const p=await browser.newPage()
 let bad=false
 p.on('pageerror',e=>{console.error(e);bad=true})
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(-900));bad=true}})
 await p.goto(pathToFileURL(html).href)
 for(const i of actors.split('')){
    const ms=await p.evaluate(i=>actor(i),Number(i))
    let draw
    for(const k of views.split(',')){
      const h=i==='3'?.103:.12
      const reference=[
        [.337,.117,.739,-.021,{x:.239,y:-.217,focus:.182,talk:.023,joy:.672},.001,.014,-.06],
        [.516,.105,.778,.238,{x:-.193,y:-.336,focus:.253},0,.035,-.296],
        [.558,.121,.757,-.118,{x:-.368,y:.061,focus:.033},0,.052,-.056],
        [-.314,.103,.684,-.224,{x:.016,y:.134,focus:.086},0,.039,-.009]
      ][i]
      const miniature=[
        [-.321,.132,1.562,.037,{x:-.068,y:.011,focus:.096,joy:.46,surprise:.194,talk:.121},.002,.033,.073,13],
        [-.415,.116,1.537,.104,{x:-.043,y:.013,joy:.326,quirk:.23},-.004,.033,.175,13],
        [.422,.144,1.644,-.075,{x:-.204,y:.031,focus:.086},-.003,.033,-.03,13],
        [.265,.105,1.403,-.131,{x:.04,y:.144,focus:.112},.006,.033,.014,13]
      ][i]
      const pose={miniature,match:id.includes('salon')?reference:fit(Number(i)).pose,ref:reference,down:[-.313,h,.716,.094,{y:-.269,x:.128}],joy:[-.411,h,.721,0,{talk:.273,joy:1,x:-.168}],face:[0,h,.756],three:[-.61,h,.768,.046,{x:-.1,y:-.08}],profile:[1.441,h,.804],
       gasp:[.318,h,.746,.023,{surprise:.989,gasp:1,quirk:.34,talk:.82,x:.234,y:.234}],
       work:[.318,h,.746,.023,{study:1,quirk:.07,talk:0,x:.132,y:-.311}],
       relief:[.318,h,.746,.023,{joy:.589,squint:.307,quirk:-.41,x:.132,y:-.247}],
       gaspSide:[1.213,h,.776,-.114,{surprise:1,gasp:.978,talk:.82,x:.234,y:-.234}],blink:[.39,h,.742,-.181,{blink:1,talk:.773}],
       low:[-.238,h,.827,-.887,{surprise:.826,y:-.264}],rire:[.453,h,.721,.317,{talk:1,surprise:.72,x:.293}],
       detail:[-.328,h,.567,-.072,{y:-.13}],hair:[-.956,h,.894,.359],top:[.61,h,.944,1.119],
       back:[3.012,.203,1.28],cap:[-.272,.232,1.288,.081,{y:-.109}],side:[1.071,.203,1.33,-.136]}[k]
      const [img,...stats]=await p.evaluate(args=>view(...args),pose)
      if(bad)throw Error('Portrait shader failed')
      fs.writeFileSync(dir+'/'+k+i+'.jpg',Buffer.from(img.split(',')[1],'base64'))
      draw=stats
    }
    console.log(i,ms+'ms',draw)
 }
}finally{await browser.close()}
if(actors==='0123'&&views==='miniature'){
 const size=224,faces=[]
 for(let i=0;i<4;i++){
    const input=await sharp(dir+'/miniature'+i+'.jpg').resize(size,size).toBuffer()
    faces.push({input,left:i*size,top:0})
 }
 await sharp({create:{width:size*4,height:size,channels:3,background:'#71343a'}})
    .composite(faces).webp({quality:96,smartSubsample:true}).toFile(dir+'/brigade.webp')
}
