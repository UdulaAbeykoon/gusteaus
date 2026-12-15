import fs from 'node:fs'
import assert from 'node:assert/strict'
import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import {simmering} from '../src/paris/cuisine/stock.js'

const [id='stove',...flags]=process.argv.slice(2)
const tall=flags.includes('portrait')
await play(id,async(p,shoot,dir)=>{
 const data=await p.evaluate(async({base,s,dive})=>{
    const {run:r,engine:e}=paris
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    r.reset({x:s.x,y:base+s.y+.072,z:s.z,yaw:.476,pitch:.245,facing:3.52})
    r.ground=false
    paris.freeze(false)
    let t=await frame(),start=t
    const commands=[],rows=[],phases={}
    for(const [label,ms] of [['startup',1860],['bob',2090],['splash',4317],...(dive?[['dip',5493]]:[])]){
       const begin=t,points=[],clock=r.clock
       let next=r.clock
       while(t<begin+ms){
          const {calls,tris,res}=e.stats()
          if(label==='splash'&&r.clock>=next){
             if(r.interaction.use(r))commands.push(t-start)
             next=r.clock+.723
          }
          if(label==='dip'&&r.clock>=next){
             const pressed=Math.floor((r.clock-clock)/2.21)%2===0
             window.dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{code:'KeyX'}))
             next=r.clock+2.218
          }
          const future=await frame()
          const age=r.clock-r.broth.pans[s.i].splash
          points.push(future-t)
          rows.push([label,future-start,future-t,calls,tris,res[0],res[1],age])
          t=future
       }
       const q=f=>+points[Math.floor(f*(points.length-1))].toFixed(1)
       points.sort((a,b)=>a-b)
       phases[label]={fps:+(points.length*1000/(t-begin)).toFixed(1),p50:q(.5),p90:q(.9),p99:q(.99),peak:q(1),clockRate:+((r.clock-clock)*1000/(t-begin)).toFixed(3),final:e.stats().res}
    }
    paris.freeze(true)
    return {pan:r.broth.inside?.i,phases,rows,commands}
 },{base,s:simmering[0],dive:flags.includes('dive')})
 fs.writeFileSync(dir+'/timing.json',JSON.stringify(data))
 console.log(JSON.stringify(data.phases))
 assert.equal(data.pan,0)
 assert.ok(data.commands.length>1)
 await shoot('finish',true)
},{width:tall?420:1440,height:tall?839:900,options:{deviceScaleFactor:flags.includes('wide')?2:1},safari:flags.includes('webkit'),query:'?test'})

