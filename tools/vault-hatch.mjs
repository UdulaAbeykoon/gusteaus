// Sample the body, the flexible tail and the boom as they pass the upper
// opening. This complements the low-speed, two-way draught-screen check.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {base,hatch,depth} from '../src/paris/house/layout.js'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const tally=[],errors=[]
try{
 for(const portrait of [false,true]){
    const p=await browser.newPage({viewport:portrait?{width:714,height:1253}:{width:1440,height:900}})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))})
    await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&place=home')
    await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:63000})
    const cases=await p.evaluate(({base,hatch,depth,portrait})=>{
       const {run:r,engine:e}=paris,{root,cam}=e.subject(),u=root.position.clone()
       const solid=[]
       root.traverse(o=>{
          if(!o.isMesh||o.isInstancedMesh||o.geometry.isInstancedBufferGeometry||o.name.startsWith('Groom'))return
          solid.push(o)
       })
       const shape=hatch
       // Top of each snowdrift is bounded by a conservative envelope.
       // The bow, garland and pot extend a little beyond the jambs.
       const bounds=[
          ['apron',-1.12,1.12,0,.54,depth-.053,depth+shape.lip+.062],
          ['stool',-1.14,1.14,.282,shape.edge+.077,shape.z-.149,shape.z+.187],
          ['frame',shape.half,.821,.57,2.3,depth-.101,depth+.104],
          ['frame',-.82,-shape.half,.57,2.3,depth-.101,depth+.098],
          ['header',-.473,.473,shape.head,2.8,depth-.087,depth+.083],
          ['needles',-.489,-.173,.706,1.932,depth+.033,depth+.217],
          ['pot',.222,.495,.66,.947,depth-.012,depth+.248]
       ]
       const gap=(x,y,z,o)=>Math.max(o[1]-x,x-o[2],o[3]-y,y-o[4],o[5]-z,z-o[6])
       const checks=[]
       paris.freeze(true)
       for(const [rate,delay] of [[24,.7],[30,.27],[45,.03],[60,0],[93,.7],[120,.13],[144,.99]]){
          const dt=1/rate,start=Math.round(rate*delay)
          r.warp('home');r.clock=0;paris.still(dt,true)
          const row={rate,portrait,delay,poses:0,lens:3,closest:3}
          for(let i=0;i<rate*11;i++){
             if(i===start)r.jump()
             r.step(dt,{z:1,vault:i>=start})
             if(r.pos.z>10.1)continue
             paris.still(dt)
             if(r.pos.z<4.7)break
             if(r.pos.z>7.824)continue
             row.poses++
             const eye=cam.position
             for(const o of bounds){
                const d=gap(eye.x,eye.y-base,eye.z,o)
                if(row.lens>d){row.lens=d;row.obstacle=o[0]}
             }
             if(r.pos.z<6.32)continue
             for(const o of solid){
               if(!o.visible)continue
               const a=o.geometry.attributes.position
               for(let k=0;k<a.count;k++){
                 u.fromBufferAttribute(a,k)
                 if(o.userData.deform)o.userData.deform(u)
                 u.applyMatrix4(o.matrixWorld)
                 for(const box of bounds){
                    const d=gap(u.x,u.y-base,u.z,box)
                    if(d<row.closest){row.closest=d;row.part=o.name||o.parent.name;row.at=box[0];row.point=u.toArray()}
                 }
               }
             }
          }
          checks.push(row)
       }
       return checks
    },{base,hatch,depth,portrait})
    tally.push(...cases)
    await p.close()
 }
 fs.mkdirSync('checks/hatch',{recursive:true})
 fs.writeFileSync('checks/hatch/vault.json',JSON.stringify(tally,null,2))
 console.log(tally.length,'cases',tally.reduce((n,t)=>n+t.poses,0),'views')
 for(const k of ['closest','lens']){
    const z=tally.sort((a,b)=>a[k]-b[k])[0]
    console.log(k,(z[k]*1000).toFixed(2),'mm',z.portrait?'portrait':'wide',z.rate,k==='lens'?z.obstacle:z.part+' at '+z.at)
 }
 assert.deepEqual(errors,[])
 for(const t of tally)assert.ok(t.poses>4&&t.lens>.021&&t.closest>.0001,JSON.stringify(t))
}finally{await browser.close()}
