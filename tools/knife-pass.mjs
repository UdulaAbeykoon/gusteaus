// Sweep the whole withdrawal for board contact and measure side clearance
// during the hold. service-review covers live reacting poses against the rat.
// The thin
// cutting tool is instanced. Read its full transforms, including parent
// station rotation, then bound it and the moving hands in counter space.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='checks/counter/detail'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:714,height:1253}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,700))})
const snap=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:97})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?clean&test&trace')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 await p.evaluate(()=>{
   paris.freeze(true)
   const r=paris.run
   r.warp('windowSide');r.clock=0;paris.still(1/60,true)
 })
 const log={poses:[]}
 for(const frame of [6,13,20,23,29,38,48,53,59,63,67,70,73,76,80,85,90,98,106,116,133,147]){
   const q=await p.evaluate(([frame,pick])=>{
       const r=paris.run,engine=paris.engine
       let gap=Infinity,off=0
       while(r.clock+.5/60<frame/60){
         r.step(1/60,{z:1})
         paris.still(1/60)
         if(!r.ground)off++
         gap=Math.min(gap,engine.stats().distance)
       }
       const hits=[]
       if(frame===23&&pick)for(const v of [.13,.244,.325,.394,.421])for(const u of [.05,.135,.241]){
          const hit=engine.pick(u,v)[0]
          hits.push([u,v,hit?.name,hit?.geometry,hit?.point])
       }
       const {cam,root}=engine.subject()
       const wp=(x,y,z)=>root.position.clone().set(x,y+16.14,z).project(cam).toArray().slice(0,2).map((a,i)=>Math.round((1+(i?-a:a))*500)/10)
       return {frame,off,gap,x:r.pos.x,y:r.pos.y,z:r.pos.z,surface:r.surface,hits,eyes:wp(-1.375,1.56,-5.756),tip:wp(-3.79,.983,-6.104)}
   },[frame,process.argv.includes('pick')])
   log.poses.push(q)
   await snap('f'+frame)
 }
 const stats=await p.evaluate(()=>{
    const {root}=paris.engine.subject(),r=paris.run
    let scene=root
    while(scene.parent)scene=scene.parent
    const commis=scene.getObjectByName('Commis')
    const tool=scene.getObjectByName('Ciboulette')
    const props=[tool,commis.getObjectByName('LeftHand'),commis.getObjectByName('RightHand')]
    const limits=props.map(()=>({z:Infinity,y:Infinity,x:0}))
    const point=root.position.clone(),matrix=tool.matrix.clone()
    const sections=props.map(part=>{
       const out=[]
       part.traverse(o=>{
          if(!o.isMesh||o.geometry.isInstancedBufferGeometry)return
          const vertices=o.geometry.attributes.position
          const a=new Float32Array(vertices.count*3)
          for(let i=0;i<vertices.count;i++)point.fromBufferAttribute(vertices,i).toArray(a,i*3)
          out.push({o,a})
       })
       return out
    })
    const bound=(group,rec,clearance=false)=>{
       for(const {o,a} of group){
          for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
             if(o.isInstancedMesh){o.getMatrixAt(j,matrix);matrix.premultiply(o.matrixWorld)}
             else matrix.copy(o.matrixWorld)
             const e=matrix.elements
             for(let i=0;i<a.length;i+=3){
                const u=a[i],v=a[i+1],w=a[i+2]
                const z=e[2]*u+e[6]*v+e[10]*w+e[14]
                const y=e[1]*u+e[5]*v+e[9]*w+e[13]
                if(y<rec.y)rec.y=y
                if(clearance?z>rec.z:z<rec.z){
                   rec.z=z;rec.x=e[0]*u+e[4]*v+e[8]*w+e[12]
                }
             }
          }
       }
    }
    const floor=16.14+.939+.028
    let samples=0,reach=0
    for(let j=0;j<1440;j++){
       const hold=j%2?1:.5+.5*Math.sin(j*2.4)
       const poses=paris.engine.staffPose(j/120,{hold,look:1,turn:Math.sin(j*.139),nod:.648})
       reach=Math.max(reach,poses[6].error,poses[7].error)
       tool.parent.updateWorldMatrix(true,true)
       sections.forEach((s,i)=>{
          const z=limits[i].z
          bound(s,limits[i])
          if(hold<1)limits[i].z=z
       });samples++
    }
    r.warp('windowSide');r.clock=0;paris.still(1/60,true)
    const geometry=[]
    root.traverse(o=>{
       if(!o.isMesh||o.geometry.isInstancedBufferGeometry||o.name.startsWith('Groom')||o.material.name==='Whisker')return
       const vertices=o.geometry.attributes.position
       const a=new Float32Array(vertices.count*3)
       for(let i=0;i<vertices.count;i++)point.fromBufferAttribute(vertices,i).toArray(a,i*3)
       geometry.push({o,a})
    })
    const rim={z:-Infinity,y:Infinity,x:0}
    for(let i=0;i<95;i++){
       r.step(1/60,{z:1});paris.still(1/60)
       if(r.pos.x< -4.325)continue
       root.updateWorldMatrix(true,true)
       bound(geometry,rim,true)
    }
    return {samples,wristErrorMm:reach*1000,vertices:sections.map(s=>s.reduce((n,g)=>n+g.a.length/3,0)),limits,rim,boardGapMm:limits.map(q=>1e3*(q.y-floor)),gapMm:limits.map(q=>1e3*(q.z-rim.z))}
 })
 log.stats=stats
 writeFileSync(dir+'/positions.json',JSON.stringify(log,null,2))
 console.log('Clearance',stats)
 for(const p of log.poses)if(p.off||p.hits.length)console.log(p.frame,p.off,p.hits.map(h=>[h[0],h[1],h[2],h[4]?.map(x=>+x.toFixed(2))]))
 assert.ok(stats.vertices.every(n=>n>0))
 assert.ok(stats.wristErrorMm<.2)
 assert.ok(stats.gapMm.every(n=>n>7))
 assert.ok(stats.boardGapMm.every(n=>n>-.5))
 assert.deepEqual(errors,[])
}finally{if(errors.length)console.log(errors.slice(0,2));await browser.close()}
