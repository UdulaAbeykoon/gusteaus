// Capture the cost of switching on the restaurant while approaching from the
// rooftops. A one-pixel readback isolates GPU work; use realtime.mjs for fps.
import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const id=process.argv[2],engine=process.argv.includes('chrome')?'chrome':'webkit'
if(!/^[\w-]+$/.test(id))throw Error('Name a local run')
const dir='checks/'+id
mkdirSync(dir,{recursive:true})
const browser=engine==='chrome'?await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']}):await webkit.launch({headless:true})
const tab=await browser.newPage({viewport:{width:1160,height:725}})
const errors=[]
tab.on('pageerror',e=>errors.push(e.message.slice(0,245)))
tab.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,245))})
try{
 const stamp=performance.now()
 await tab.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean',{timeout:74000})
 await tab.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:53000})
 console.log('ready',Math.round(performance.now()-stamp))
 const frames=await tab.evaluate(async()=>{
   const {run:r,engine:e}=paris
   paris.freeze(true)
   const gl=document.querySelector('canvas').getContext('webgl2')
   const one=new Uint8Array(4)
   const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,one)
   let events={},bytes=0,record=false
   for(const key of ['linkProgram','bufferData','bufferSubData','texImage2D','texSubImage2D','texStorage2D','generateMipmap','createVertexArray','createTexture','getProgramParameter']){
     const orig=gl[key]
     if(!orig)continue
     gl[key]=function(...args){
        const start=performance.now()
        const ret=orig.apply(this,args)
        if(record){
           const stat=events[key]??={n:0,ms:0}
           stat.n++;stat.ms+=performance.now()-start
           if(key==='bufferData')bytes+=Number(args[1]?.byteLength||args[1]||0)
        }
        return ret
     }
   }
   const out=[]
   const watch=async(tag,draw)=>{
     await new Promise(requestAnimationFrame);sync()
     bytes=0;events={};record=true
     const t=performance.now()
     draw()
     const u=performance.now()
     sync()
     const stop=performance.now();record=false
     const data=e.stats()
     out.push({tag,cpu:Math.round(u-t),gpuWait:Math.round(stop-u),total:Math.round(stop-t),calls:data.calls,k:Math.round(data.tris/1000),px:data.res,
       freshKiB:Math.round(bytes/1024),events,xy:[r.pos.x,r.pos.z]})
   }
   const show=(start,n)=>{if(start){r.warp(start);r.clock=0;paris.still(1/60,true);if(start==='home')r.jump()}
      while(Math.round(r.clock*60)<n)r.step(1/60,{z:1,vault:true})
      paris.still(1/60,false)}
   for(let j=0;j<2;j++){
      await watch('kitchen'+j,()=>show('kitchen',0))
      for(const n of [1,207,266,287,329,361,376,377,378,379,392,410,441,455,485,514,520,550]){
         await watch('r'+n+'.'+j,()=>show(n===1?'home':null,n))
      }
      await watch('dining'+j,()=>show('dining',0))
   }
   return out
 })
 writeFileSync(dir+'/warm.json',JSON.stringify({frames,errors}))
 for(const {tag,total,cpu,gpuWait,calls,k,freshKiB,events:q} of frames){
   console.log(tag,total,cpu,gpuWait,calls,k,freshKiB,q.linkProgram?.n||0,q.createVertexArray?.n||0,q.createTexture?.n||0)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}

