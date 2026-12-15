// Inspect the bank, the launch into the turn and the diagonal return under
// live input. Nothing here is required by the renderer or movement script.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {outlineIndex,overlap} from './compare-shapes.mjs'

const id=process.argv[2]||'arc'
const counter=process.argv.includes('counter')
const dir='checks/'+id,trace=process.argv.includes('sight'),wide=process.argv.includes('wide')
const probes=process.argv.slice(3).filter(k=>k.startsWith('pick=')).map(k=>k.slice(5).split(',').map(Number))
const frames=process.argv.slice(3).map(Number).filter(n=>n>0)
if(!frames.length)frames.push(179,189,203,216,222,227,231,236,241,247,252,258,264,270,276,282,286,289,292,295,298,301,307,314,324,334,344,352,364,377,395,408,419,428,436,444,449,455,460,465,469,472,476,481,487,493,501,508,517,526)
frames.sort((a,b)=>a-b)
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:wide?{width:1440,height:900}:{width:714,height:1253}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,440))})
try{
  await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&place=home'+(trace?'&trace':''))
  await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:58900})
  await p.evaluate(({trace,first,counter})=>{
     const {run:r,engine:e}=paris
     paris.freeze(true);r.warp(counter?'windowSide':'home');r.clock=0;paris.still(1/60,true);if(!counter)r.jump()
     const {root,cam}=e.subject(),u=cam.position.clone()
     window.goRound=end=>{
       const data=[]
       while(r.clock*60+.5<end){
         r.step(1/60,{z:1,vault:!counter})
         const i=Math.round(60*r.clock)
         if(i<first-61)continue
         paris.still(1/60,i===first-61)
         const rig=e.rig(),head=rig.Head
         const at=e.screen({x:head[0],y:head[1],z:head[2]})
         const cover=[]
         if(trace&&i%3===0){
            const hit=e.pick(at.x,at.y)[0]
            const d=cam.position.distanceTo(u.fromArray(head))
            if(hit&&hit.distance<d-.044)cover.push({...hit,gap:d-hit.distance})
         }
         const view=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse)
         const anatomy=(counter||i>=398&&i<=462)?Object.fromEntries(['Pip','Head','EarL','EarR','FrontL','FrontR','Coat','Cheeks','PinnaL','PinnaR','FrontArmL','FrontArmR','FrontSleeveL','FrontSleeveR'].map(k=>{
            const a=root.getObjectByName(k)
            return [k,{m:a.matrixWorld.toArray(),p:a.position.toArray(),e:a.rotation.toArray(),s:a.scale.toArray()}]
         })):null
         data.push({i,rig,anatomy,gait:r.stride,yaw:r.yaw,heading:r.facing,origin:{...r.pos},vel:{...r.vel},surface:r.rope?.caught?'grip':r.ground?r.surface:'air',
           arm:cam.position.distanceTo(root.position),camera:cam.position.toArray(),lens:cam.projectionMatrix.toArray(),
           head:[at.x,at.y],angle:cam.getWorldDirection(u).toArray(),view:view.toArray(),cover,tail:e.tail().map(o=>[...o])})
       }
       return data
     }
  },{trace,first:frames[0],counter})
  const data=[]
  const compare=process.argv.includes('shape')&&!wide&&fs.existsSync('analysis/angles.json')
  const benchmark=compare?JSON.parse(fs.readFileSync('analysis/angles.json')):[]
  for(const f of frames){
     data.push(...await p.evaluate(frame=>window.goRound(frame),f))
     for(const [frame,x,y] of probes)if(frame===f){
        const hits=await p.evaluate(([x,y])=>paris.engine.pick(x,y),[x,y])
        fs.appendFileSync(dir+'/sight.jsonl',JSON.stringify({frame,x,y,hits})+'\n')
        console.log(f,x,y,hits.slice(0,3).map(o=>(o.name||o.geometry)+'/'+(o.color||o.material)+'/'+o.point.map(v=>v.toFixed(3))))
     }
     const idx=counter?(f>=1&&f<53?16:f>=53&&f<=96?17:0):outlineIndex(f)
     if(compare&&idx&&benchmark[idx-1]){
        const path='analysis/overlays/'+String(idx).padStart(2,'0')+'.json'
        if(fs.existsSync(path)){
           const game=await p.evaluate(()=>paris.engine.measure(true))
           const {a}=JSON.parse(fs.readFileSync(path))
           const {source}=benchmark[idx-1]
           const dx=(game.x-source.x)*514,dy=(game.y-source.y)*902
           const fill=game.area/source.area
           const shared=overlap(a,game.spans)
           fs.writeFileSync(dir+'/r'+f+'-mask.json',JSON.stringify({idx,source,game,shared,a,b:game.spans}))
           if(!counter||f===32||f===72)console.log('Shot',idx,'shared',shared.toFixed(1),'delta',dx.toFixed(1),dy.toFixed(1),'size',fill.toFixed(3))
        }
     }
     await p.screenshot({path:dir+'/r'+f+'.jpg',quality:96})
  }
  const metrics=data.filter(v=>v.i>=frames[0])
  const covered=metrics.filter(v=>v.cover.length).map(v=>v.i),outside=metrics.filter(v=>v.head.some(a=>a<0||a>1)).map(v=>v.i)
  fs.writeFileSync(dir+'/records.json',JSON.stringify(Object.fromEntries(data.map(q=>['r'+q.i,q]))))
  const jumps=metrics.map(({head:h,i},j)=>({i,s:j?Math.hypot(h[0]-metrics[j-1].head[0],h[1]-metrics[j-1].head[1]):0})).sort((a,b)=>b.s-a.s)
  console.log(metrics.length,'frames',covered.length,'blocked',covered.slice(0,14),outside.length,'outside',jumps.slice(0,3).map(f=>f.i+':'+f.s.toFixed(3)))
  assert.deepEqual(errors,[])
  assert.equal(outside.length,0)
  if(trace)assert.deepEqual(covered,[])
}finally{await browser.close()}

