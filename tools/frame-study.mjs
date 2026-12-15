import {webkit,chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
const mode=process.argv[2]||'webkit'
const duration=Math.min(720,Math.max(36,Math.round(Number(process.env.CAPTURE_FRAMES)||36)))
const browser=await(mode==='chrome'?chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']}):webkit.launch({headless:true}))
const start=Date.now()
const log=(...args)=>console.log(((Date.now()-start)/1e3).toFixed(2),...args)
const results={}
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})
 p.on('console',m=>{if(m.type()==='error')log(m.type(),m.text().slice(0,370))})
 p.on('pageerror',e=>log(e.message.slice(0,451)))
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean',{timeout:54000})
 await p.waitForFunction(()=>!!window.paris&&document.getElementById('cover').hidden,null,{timeout:60000})
 log('ready')
 await p.evaluate(()=>{paris.freeze(true)})
 for(const [id,area,quality,sniff] of [
   ['table','kitchen',1],['reduced','kitchen',.69],['small','kitchen',.429],
   ['outside','home',1],['lower','home',.69],['tiny','home',.429],
   ['eiffel','tower',1],['apex','tower',.69],['aisle','dining',.69],
   ['pont','quays',1],['boat','launch',1],['canal','canalArrival',1],['canvas','awning',1],['counter','windowSide',1],
   ['inhale','windowSide',1,true],['tasting','kitchen',1,true],['sniff','windowSide',.69,true]
 ]){
    if(process.argv.length>3&&!process.argv.slice(3).includes(id))continue
    const row=await p.evaluate(async({area,quality,sniff,n})=>{
       const {run:r,engine:e}=paris
       r.warp(area)
       e.quality(quality)
       r.clock=0
       const frame=()=>new Promise(ok=>requestAnimationFrame(ok)),dt=[],cpu=[],wait=[]
       let last=await frame(),q=performance.now()
       const warm=n>64?41:6
       let measured
       for(let i=0;i<n+warm;i++){
          const pre=performance.now()
          r.step(1/60,sniff?{sniff:i>=warm&&((i-warm)%120)<81}:{})
          paris.still(1/60,!i)
          const draw=performance.now()
          const end=await frame()
          if(i===warm-1)measured=performance.now()
          if(i>=warm){
             dt.push(end-last);cpu.push(draw-pre);wait.push(performance.now()-draw)
          }
          last=end
       }
       const stats=a=>{a.sort((a,b)=>a-b);return [a[0],a[Math.floor(n/2)],a[Math.floor(n*.9)],a[n-1]].map(v=>Math.round(v*10)/10)}
       const state=e.stats()
       return {fps:Math.round(1000*n/(performance.now()-measured)),coldFps:Math.round(1000*(n+warm)/(performance.now()-q)),warm,n,frame:stats(dt),cpu:stats(cpu),wait:stats(wait),calls:state.calls,K:Math.round(state.tris/1000),res:state.res}
    },{area,quality,sniff,n:duration})
    log(id,JSON.stringify(row));results[id]=row
    await p.screenshot({path:'checks/frame-'+mode+'-'+id+'.jpg',quality:95,timeout:6700})
 }
}finally{
 await browser.close();fs.writeFileSync('checks/frame-study-'+mode+'.json',JSON.stringify(results,null,2))
}
