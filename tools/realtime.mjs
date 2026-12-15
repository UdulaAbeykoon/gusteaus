import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
const mode=args.includes('webkit')?'webkit':'chrome'
const touch=args.includes('touch')
const wide=args.includes('wide')
const name=args[0]
if(!/^[\w-]+$/.test(name))throw Error('Pass a local test name')
const dir='checks/'+name
mkdirSync(dir,{recursive:true})
const browser=await(mode==='webkit'?webkit.launch({headless:true}):chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']}))
const faults=[],ignored=[]
const p=await browser.newPage(touch?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1440,height:900},deviceScaleFactor:wide?2:1})
const stamp=performance.now()
const report={browser:browser.version(),mode,wide,touch,results:{}}
p.on('pageerror',e=>faults.push(e.message.slice(0,390)))
p.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,473));else if(m.type()==='warning')ignored.push(m.text().slice(0,240))})
const notes=()=>writeFileSync(dir+'/trace.json',JSON.stringify({...report,faults,ignored},null,2))
try{
 if(args.includes('probe')) await p.addInitScript(()=>{
   const list=window.clockLog=[]
   const inspect=(target,key,min=4)=>{
      const original=target[key]
      if(!original)return
      target[key]=function(...args){
          const t=performance.now(),res=original.apply(this,args),ms=performance.now()-t
          if(window.paris&&ms>=min) {
             const r=paris.run,loc=[r.pos.x,r.pos.y,r.pos.z].map(x=>+x.toFixed(3))
             const size=args[1]?.byteLength
             list.push({key,ms:+ms.toFixed(2),t:+t.toFixed(2),loc,size})
          }
          return res
      }
   }
   const web=WebGL2RenderingContext.prototype
   for(const key of ['getShaderParameter','getProgramParameter','useProgram','bufferData','bufferSubData','drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','getError','texImage2D','texSubImage2D','texStorage2D','blitFramebuffer','generateMipmap','readPixels'])inspect(web,key)
   for(const key of ['compileShader','linkProgram'])inspect(web,key,0)
   if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(l=>{
      if(!window.paris)return
      for(const task of l.getEntries())list.push({key:task.name,t:task.startTime,ms:task.duration})
   }).observe({entryTypes:['longtask']})
   const raf=requestAnimationFrame.bind(window)
   window.requestAnimationFrame=f=>raf(function(t){
      const a=performance.now()
      f(t)
      const ms=performance.now()-a
      if(window.paris&&ms>18){
          const r=paris.run
          list.push({key:'raf',ms:+ms.toFixed(2),t:a,loc:[r.pos.x,r.pos.y,r.pos.z].map(x=>+x.toFixed(3))})
      }
   })
 })
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean',{timeout:62000})
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden||!document.getElementById('fallback').hidden,null,{timeout:62000})
 if(!await p.evaluate(()=>!!window.paris))throw Error(faults.join(' '))
 report.ready=+(1e-3*(performance.now()-stamp)).toFixed(2)
 report.device=await p.evaluate(()=>{
    const gl=document.querySelector('canvas').getContext('webgl2'),x=gl.getExtension('WEBGL_debug_renderer_info')
    return {vendor:gl.getParameter(x?.UNMASKED_VENDOR_WEBGL||gl.VENDOR),gpu:gl.getParameter(x?.UNMASKED_RENDERER_WEBGL||gl.RENDERER),float:!!gl.getExtension('EXT_color_buffer_float'),version:gl.getParameter(gl.VERSION),
        visible:document.visibilityState,res:paris.engine.stats().res}
 })
 console.log('ready',report.ready,report.device)
 const places=['kitchen','dining','counter','roof','run','quay','tower']
 const selected=places.filter(x=>args.includes(x))
 const repeat=Number(args.find(x=>x.startsWith('n='))?.slice(2)||1)
 for(let j=0;j<repeat;j++)for(const place of selected.length?selected:places){
    const key={kitchen:'k',dining:'j',counter:'l',roof:'r',run:'r',quay:'u',tower:'v'}[place]
    await p.keyboard.press(key)
    if(place==='run'){await p.keyboard.down('w');await p.keyboard.down('Space')}
    const row=await p.evaluate(async([place,warm,length])=>{
       const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
       let start=await frame(),t=start
       const first=paris.engine.stats().res,initial=paris.view().frames
       while(t<start+warm)t=await frame()
       const warmFrames=paris.view().frames-initial
       const clock=paris.run.clock
       const rows=[],begin=t
       while(t<begin+length){
          const a=await frame()
          const {calls,tris,res}=paris.engine.stats(),p=paris.run.pos
          rows.push([+(a-t).toFixed(2),calls,Math.round(tris/1000),res[0],res[1],+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2)])
          t=a
       }
       const n=rows.length
       const med=(i,p=.5)=>rows.map(a=>a[i]).sort((a,b)=>a-b)[Math.floor(n*p)]
       return {fps:+(n*1000/(t-begin)).toFixed(1),clockRate:+((paris.run.clock-clock)*1000/(t-begin)).toFixed(3),
          warmFrames,n,first,final:paris.engine.stats().res,p50:med(0),p90:med(0,.9),p99:med(0,.99),calls:med(1),K:med(2),rows}
    },[place,args.includes('short')?627:1947,args.includes('short')?1348:place==='run'?9108:4532])
    if(place==='run'){await p.keyboard.up('w');await p.keyboard.up('Space')}
    const label=place+(j?'-'+(j+1):'')
    report.results[label]=row
    if(args.includes('probe')){
      const log=await p.evaluate(()=>window.clockLog.splice(0))
      report[label+'Log']=log
      console.log(label,log.filter(x=>x.key==='linkProgram').length,'new shaders, stalls:',log.filter(x=>x.ms>25).map(x=>[x.key,x.ms,...x.loc||[]]).slice(-12))
    }
    const {rows,...info}=row
    console.log(place,JSON.stringify(info))
    notes()
    await p.screenshot({path:dir+'/'+label+'.jpg',quality:94,timeout:10400})
 }
 assert.deepEqual(faults,[])
}finally{notes();await browser.close()}
