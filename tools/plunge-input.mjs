// Replay real pointer taps and verify that only the kitchen effects
// are muffled while the listener is beneath the liquid.
import assert from 'node:assert/strict'
import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import {simmering} from '../src/paris/cuisine/stock.js'
const [id='plunge-input',...flags]=process.argv.slice(2)
const safari=flags.includes('webkit')
const landscape=flags.includes('landscape')
await play(id,async(p,shoot,dir)=>{
 const tap=k=>p.locator('#'+k).tap({timeout:2850})
 const step=(n,shot)=>p.evaluate(n=>{
    const r=paris.run,a=paris.audio()
    for(let k=0;k<n;k++){
       paris.sample(1/60)
       if(k%6===0){
          paris.still(1/60,true);a.update(r)
       }
    }
    paris.still(1/60,true);a.update(r)
    const d=r.broth.dive
    return {in:r.broth.inside?.i,active:!!d?.site,spin:d?.spin,taken:d?.snack?.ate,found:d?.snack?.f.id,
       motion:d?.p,weight:d?.filter,caption:document.getElementById('swing').textContent}
 },n).then(async x=>{if(shot)await shoot(shot,true);return x})
 const audio=()=>p.evaluate(()=>paris.audio().stats())
 await p.keyboard.press('m')
 await p.waitForFunction(()=>paris.audio()?.stats().context==='running')
 await p.evaluate(({base,s})=>{
    paris.run.reset({x:s.x,y:base+s.y+.107,z:s.z,yaw:.013,pitch:.25,facing:2.629})
    paris.run.ground=false
 },{base,s:simmering[4]})
 const a=await step(67,'simmer')
 assert.equal(a.in,4)
 assert.equal(a.caption,'Dive')
 const dry=await audio()
 await tap('swing')
 const b=await step(78,'down')
 assert.equal(b.caption,'Surface')
 assert.equal(b.weight,1)
 await tap('use')
 assert.ok((await step(40,'whirl')).spin>1.)
 await step(31)
 await tap('sample')
 const c=await step(55,'taste')
 assert.ok(c.taken)
 await step(39)
 await p.waitForFunction(()=>paris.audio().stats().lowpass<900)
 const wet=await audio()
 assert.ok(wet.events>=dry.events+4&&wet.strokes>=2&&wet.enabled)
 await tap('swing')
 const e=await step(61,'afloat')
 assert.equal(e.active,false)
 assert.equal(e.in,4)
 await p.waitForFunction(()=>paris.audio().stats().lowpass>16400)
 const top=await audio()
 await tap('swing')
 await step(58)
 await tap('vault')
 const leap=await step(59,'jump')
 assert.equal(leap.active,false)
 assert.equal(leap.in,undefined)
 console.log(id,'pass',dry.lowpass,wet.lowpass,top.lowpass,wet.strokes,'caught',c.found)
},{query:'?test',width:landscape?844:390,height:landscape?390:844,safari,
   options:{hasTouch:true,isMobile:true,deviceScaleFactor:2}})

