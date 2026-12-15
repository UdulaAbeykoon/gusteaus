import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {base,tables,seats} from '../src/paris/house/layout.js'
import {build} from 'esbuild'
import {footPhase} from '../src/hero/gait.js'
import {atBeat} from '../src/paris/house/promenade.js'
const seat=seats(tables[12])[0]
const dir='checks/'+(process.argv[2]||'ride'),flags=process.argv.slice(3)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:flags.includes('portrait')?{width:714,height:1253}:{width:640,height:400}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,540))})
const out=[]
mkdirSync(dir,{recursive:true})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden||!document.getElementById('fallback').hidden,null,{timeout:42000})
 if(!await p.evaluate(()=>!!window.paris))throw Error(errors.join(' '))
 await p.evaluate(()=>paris.freeze(true))

 const [module]=(await build({entryPoints:['tools/tray-kernel.mjs'],format:'iife',globalName:'triangles',bundle:true,write:false})).outputFiles
 await p.addScriptTag({content:module.text})
 const rates=flags.map(Number).filter(x=>x>0)
 if(!rates.length)rates.push(60)
 for(const hz of rates)for(const beat of [36,40.41]){
    const info=await p.evaluate(({x,z,y,t,hz,mesh,beat,end})=>{
       const {run:r,engine:e}=paris,{corridor}=e.guestPose()
       const {root}=e.subject(),u=root.position.clone()
       const nodes=['FrontPawL','FrontPawR','BackPawL','BackPawR','BackArmL','BackArmR','FrontArmL','FrontArmR','BackSleeveL','BackSleeveR','FrontSleeveL','FrontSleeveR','Coat','Cheeks','Nose','Continuous tail'].map(n=>root.getObjectByName(n))
       r.clock=t;r.reset({x,z,y,yaw:Math.PI*.5,pitch:-.29})
       const dt=1/hz
       paris.still(dt,true)
       const probe=mesh?triangles.probe(e,nodes):null
       r.jump()
       const result=[]
       for(let i=0;i<hz*end;i++){
          r.step(dt,i<Math.round(.4*hz)?{z:1}:{})
          if(i<hz*.197)continue
          paris.still(dt)
          const b=r.supportBlock
          const hits=probe?.()
          if(!b?.carrier||!r.ground){
             if(hits?.length)result.push({hz,n:i+1,pt:'air'+beat,hits})
             continue
          }
          const surface=corridor.surface(b)
          const row={hz,n:i+1,pt:b.kind,hits,stand:+r.stand.toFixed(3),phase:r.stride,speed:r.pace,d:+Math.hypot(r.pos.x-b.x,r.pos.z-b.z).toFixed(4)}
          for(const node of nodes){
             let gap=5
             node.traverseVisible(o=>{
                if(!o.isMesh||o.name.startsWith('Groom '))return
                const a=o.geometry.attributes.position
                for(let n=0;n<a.count;n++){
                  u.fromBufferAttribute(a,n)
                  if(o.userData.deform)o.userData.deform(u)
                  u.applyMatrix4(o.matrixWorld)
                  const y=surface(u.x,u.z)
                  if(y!=null)gap=Math.min(gap,u.y-y)
                }
             })
             row[node.name]=+(gap*1000).toFixed(3)
          }
          result.push(row)
       }
       return result
    },{x:seat.x,z:seat.z,y:base+.469,t:atBeat(beat),hz,beat,mesh:flags.includes('mesh'),end:flags.includes('long')?11.4:2.76})
    assert.ok(info.length>hz*1.9)
    out.push(...info)
 }
 writeFileSync(dir+'/tray.json',JSON.stringify(out));assert.deepEqual(errors,[])
 const failures=[]
 const actual=out.flatMap(r=>(r.hits||[]).map(([a,b])=>[a+'/'+b,r.hz+'@'+r.n]))
 for(const [k,rows] of Object.entries(Object.groupBy(actual,x=>x[0]))){
    console.log(k,rows.length,rows[0][1],rows.at(-1)[1])
    failures.push(k)
 }
 for(const name of ['salver','cloche']){
   const rows=out.filter(r=>r.pt===name)
   console.log(name,rows.length,'frames, gap in mm')
   for(const k of Object.keys(rows[0]).slice(-16)){
     const lo=rows.reduce((a,b)=>a[k]<b[k]?a:b)
     const pad=k.includes('Paw'),fore=k.startsWith('Front')
     const loaded=rows.filter(r=>(!fore||r.stand<.02)&&(!pad||footPhase(r.speed,r.phase,fore,k.endsWith('R')?1:-1,true).contact||r.speed<.01))
     const hi=loaded.reduce((a,b)=>a[k]>b[k]?a:b)
     if(lo[k]<.5||pad)console.log(k,lo[k]+'@'+lo.hz+'/'+lo.n,pad?hi[k]+'@'+hi.hz+'/'+hi.n:'')
     if(lo[k]<-.15||pad&&hi[k]>.32)failures.push(name+' '+k)
   }
 }
 if(flags.includes('strict'))assert.deepEqual(failures,[])
}finally{await browser.close()}
