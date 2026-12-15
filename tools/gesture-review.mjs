import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const portrait=process.argv.includes('portrait'),side=process.argv.includes('window'),idle=process.argv.includes('idle')
const p=await b.newPage({viewport:portrait?{width:714,height:1253}:{width:1440,height:900}})
const errors=[]
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,584));console.error(errors.at(-1))}})
p.on('pageerror',e=>errors.push(e.message.slice(0,396)))
const dir='checks/'+(idle?'idle':side?'aroma':'gesture')+(portrait?'-p':'');fs.mkdirSync(dir,{recursive:true})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>!!window.paris&&document.getElementById('cover').hidden||document.getElementById('loading')?.textContent.includes('WebGL 2'))
 if(errors.length)throw Error(errors[0])
 await p.evaluate(where=>{
   const r=paris.run
   paris.freeze(true);r.warp(where);r.clock=0;paris.still(.01667,true)
 },side?'windowSide':'kitchen')
 const poses=[],keys={}
 const samples=idle?[0,25,74,96,124,157,186,247,275,327,357,412,438,446,453,462,473,481,492,501,517,533,558,619,674,712,766]:[0,7,14,21,28,35,42,49,56,63,70,82,94,106,118,130,142,154]
 for(const i of samples){
    const points=await p.evaluate(([i,idle])=>{
      const out=[]
      const r=paris.run
      while(r.clock+1/120<i/60){
        r.step(1/60,{sniff:!idle});paris.still(1/60)
        const q=paris.engine.rig()
        out.push({t:r.clock,bend:r.bend,taste:r.taste,head:q.Head,snout:q.Snout,foot:q.BackPawR,paw:q.FrontPawR,
           gap:q.Snout[1]-r.pos.y-.014,origin:r.pos,cam:paris.engine.stats().cam})
      }
      return out
    },[i,idle])
    poses.push(...points)
    if([0,42,106].includes(i))keys[i]=await p.evaluate(()=>{
        const {cam,root}=paris.engine.subject()
        root.updateWorldMatrix(true,true)
        const frame={parts:{},projection:cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).toArray()}
        for(const name of ['Pip','Head','Nose','Snout','Jaw','EyeL','EyeR','GazeL','GazeR','EarL','EarR','BrowL','BrowR','FrontPawL','FrontPawR','FrontDigitR2','FrontDigitL2','BackPawR','BackPawL','FrontR','FrontL']){
           const o=root.getObjectByName(name)
           frame.parts[name]={p:o.position.toArray(),e:o.rotation.toArray(),s:o.scale.toArray(),m:o.matrixWorld.toArray()}
        }
        return frame
    })
    await p.screenshot({path:dir+'/s'+i+'.jpg',quality:96})
 }
 fs.writeFileSync(dir+'/keys.json',JSON.stringify(keys,null,2))
 const lowest=poses.reduce((a,b)=>a.gap<b.gap?a:b)
 const result={lowest,steps:poses.length,errors}
 fs.writeFileSync(dir+'/poses.json',JSON.stringify({result,poses},null,2))
 console.log('At lowest point',lowest)
 assert.ok(lowest.gap>.015)
 assert.ok(poses.some(o=>o.taste>.975))
 assert.deepEqual(errors,[])
}finally{await b.close()}
