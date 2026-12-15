// Measure subpixel stability against an independently rendered high-resolution
// frame. Keep all captures local and use the same actual rig as the player.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const dir='checks/temporal/'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const w=1024,h=640,errors=[],report={}
const scene=async file=>{
 const p=await browser.newPage({viewport:{width:w,height:h}})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,267))})
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(resolve(file)).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:43000})
 await p.evaluate(()=>paris.freeze(true))
 return p
}
const still=async(p,setting)=>{
 const src=await p.evaluate(config=>{
   const {run:r,engine:e,still}=paris
   if(config.quality)e.quality(config.quality)
   if(config.location){
      r.warp(config.location)
      r.clock=1.137
      if(config.location==='kitchen'){
         r.opening=0;r.facing=2.58;r.pitch=.039;r.yaw=0;r.zoom=.623;r.manual=4
      }else if(config.location==='home'){
         r.pitch=-.046;r.yaw=.044;r.zoom=1.377;r.manual=4
      }
   }
   for(let i=0;i<(config.n||1);i++){
      if(config.pan)r.yaw+=config.pan
      if(config.live)r.step(1/60,config.live)
      still(1/60,!!config.hard&&!i)
   }
   return document.querySelector('#scene').toDataURL('image/png').split(',')[1]
 },setting)
 const buf=Buffer.from(src,'base64')
 const img=sharp(buf).removeAlpha().resize(w,h,{kernel:sharp.kernel.lanczos3})
 if(setting.save)await img.clone().png().toFile(dir+setting.save+'.png')
 return img.raw().toBuffer()
}
function error(x,y,region){
 const [x0,y0,x1,y1]=region||[0,0,w,h]
 let sum=0,sq=0,n=0,over=0
 for(let j=y0;j<y1;j++)for(let i=x0*3;i<x1*3;i++){
   const index=j*w*3+i
   const d=Math.abs(x[index]-y[index])
   sum+=d;sq+=d*d;n++
   if(d>16)over++
 }
 const f=v=>+v.toFixed(3)
 return {mae:f(sum/n),rmse:f(Math.sqrt(sq/n)),over16:f(100*over/n)}
}
try{
 const p=await scene('Paris.html')
 for(const [location,crop] of [['kitchen',[342,122,715,522]],['home',[154,13,721,328]]]){
    const first=await still(p,{location,quality:1,hard:true,save:location+'-cut'})
    const clean=await still(p,{n:18,save:location+'-steady'})
    const steel=[38,529,979,633]
    let previous=clean,temporal=0,surface=0
    for(let i=0;i<8;i++){
      const next=await still(p,{})
      temporal+=error(previous,next,crop).mae/8
      surface+=error(previous,next,steel).mae/8
      previous=next
    }
    const panned=await still(p,{pan:.0131,n:9,save:location+'-pan'})
    const atRest=await still(p,{hard:true,save:location+'-direct'})
    const reset=await still(p,{location,hard:true})
    const ref=await still(p,{location,quality:3,hard:true,save:location+'-sampled'})
    const result={cut:error(first,ref,crop),steady:error(clean,ref,crop),motion:error(panned,atRest,crop),temporal:+temporal.toFixed(3),reset:error(first,reset,crop)}
    if(location==='kitchen'){
       report.steel={cut:error(first,ref,steel),steady:error(clean,ref,steel),motion:error(panned,atRest,steel),temporal:+surface.toFixed(3)}
       assert.ok(surface<3&&report.steel.motion.mae<9)
       console.log('worktop',JSON.stringify(report.steel))
    }
    console.log(location,JSON.stringify(result));report[location]=result
    assert.ok(result.motion.mae<12&&result.temporal<4)
 }
 await p.setViewportSize({width:510,height:803})
 await p.evaluate(()=>{
    const {run:r,engine:e,still}=paris
    e.quality(1);r.warp('windowSide')
    still(1/60,true)
    for(let i=0;i<76;i++){r.step(1/60,{sniff:true});still(1/60)}
 })
 await p.screenshot({path:dir+'return.png'})
 await p.close()
 fs.writeFileSync(dir+'metrics.json',JSON.stringify(report,null,2))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
