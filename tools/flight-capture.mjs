// Each play uses one public free-roam start, constant camera input and
// ordinary controls. Capture the projected *live* model before lens effects.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const inputs=process.argv.slice(2),name=inputs.shift()
const shots=inputs.filter(a=>a.startsWith('shots=')).flatMap(a=>a.slice(6).split(',').map(Number))
const args=inputs.filter(a=>!a.startsWith('shots='))
if(!/^[\w-]+$/.test(name))throw Error('Pass a local test name')
const dir='checks/'+name
mkdirSync(dir,{recursive:true})
const plays=[
 ['jump','serviceCart',222],['flight','home',672],['glass','windowSide',102],
 ['smell','windowSide',178]
]
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:514,height:902}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message.slice(0,320)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:53300})
 for(const [id,place,end] of plays){
   if(args.length&&!args.includes(id))continue
   await p.evaluate(([id,place])=>{
      const {run:r,engine:e}=paris
      paris.freeze(true)
      r.warp(place);r.clock=0
      if(id==='jump')r.step(1/60,{})
      paris.still(1/60,true)
      const {root,cam}=e.subject(),q=cam.position.clone()
      const markers=['Head','Snout','Nose','PinnaL','PinnaR','FrontPawL','FrontPawR','BackPawL','BackPawR','ScleraL','ScleraR','GazeL','GazeR'].map(name=>root.getObjectByName(name)).filter(Boolean)
      if(id==='flight'||id==='jump')r.jump()
      window.sample=(first,n)=>{
         const result=[]
         for(let i=first;i<first+n;i++){
            if(i){
              const input=id==='flight'?{z:1,vault:true}:id==='jump'?{z:i<=22?1:0,vault:i<=22,sniff:i>=53}:id==='glass'?{z:1}:{sniff:true}
              r.step(1/60,input)
              paris.still(1/60)
            }
            const joints={}
            for(const o of markers){
               const {x,y}=e.screen(o.getWorldPosition(q))
               joints[o.name]=[Math.round(x*514),Math.round(y*902)]
            }
            const state=!r.ground?r.rope?.caught?'grip':'air':r.surface
            const row={i,time:r.clock,p:r.pos.toArray?.()||[r.pos.x,r.pos.y,r.pos.z],heading:r.facing,state,
                joints,eye:cam.position.toArray(),dir:cam.getWorldDirection(q).toArray(),lens:e.stats().distance,...e.measure(true)}
            result.push(row)
         }
         return result
      }
   },[id,place])
   const track=[]
   for(let i=0;i<=end;){
      const last=Math.min(end,i+41,...shots.filter(k=>k>=i))
      const batch=await p.evaluate(([i,n])=>JSON.stringify(window.sample(i,n)),[i,last+1-i])
      track.push(...JSON.parse(batch))
      if(shots.includes(last))await p.screenshot({path:dir+'/'+id+last+'.jpg',quality:97})
      i=last+1
   }
   assert.equal(track.length,end+1)
   const motion=track.filter((x,i,t)=>!i||x.state!==t[i-1].state).map(q=>q.state+'@'+q.i)
   console.log(id,track.length,track.filter(t=>!t.area).length,'empty',motion.join(' ').slice(0,264))
   writeFileSync(dir+'/'+id+'.json.gz',gzipSync(JSON.stringify(track)))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
