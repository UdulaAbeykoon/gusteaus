import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const id=process.argv[2]||'tables'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const tab=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
tab.on('pageerror',e=>errors.push(e.message.slice(0,315)))
try{
 await tab.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await tab.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 const records=await tab.evaluate(()=>{
   paris.freeze(true)
   const {run:r,engine:e}=paris
   const {cam,root}=e.subject()
   const scene=root.parent
   const out={},all=[]
   let calls=[]
   scene.traverse(o=>{
      if(!o.geometry||!o.material)return
      let parent=o
      while(parent.parent&&parent.parent!==scene)parent=parent.parent
      const geo=o.geometry,m=o.material
      const row={id:o.id,name:parent.name||parent.type,g:geo.id,m:m.id,t:m.name||m.type,kind:o.type,inst:!!o.isInstancedMesh,static:!!o.userData.architecture,
        attrs:Object.keys(geo.attributes).join(','),transparent:m.transparent,light:!!m.userData.lighting,layer:o.layers.mask,
        tag:m.customProgramCacheKey?.().slice(0,23),tri:(geo.index?.count??geo.attributes.position.count)/3}
      all.push(row)
      const record=(view)=>calls.push({...row,view,n:o.isInstancedMesh?o.count:geo.isInstancedBufferGeometry?geo.instanceCount:1})
      const draw=o.onBeforeRender,cast=o.onBeforeShadow
      o.onBeforeRender=function(...a){draw.apply(this,a);record(a[2]===cam?'direct':'mirror')}
      o.onBeforeShadow=function(...a){cast.apply(this,a);record('depth')}
   })
   for(const name of ['kitchen','windowSide','dining','home','street','tower','awning']){
      calls=[]
      r.warp(name);r.clock=1.4;paris.still(1/60,true)
      out[name]=calls
   }
   return {out,all}
 })
 mkdirSync('checks/'+id,{recursive:true})
 writeFileSync('checks/'+id+'/draws.json',JSON.stringify(records))
 for(const [name,rows] of Object.entries(records.out)){
    const groups={}
    for(const r of rows){const key=r.name
       if(!groups[key])groups[key]={n:0,k:0,mats:new Set(),fixed:0,mirror:0}
       const g=groups[key]
       g.n++;g.k+=r.n*r.tri*.001;g.mats.add(r.m)
       if(r.static&&!r.transparent)g.fixed++
       if(r.view==='mirror')g.mirror++
    }
    console.log(name,rows.length,'   calls / K triangles / materials / static / mirror')
    for(const [k,g] of Object.entries(groups).sort((a,b)=>b[1].n-a[1].n).slice(0,9))
       console.log(k,g.n,Math.round(g.k),g.mats.size,g.fixed,g.mirror)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}

