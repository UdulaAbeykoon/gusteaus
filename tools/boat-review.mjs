import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='checks/boat'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[],stats={}
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,700))})
const snap=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:96})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?clean&test')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:42000})
 await p.evaluate(()=>paris.freeze(true))
 for(const [size,viewport] of Object.entries({wide:{width:1440,height:900},narrow:{width:714,height:1253}})){
   await p.setViewportSize(viewport)
   await p.keyboard.press('2')
   let boat=await p.evaluate(()=>{
      paris.engine.resize()
      const {run:r,engine:e,still}=paris
      r.step(1/60);still(1/60,true)
      return {x:r.pos.x,y:r.pos.y,z:r.pos.z,surface:r.surface}
   })
   assert.equal(boat.surface,'deck')
   await snap(size+'-bow')
   for(let route=0;route<=5;route++){
      const stations=route===0?[10,47,83,125,202,249,283]:route===1?[3,21,50,73,95]:route<=3?[6,13,59,122,161,171]:[7,16,36,61,72,83]
      const full=[]
      await p.evaluate(route=>{
         const {run:r,map,still}=paris
         if(route===1)r.reset({x:46.591,y:-6.4,z:-274.431,yaw:0,pitch:.12})
         if(route>1){
            const b=map.ship.lines[route>3?1:0],s=route%2?-1:1
            const x=s>0?b.x:b.endX,z=s>0?b.z:b.endZ
            const y=s>0?b.top:r.support(x,-5.763,z).floor
            r.reset({x,y,z,yaw:Math.atan2(b.ux*s,-b.uz*s),pitch:.164})
         }
         still(1/60,true)
      },route)
      let j=0
      for(const last of stations){
         const results=await p.evaluate(([a,b])=>{
            const {run:r,engine:e,still}=paris
            let clear=10,bad=0,kind=new Set()
            for(let i=a;i<b;i++){
               r.step(1/60,{z:1});still(1/60)
               const s=e.stats()
               if(!r.ground||!s.visible||r.walling||!Number.isFinite(s.focus))bad++
               clear=Math.min(clear,s.distance)
               kind.add(r.surface)
            }
            return {from:a,to:b,at:{...r.pos},clear,bad,kind:[...kind]}
         },[j,last])
         full.push(results);j=last
         await snap(size+'-'+route+'-'+last)
      }
      stats[size+'-'+route]=full
      const kinds=[...new Set(full.flatMap(q=>q.kind))],bad=full.reduce((n,q)=>n+q.bad,0)
      console.log(size,route,kinds.join('/'),Math.min(...full.map(q=>q.clear)).toFixed(3),bad)
      assert.equal(bad,0)
      if(!route)assert.deepEqual(kinds,['deck'])
      if(route===1)assert.deepEqual(kinds,['quay','gangway','deck'])
      if(route>1)assert.deepEqual(kinds,route%2?['cleat','line','bollard']:['bollard','line','cleat'])
   }
   await p.keyboard.press('K')
 }
 assert.deepEqual(errors,[])
}finally{
 writeFileSync(dir+'/positions.json',JSON.stringify(stats,null,2))
 if(errors.length)console.log(errors.slice(0,2))
 await browser.close()
}
