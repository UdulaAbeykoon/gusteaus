import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {base,tables,seats} from '../src/paris/house/layout.js'
import {atBeat} from '../src/paris/house/promenade.js'
const seat=seats(tables[12])[0]
const dir='checks/'+(process.argv[2]||'ride'),flags=process.argv.slice(3)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:flags.includes('portrait')?{width:714,height:1253}:{width:1280,height:800}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,540))})
const out={}
mkdirSync(dir,{recursive:true})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden||!document.getElementById('fallback').hidden,null,{timeout:42000})
 if(!await p.evaluate(()=>!!window.paris))throw Error(errors.join(' '))
 await p.evaluate(()=>paris.freeze(true))
 for(const [name,beat,marks] of [['open',36,[0,8,16,23,29,36,43,61,83,146,157,170,201]],['carry',40.41,[0,15,25,31,45,62,91,146,225,355,448,571,681,837,984,1049,1136]]]){
    if(flags.includes('open')&&name!=='open'||flags.includes('carry')&&name!=='carry')continue
    const route=out[name]=[]
    await p.evaluate(({x,z,y,t})=>{
       const {run:r}=paris
       r.clock=t;r.reset({x,z,y,yaw:Math.PI*.5,pitch:-.29})
       paris.still(1/60,true)
       r.jump()
    },{x:seat.x,z:seat.z,y:base+.469,t:atBeat(beat)})
    let frame=0
    for(const n of marks){
       const sample=await p.evaluate(({frame,n,name,live})=>{
          const {run:r,engine:e}=paris
          while(frame<n){
             let input=frame<24?{z:1}:{}
             if(frame===146&&name==='open')r.jump()
             if(frame>=146&&name==='open')input={x:1}
             r.step(1/60,input);frame++
             if(live&&frame<n)paris.still(1/60)
          }
          if(n)paris.still(1/60)
          const {cam,distance,visible}=e.stats(),{waiter}=e.guestPose()
          return {n,cam,distance,visible,p:{...r.pos},q:waiter.frame.q,kind:r.supportBlock?.kind,g:r.ground}
       },{frame,n,name,live:flags.includes('live')})
       frame=n
       await p.screenshot({path:dir+'/'+name+n+'.jpg',quality:96})
       route.push(sample)
    }
    console.log(name,route.map(({n,distance,g,kind})=>n+'/'+Math.round(distance*1000)+'/'+(g?kind:'.')).join(' '))
 }
 writeFileSync(dir+'/stats.json',JSON.stringify(out));assert.deepEqual(errors,[])
}finally{await browser.close()}
