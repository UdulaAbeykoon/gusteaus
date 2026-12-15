// Measure coverage during the real rooftop run. A live draw is required,
// since an instance may be geometrically present but culled by the camera.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const mode=process.argv[2]||'terrace'
const dir='checks/'+mode
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const problems=[]
try{
 const page=await browser.newPage({viewport:{width:714,height:1253}})
 page.on('pageerror',e=>problems.push(e.message))
 page.on('console',m=>{if(m.type()==='error')problems.push(m.text().slice(0,320))})
 await page.goto(pathToFileURL(resolve('Paris.html')).href+'?test&place=home&clean')
 await page.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 await page.evaluate(()=>{
    const {run:r}=paris
    paris.freeze(true)
    r.warp('home');r.clock=0;paris.still(1/60,true);r.jump()
    const {cam,root}=paris.engine.subject()
    const queries=[]
    let now=false,gl
    root.parent.traverse(o=>{
       if(!o.isInstancedMesh)return
       const id=o.material.customProgramCacheKey()
       const label=id==='Florets'?'blossoms':id==='Pelargonium'?'leaves':id==='Paris windows'?'rooms':null
       if(!label)return
       let active=false
       const before=o.onBeforeRender,after=o.onAfterRender
       o.onBeforeRender=function(renderer,scene,eye,...args){
          before.call(this,renderer,scene,eye,...args)
          if(!now||eye!==cam||!this.count)return
          gl=renderer.getContext()
          const q=gl.createQuery()
          queries.push({q,label,n:this.count})
          active=true;gl.beginQuery(gl.ANY_SAMPLES_PASSED,q)
       }
       o.onAfterRender=function(...args){
          if(active){active=false;gl.endQuery(gl.ANY_SAMPLES_PASSED)}
          after.apply(this,args)
       }
    })
    window.advanceTerrace=frame=>{
       while(r.clock*60+.5<frame){
          r.step(1/60,{z:1,vault:true})
          now=Math.round(r.clock*60)===frame
          paris.still(1/60)
       }
       now=false
       const view=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse)
       const {surface,ground}=r
       const pt=cam.position.clone(), ears=[],hull=[]
       if([13,57,117,163].includes(frame)){
          for(const side of ['L','R']){
             let highest=[0,-1e3,0]
             root.getObjectByName('Ear'+side).traverse(o=>{
                const attr=o.geometry?.attributes.position
                if(!attr)return
                for(let i=0;i<attr.count;i++){
                   pt.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld)
                   if(pt.y>highest[1])highest=pt.toArray()
                }
             })
             ears.push(highest)
          }
          root.traverse(o=>{
            if(!o.isMesh||!['Coat','Cheeks'].includes(o.name))return
            const a=o.geometry.attributes.position
            for(let i=0;i<a.count;i+=11)hull.push(pt.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).toArray())
          })
       }
       const face=Object.fromEntries(['Head','EarL','EarR'].map(name=>{
           const o=root.getObjectByName(name)
           return [name,{matrix:o.matrixWorld.toArray(),rotation:o.rotation.toArray(),scale:o.scale.toArray(),position:o.position.toArray()}]
       }))
       return {face,view:view.toArray(),lens:cam.projectionMatrix.toArray(),ear:ears,hull,yaw:r.yaw,fov:cam.fov,
           origin:r.pos,ground,surface,rig:paris.engine.rig(),rooms:paris.engine.apartmentStats(),
           tail:paris.engine.tail(),camera:cam.position.toArray(),roll:cam.rotation.z}
    }
    window.terraceQueries=()=>{
       if(queries.some(({q})=>!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)))return null
       const result={blossoms:0,leaves:0,rooms:0}
       while(queries.length){
          const {q,n,label}=queries.pop()
          if(gl.getQueryParameter(q,gl.QUERY_RESULT))result[label]+=n
          gl.deleteQuery(q)
       }
       return result
    }
 })
 const samples={}
 for(const frame of [0,7,13,19,26,32,39,45,51,57,62,67,71,75,83,99,116,117,120,141,163]){
    const key='r'+frame
    const data=await page.evaluate(frame=>advanceTerrace(frame),frame)
    await page.screenshot({path:dir+'/'+key+'.jpg',quality:97})
    data.any=await(await page.waitForFunction(()=>terraceQueries())).jsonValue()
    samples[key]=data
    if([13,39,57,75,117,163].includes(frame))console.log(key,data.origin.z.toFixed(3),data.surface,data.any)
 }
 fs.writeFileSync(dir+'/records.json',JSON.stringify(samples,null,2))
 for(const i of [13,26,39,51,57,62]){
    const {any}=samples['r'+i]
    assert.ok(any.leaves>0&&any.blossoms>0,'Live flower geometry missing at '+i)
 }
 assert.ok(Object.values(samples).some(s=>s.any.rooms>0),'No 3D apartment window')
 assert.equal(samples.r117.origin.z<70,true)
 assert.ok(!samples.r117.ground||samples.r117.surface==='pipe')
 assert.deepEqual(problems,[])
}finally{await browser.close()}
