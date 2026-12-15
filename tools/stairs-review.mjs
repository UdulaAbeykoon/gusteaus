import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {stairZ,going,butte} from '../src/paris/hill.js'
const b=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const pg=await b.newPage({viewport:{width:1024,height:640}})
const dir='checks/'+(process.argv[2]||'escalier')
fs.mkdirSync(dir,{recursive:true})
const errors=[]
pg.on('pageerror',e=>errors.push(e.message))
pg.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,376))})
const tests={asc:[-10,0,-25.043,0,.087],down:[-10,4.08,-40,Math.PI,.119],quay:[20.26,-6.4,-266.789,Math.PI/2,.088],
   hill:[butte.x+4,butte.shoulder,stairZ(1)+going*.5+.536,0,-.09],walk:[-10,0,-25.32,0,.089]}
try{
 await pg.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await pg.waitForFunction(()=>!!window.paris&&document.getElementById('cover').hidden,null,{timeout:42000})
 await pg.evaluate(()=>paris.freeze(true))
 for(const [name,start] of Object.entries(tests)){
    const frames=[]
    const target=name==='down'?227:name==='walk'?198:name==='hill'?157:191
    await pg.evaluate(([x,y,z,yaw,pitch])=>{
       const {run:r,still}=paris
       r.reset({x,y,z,yaw,pitch});r.clock=1
       still(1/60,true)
    },start)
    let startAt=0
    for(const mark of [...[6,11,16,19,22,25,28,31,36,41,52,71,98],target]){
       if(mark<startAt)continue
       const records=await pg.evaluate(([a,b,name])=>{
          const {run:r,engine:e,still}=paris
          const result=[]
          for(let j=a;j<b;j++){
             r.step(1/60,{z:1,walk:name==='walk',sprint:name==='down'});still(1/60)
             const s=e.stats(),{cam,root}=e.subject(),joint=e.rig()
             let through=0,collisions=[]
             const points=[joint.FrontPawL,joint.FrontPawR,joint.BackPawL,joint.BackPawR,joint.Head,joint.Snout,...e.tail()]
             for(const [index,[x,y,z]] of points.entries()){
                const floor=r.support(x,r.pos.y+.193,z).floor
                if(y<floor-.004){through=Math.max(through,floor-y);collisions.push([index,x,y,z,floor])}
             }
             let shade=0
             for(let k=1;k<36;k++){
                const t=k/36,x=r.pos.x+(s.cam[0]-r.pos.x)*t,z=r.pos.z+(s.cam[2]-r.pos.z)*t
                const min=root.position.y-.025
                const floor=r.support(x,r.pos.y+.46,z).floor
                shade=Math.max(shade,floor-(min+(s.cam[1]-min)*t))
             }
             const screen=p=>root.position.clone().fromArray(p).project(cam).toArray()
             result.push({j:j+1,p:{...r.pos},cam:s.cam,arm:s.distance,pitch:root.rotation.x,hips:root.position.toArray(),head:screen(joint.Head),intersect:through,collisions,shade})
          }
          return result
       },[startAt,mark,name])
       frames.push(...records);startAt=mark
       await pg.screenshot({path:dir+'/'+name+'-'+mark+'.jpg',quality:94})
    }
    const biggest=fn=>Math.max(...frames.slice(1).map((q,j)=>Math.abs(fn(q)-fn(frames[j]))))
    const stats={
       headPct:50*biggest(q=>q.head[1]),partMm:1000*biggest(q=>q.hips[1]),cameraMm:1000*biggest(q=>q.cam[1]),pitch:biggest(q=>q.pitch)*180/Math.PI,
       tightest:1000*Math.min(...frames.map(q=>q.arm)),overlap:frames.filter(q=>q.intersect>0).length,through:1000*Math.max(...frames.map(q=>q.intersect)),occluded:frames.filter(q=>q.shade>.009).length
    }
    fs.writeFileSync(dir+'/'+name+'.json',JSON.stringify({stats,frames},null,2))
    console.log(name,Object.entries(stats).map(([k,v])=>k+' '+v.toFixed(2)).join(' '))
    assert.ok(stats.tightest>420)
    assert.equal(stats.overlap,0)
    assert.equal(stats.occluded,0)
    assert.ok(stats.headPct<5&&stats.cameraMm<84)
 }
 assert.deepEqual(errors,[])
}finally{if(errors.length)console.log(errors.slice(0,3));await b.close()}
