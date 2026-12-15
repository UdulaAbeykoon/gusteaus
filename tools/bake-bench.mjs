// Run after the static counter meshes change. The rest of the kitchen uses
// the independent light volume from bake-light.mjs.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import {inflateSync} from 'node:zlib'
import sharp from 'sharp'
import {benchZones,resolution} from '../src/paris/house/shadowLayout.js'
import {lamps} from '../src/paris/house/lights.js'
import {bakeBench} from './bench-kernel.mjs'
const inputs=process.argv.slice(2),quick=inputs.includes('quick'),probe=inputs.includes('probe')
const scale=quick?.5:1,samples=quick?42:317,direct=quick?11:79
const chosen=benchZones.filter(z=>inputs.includes(z.id))
const dir='checks/bench-bake/'
fs.mkdirSync(dir,{recursive:true})
function lighting(zone){
 const {x,z,w,d,h}=zone
 const lights=lamps().map(([X,Y,Z,r,g,b,s,fall])=>{
    const dx=Math.max(0,Math.abs(x-X)-w*.5),dz=Math.max(0,Math.abs(z-Z)-d*.5)
    const dist=Math.hypot(dx,dz,Y-h)
    const score=(r+g+b)*Math.max(0,Y-h)/(dist**3+.029)*Math.min(1,Math.max(0,(fall-dist)/(fall*.32)))
    return [X-x,Y-h,Z-z,r,g,b,s,fall,score]
 }).filter(a=>a[1]>.31&&a.at(-1)>.024).sort((a,b)=>b.at(-1)-a.at(-1)).slice(0,8)
 const max=lights[0].at(-1)
 for(const a of lights)a[a.length-1]=Math.max(.196,Math.sqrt(a.at(-1)/max))
 return lights
}
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const page=await browser.newPage({viewport:{width:944,height:590}})
const pieces=[]
try{
 page.on('pageerror',e=>console.warn(e.message.slice(0,251)))
 page.on('console',m=>{if(m.type()==='error')console.warn(m.text().slice(0,388))})
 await page.goto(pathToFileURL(resolve(process.env.PARIS_OUTPUT||'Paris.html')).href+'?test&clean')
 await page.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:48000})
 await page.evaluate(()=>paris.freeze(true))
 for(const zone of chosen.length?chosen:benchZones){
    const t=Date.now(),lights=lighting(zone)
    const {code,...info}=await page.evaluate(bakeBench,{zone,lights,samples,direct,scale,probe})
    const {width,height,objects,triangles,bytes}=info
    console.log(zone.id,width+'×'+height,objects+' objects',triangles+' triangles',lights.length+' lights',bytes||'',((Date.now()-t)/1000).toFixed(1)+'s')
    if(!code)continue
    const raw={width,height,channels:4}
    const source=inflateSync(Buffer.from(code,'base64'))
    const id=zone.id+(quick?'-small':'')
    const image=sharp(source,{raw}).removeAlpha().png()
    await image.clone().toFile(dir+id+'.png')
    await sharp(source,{raw}).extractChannel(3).png().toFile(dir+id+'-micro.png')
    if(!quick)pieces.push({source,zone,info})
 }
}finally{await browser.close()}
if(pieces.length===benchZones.length){
 const [w,h]=resolution,data=Buffer.alloc(w*h*4,255)
 for(const {source,zone,info:{width,height}} of pieces){
    const [x,y]=zone.viewport
    for(let i=0;i<height;i++)source.copy(data,4*((y+i)*w+x),4*i*width,4*(i+1)*width)
 }
 const tex=sharp(data,{raw:{width:w,height:h,channels:4}})
 await tex.clone().png({compressionLevel:7}).toFile(dir+'reference.png')
 const stats=await tex.webp({quality:96,alphaQuality:96,effort:5,smartSubsample:true}).toFile('art/bench.webp')
 const packed=await sharp('art/bench.webp').raw().toBuffer()
 let delta=0,rms=0
 for(let i=0;i<data.length;i++){
    const diff=data[i]-packed[i]
    delta+=Math.abs(diff)
    rms+=diff*diff
 }
 console.log('Counter visibility',stats.size+' B','MAE',delta/data.length,'RMS',Math.sqrt(rms/data.length))
}
