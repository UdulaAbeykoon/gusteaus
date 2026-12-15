// Unloaded and simple WebGL2 reference rates for this test machine.
// Browser visibility and web-process throttling affect headless timing.
import {webkit,chromium} from 'playwright'
const engine=process.argv[2]||'webkit'
const browser=await (engine==='chrome'?chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']}):webkit.launch({headless:true}))
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})
 await p.setContent('<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><canvas width="706" height="1528"></canvas>')
 const frame=async mode=>p.evaluate(async mode=>{
    const canvas=document.querySelector('canvas')
    const gl=canvas.getContext('webgl2',{alpha:false,preserveDrawingBuffer:true})
    const waits=[],n=20
    let t=performance.now()
    for(let i=0;i<=n;i++){
      await new Promise(ok=>requestAnimationFrame(ok))
      if(i)waits.push(performance.now()-t)
      t=performance.now()
      if(mode){
         gl.clearColor(.71,i%2,.19,1)
         gl.clear(gl.COLOR_BUFFER_BIT)
         if(mode===2){
            const p=new Uint8Array(4)
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p)
         }
      }
    }
    return {mode,hidden:document.hidden,focus:document.hasFocus(),userAgent:navigator.userAgent.slice(0,65),dt:waits.sort((a,b)=>a-b).map(t=>Math.round(t))}
 },mode)
 await p.mouse.click(121,173)
 for(let i=0;i<3;i++)console.log(await frame(i))
}finally{await browser.close()}
