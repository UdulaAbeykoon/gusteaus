// Play an actual service in wall time, including the change in acoustic
// perspective entering / leaving the lining. Sample the master after dynamics.
import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import {covers} from '../src/paris/cuisine/tableside.js'
import {passBell} from '../src/paris/cuisine/stations.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const [id='heard',...args]=process.argv.slice(2)
await play(id,async(p,shoot,dir)=>{
 await p.evaluate(({base,passBell})=>{
    const {run:r}=paris
    r.warp('kitchen')
    r.clock=0
    r.chef.board(r)
    for(let i=0;i<176;i++)paris.sample(1/60)
    Object.assign(r.chef,passBell.stand);r.chef.place(r.chef)
    Object.assign(r.pos,{x:r.chef.x,y:base+1.834,z:r.chef.z})
    paris.still(1/60,true)
 },{base,passBell})
 await p.keyboard.press('m')
 await p.evaluate(()=>paris.freeze(false))
 await p.waitForFunction(()=>paris.audio()?.stats().context==='running'&&paris.audio().stats().time>.31)
 await p.evaluate(()=>{
    const a=paris.audio()
    const m=a.output.context.createAnalyser(),data=new Float32Array(2048)
    a.output.connect(m);m.fftSize=data.length
    window.hits=[]
    function meter(){
       const c=paris.run.cooking
       const {time,lowpass,ambient,deliverySteps,pickups,settings,spoons,sips,reactions}=a.stats()
       m.getFloatTimeDomainData(data)
       let peak=0,rms=0
       for(const n of data){peak=Math.max(Math.abs(n),peak);rms+=n*n}
       hits.push({time,q:c.orders.q,view:c.following?.view||'kitchen',lowpass,ambient,deliverySteps,pickups,settings,spoons,sips,reactions,peak,rms:Math.sqrt(rms/data.length)})
       requestAnimationFrame(meter)
    }
    meter()
 })
 await p.keyboard.press('q')
 await p.waitForFunction(()=>paris.run.chef.cutaway>.99&&paris.audio().stats().lowpass<3900)
 await p.evaluate(site=>{
    const r=paris.run,c=r.cooking
    c.last={type:'meal',title:'Tomate',types:[1],spice:2,at:r.clock}
    c.orders.send(c.last,site)
 },covers.find(s=>args.includes(s.guest)))
 await p.keyboard.press('e')
 await p.waitForFunction(()=>paris.run.cooking.following?.view==='pass')
 await p.waitForFunction(()=>paris.run.cooking.following?.view==='friends',null,{timeout:72000})
 await p.waitForFunction(()=>!paris.run.cooking.following&&paris.audio().stats().lowpass<3900)
 await p.keyboard.press('q')
 await p.waitForFunction(()=>paris.run.chef.cutaway<.01&&paris.audio().stats().lowpass>16700)
 await p.keyboard.press('m')
 const rows=await p.evaluate(()=>hits)
 fs.writeFileSync(dir+'/levels.json',JSON.stringify(rows))
 assert.ok(rows.length>260)
 assert.ok(rows.every(r=>r.peak<1&&Number.isFinite(r.rms)))
 const last=rows.at(-1)
 console.log('peak',Math.max(...rows.map(a=>a.peak)),'steps',last.deliverySteps,'samples',rows.length)
 for(const key of ['pickups','settings','spoons','sips','reactions'])assert.equal(last[key],1,key)
 assert.ok(last.deliverySteps>22)
 for(const v of ['pass','aisle','table','bowl','taste','friends']){
    const a=rows.filter(r=>r.view===v)
    const hall=a.filter(r=>r.ambient==='dining').length
    const rms=Math.sqrt(a.reduce((q,r)=>q+r.rms*r.rms,0)/a.length)
    console.log(v,a.length,hall,rms.toFixed(6))
    assert.ok(a.length&&rms>.000085)
    if(v==='pass')assert.ok(hall<.25*a.length)
    else if(v!=='aisle')assert.ok(hall>.8*a.length)
 }
 assert.equal(last.ambient,'kitchen')
},{width:1152,height:720,safari:args.includes('webkit')})

