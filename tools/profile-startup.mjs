import {webkit,chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const mode=process.argv[2]||'webkit',file=process.argv[3]||'Paris.html'
const browser=await (mode==='chrome'?chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']}):webkit.launch({headless:true}))
const start=Date.now()
const log=(...args)=>console.log(((Date.now()-start)/1e3).toFixed(2),...args)
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})
 for(const event of ['load','crash','domcontentloaded','close'])p.on(event,()=>log(event))
 p.on('console',m=>{if(m.type()!=='debug')log(m.type(),m.text().slice(0,370))})
 p.on('pageerror',e=>log(e.message.slice(0,451)))
 p.on('requestfailed',r=>log('failed',r.url().slice(0,82)))
 await p.addInitScript(()=>{
   let before=0
   addEventListener('error',e=>console.warn('Error',String(e.message||e.target.tagName).slice(0,170)),true)
   addEventListener('unhandledrejection',e=>console.warn('Unhandled rejection',String(e.reason).slice(0,120)))
   addEventListener('webglcontextlost',e=>console.warn('Lost GL',e.statusMessage),true)
   addEventListener('DOMContentLoaded',()=>console.info('size',document.scripts[0]?.textContent.length))
   setInterval(()=>{
     const pct=document.querySelector('progress')?.value
     if(pct!==before){console.info('progress',pct);before=pct}
   },130)
 })
 await p.goto(pathToFileURL(resolve(file)).href+'?test',{timeout:45000})
 for(let i=0;i<90;i++){
    const state=await p.evaluate(()=>({
      progress:document.querySelector('progress')?.value,ready:document.readyState,
      cover:document.querySelector('#cover')?.hidden,fallback:document.querySelector('#fallback')?.hidden,
      message:document.querySelector('#loading')?.textContent,
      stats:window.paris?.view(),mesh:document.querySelector('canvas')?.width
    }))
    if(i%5===0||state.cover||!state.fallback)log(state)
    if(state.cover||!state.fallback)break
    await p.waitForTimeout(960)
 }
 await p.screenshot({path:'checks/'+mode+'-launch.jpg',quality:86,timeout:7707})
}finally{await browser.close()}
