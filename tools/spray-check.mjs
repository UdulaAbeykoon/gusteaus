import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='checks/frost'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
try{
 const p=await browser.newPage({viewport:{width:895,height:1189}})
 const errs=[]
 p.on('pageerror',e=>errs.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,215))})
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&place=home')
 await p.waitForFunction(()=>!!window.paris&&document.getElementById('cover').hidden)
 await p.evaluate(()=>{
    paris.freeze(true);const r=paris.run;r.warp('home');r.clock=0;paris.still(1/60,true);r.jump()
 })
 for(const [i,t] of [2.211,3.93,4.66,4.81,5.431,7.921].entries()){
    const data=await p.evaluate(t=>{
      const {engine:e,run:r}=paris
      const {cam,root}=e.subject()
      const m=root.parent.getObjectByName('Snow and ice displaced by the paws')
      // Measure actual fragment coverage in the main view. Projected
      // points alone do not catch a culled or reversed quad.
      let gl,query
      const before=m.onBeforeRender,after=m.onAfterRender
      m.onBeforeRender=(renderer,scene,eye)=>{
         if(eye!==cam||r.clock+.5/60<t)return
         gl=renderer.getContext()
         query=gl.createQuery()
         gl.beginQuery(gl.ANY_SAMPLES_PASSED,query)
      }
      m.onAfterRender=(renderer,scene,eye)=>{
         if(eye===cam&&query)gl.endQuery(gl.ANY_SAMPLES_PASSED)
      }
      while(r.clock+.5/60<t){r.step(1/60,{z:1,vault:true});paris.still(1/60)}
      m.onBeforeRender=before;m.onAfterRender=after
      window.spray=()=>{
        if(!query)return false
        if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))return null
        const drawn=!!gl.getQueryParameter(query,gl.QUERY_RESULT)
        gl.deleteQuery(query);query=null
        return drawn
      }
      const {phase,pivot}=m.geometry.attributes
      let n=0,screen=0,radii=0,living=0,invalid=0
      for(let i=0;i<m.geometry.instanceCount;i++){
         if(!phase.getX(i))continue
         n++
         const pt=root.position.clone().fromBufferAttribute(pivot,i).project(cam)
         if(!Number.isFinite(pt.x))invalid++
         if(Math.abs(pt.x)<1&&Math.abs(pt.y)<1&&Math.abs(pt.z)<1)screen++
         radii+=phase.getY(i);living+=phase.getX(i)
      }
      return {t,kind:r.surface,visible:m.visible,n,screen,r:Math.round(radii/n*10000)/10,life:Math.round(living/n*100)/100,invalid}
    },t)
    await p.screenshot({path:dir+'/frost'+i+'.jpg',quality:96})
    const result=await p.waitForFunction(()=>{const visible=spray();return visible===null?null:{visible}})
    data.coverage=(await result.jsonValue()).visible
    console.log(data)
    assert.equal(data.invalid,0)
    if(i>0&&i<5)assert.ok(data.visible&&data.n&&data.screen&&data.coverage)
 }
 assert.deepEqual(errs,[])
}finally{await browser.close()}
