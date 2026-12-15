// Reproducible game states along a playable route, never composited against a reference.
import {cordRadius} from '../src/paris/trapeze.js'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const portrait=process.argv.includes('portrait'),vault=process.argv.includes('vault')
const mode=(vault?'vault':'motion')+(portrait?'-p':vault?'-wide':'')
const dir='checks/'+mode
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:portrait?{width:714,height:1253}:{width:1440,height:900}})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,260))})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,256))})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&trace&place=home')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 await p.evaluate(()=>{paris.freeze(true);paris.run.warp('home');paris.run.clock=0;paris.still(.0167,true)})
 const labels=vault?[[0,'home'],[.217,'launch'],[.49,'sprint'],[.96,'pots'],[1.04167,'flowers'],[1.809,'rise'],[1.95,'first'],[2.18,'firstland'],[2.671,'pipe'],[3.022,'edge'],[3.238,'leap'],[3.546,'flume'],[3.75,'crest'],[3.924,'bank'],[4.34,'glide'],[4.62,'ice'],[4.81,'arch'],[4.946,'below'],[5.19,'slide'],[5.511,'runout'],[5.778,'takeoff'],[6.311,'fly'],[6.546,'reach'],[6.616,'bulbs'],[6.73,'approach'],[6.82,'catch'],[6.98,'grasp'],[7.051,'hang'],[7.126,'exit'],[7.20,'release'],[7.4,'loft'],[7.483,'fall'],[7.55,'brass'],[7.683,'dive'],[7.796,'above'],[7.941,'canvas'],[8.1833,'stripe'],[8.31,'ridge'],[8.55,'ledge'],[8.65,'sill'],[8.7,'entry'],[8.766,'glass'],[8.945,'inside'],[9.11,'abovePrep'],[9.399,'landing']]:[[0,'home'],[.7,'sprint'],[1.44,'first'],[2.41,'pipe'],[2.67,'edge'],[2.86,'leap'],[3.117,'flume'],[3.282,'ice'],[3.381,'arch'],[3.503,'below'],[3.72,'slide'],[4.19,'bank'],
 [4.534,'takeoff'],[4.734,'rise'],[4.915,'reach'],[5.083,'bulbs'],[5.441,'approach'],[5.583,'catch'],[5.68,'grasp'],[5.756,'hang'],[5.876,'exit'],[5.933,'release'],
 [6.061,'loft'],[6.18,'fall'],[6.3,'brass'],[6.45,'dive'],[6.594,'above'],[6.79,'canvas'],[6.954,'stripe'],[7.284,'ledge'],[7.41,'sill'],[7.483,'entry'],[7.55,'inside']]
 const outcomes=[],grips=[]
 for(const [t,name] of labels){
   const data=await p.evaluate(([t,vault])=>{
       const r=paris.run
       let samples=[]
       while(r.clock+1/120<t){
          const z=r.pos.z
          if(vault&&r.clock===0)r.jump()
          if(!vault&&(z<73.806&&z>73.221||z<59.621&&z>59.114)&&r.ground)r.jump()
          r.step(1/60,vault?{z:1,vault:true}:{z:1,sprint:true,swing:z<37&&z>20.57})
          {
            paris.still(1/60)
            if(r.rope?.caught){
              // The wrist travels around the wire. Read the actual loaded
              // contact instead of treating the wrist pivot as a fingertip.
              const a=r.rope.a,{root}=paris.engine.subject(),v=root.position.clone()
              const near=s=>{
                 const pad=root.getObjectByName('PadFront'+s),pos=pad.geometry.attributes.position
                 let gap=Infinity,best
                 for(let i=0;i<pos.count;i++){
                    v.fromBufferAttribute(pos,i).applyMatrix4(pad.matrixWorld)
                    const d=Math.hypot(v.y-a.y,v.z-a.z)
                    if(d<gap){gap=d;best=v.toArray()}
                 }
                 return best
              }
              samples.push({angle:r.rope.angle,clock:r.clock,left:near('L'),right:near('R'),y:a.y,z:a.z})
            }
          }
       }
       return {samples,clock:r.clock,position:r.pos,speed:r.speed,surface:r.ground?r.surface:'air',room:r.room,
          angle:r.rope?.caught?r.rope.angle:null,approach:r.rope?.reach,stats:paris.engine.stats(),joints:paris.engine.rig(),tail:paris.engine.tail()}
   },[t,vault])
   if(portrait&&name==='leap')data.rays=await p.evaluate(()=>[[.545,.613],[.493,.617],[.608,.592],[.56,.585],[.57,.628]].map(pt=>paris.engine.pick(...pt)))
   grips.push(...data.samples);delete data.samples
   outcomes.push({name,...data})
   await p.screenshot({path:dir+'/'+name+'.jpg',quality:97})
 }
 const worst=Math.max(...grips.flatMap(o=>[o.left,o.right].map(pos=>Math.abs(Math.hypot(pos[1]-o.y,pos[2]-o.z)-cordRadius))))
 console.log('Grip samples',grips.length,'worst distance from palm to insulation in millimetres',worst*1000)
 console.log(outcomes.map(o=>o.name+' '+(o.angle?.toFixed(3)||o.surface)+' '+o.stats.distance.toFixed(3)).join(' / '))
 fs.writeFileSync(dir+'/poses.json',JSON.stringify({outcomes,grips,worst},null,2))
 assert.equal(outcomes.at(-1).room,'kitchen')
 if(vault)assert.equal(outcomes.at(-1).surface,'prep')
 assert.ok(grips.length>=15&&worst<.00024)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
