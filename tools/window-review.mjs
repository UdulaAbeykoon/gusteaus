import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='checks/counter'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,700))})
const snap=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:97})
const stats={}
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?clean&test')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 await p.evaluate(()=>paris.freeze(true))
 stats.armTargets=await p.evaluate(()=>{
    const n=60*60
    const peak=paris.engine.staffPose(0).map(()=>0),sums=peak.slice()
    for(let i=0;i<n;i++){
       const target=paris.engine.staffPose(i/60)
       target.forEach((g,j)=>{peak[j]=Math.max(peak[j],g.error);sums[j]+=g.error})
    }
    return {frames:n,peakMm:peak.map(v=>v*1000),meanMm:sums.map(v=>v*1000/n)}
 })
 assert.equal(stats.armTargets.peakMm.length,8)
 assert.ok(stats.armTargets.peakMm.every(x=>Number.isFinite(x)&&x<.2))
 for(const [size,viewport] of Object.entries({wide:{width:1536,height:960},narrow:{width:714,height:1253}})){
   await p.setViewportSize(viewport)
   const reset=pos=>p.evaluate(where=>{
     paris.engine.resize()
     paris.run.warp(where);paris.run.clock=1.39
     paris.still(1/60,true)
   },pos)
   for(const [name,where] of [['arrival','kitchen'],['dining','dining'],['ground','street'],['window','windowSide']]){
     await reset(where)
     await snap(size+'-'+name)
   }
   const results=[]
   for(const [frame,name] of [[7,'towel'],[17,'herbs'],[39,'loaf'],[67,'tomato'],[84,'shelf'],[109,'soup'],[139,'station'],[179,'tap'],[213,'china'],[252,'stack'],[327,'wash'],[392,'open'],[454,'end']]){
     const last=results.length?results.at(-1).frame:0
     const r=await p.evaluate(([a,b])=>{
        const run=paris.run
        let clear=Infinity,hidden=0
        for(let j=a;j<b;j++){
           run.step(1/60,{z:1})
           paris.still(1/60)
           const stats=paris.engine.stats()
           clear=Math.min(clear,stats.distance)
           if(!stats.visible)hidden++
        }
        return {x:run.pos.x,z:run.pos.z,y:run.pos.y,kind:run.surface,clear,hidden}
     },[last,frame])
     results.push({frame,name,...r})
     await snap(size+'-'+name)
   }
   stats[size]=results
   const min=Math.min(...results.map(x=>x.clear)),hide=results.reduce((a,b)=>a+b.hidden,0)
   console.log(size,'finish',results.at(-1).x,'closest',min,'hidden',hide)
   assert.ok(results.at(-1).x>5.2)
   assert.equal(hide,0)
 }
 assert.deepEqual(errors,[])
 console.log('Hand placement',stats.armTargets)
}finally{
 writeFileSync(dir+'/positions.json',JSON.stringify(stats,null,2))
 if(errors.length)console.log(errors.slice(0,2))
 await browser.close()
}
