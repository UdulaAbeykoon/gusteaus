import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import {atBeat} from '../src/paris/house/promenade.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:1152,height:720}})
const errors=[],network=[],steps=[]
p.on('pageerror',e=>errors.push(String(e)))
p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
const press=k=>p.keyboard.press(k)
const wait=t=>p.waitForTimeout(t)
const measure=async label=>{
   const row=await p.evaluate(label=>{
      const audio=paris.audio(), data=window.meter
      const s={...audio.stats(),label,peak:0,rms:0}
      if(data.length){
        s.peak=Math.max(...data.map(a=>a.peak))
        s.rms=Math.sqrt(data.reduce((a,b)=>a+b.rms,0)/data.length)
      }
      data.length=0
      return s
   },label)
   steps.push(row)
   console.log(label,row.context,row.ambient,row.mix.map(v=>v.toFixed(3)),row.rms.toFixed(5),row.peak.toFixed(4),row.steps,row.events)
   assert(!row.error,row.error)
   assert(row.peak<1)
   return row
}
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 assert.equal(await p.evaluate(()=>paris.audio()),null)
 await press('m')
 await p.waitForFunction(()=>paris.audio()?.stats().context==='running')
 await p.evaluate(()=>{
   const out=paris.audio().output, meter=out.context.createAnalyser(), buffer=new Float32Array(4096)
   meter.fftSize=buffer.length
   out.connect(meter);window.meter=[]
   function sample(){
      meter.getFloatTimeDomainData(buffer)
      let peak=0,rms=0
      for(const n of buffer){peak=Math.max(peak,Math.abs(n));rms+=n*n}
      window.meter.push({peak,rms:rms/buffer.length})
      requestAnimationFrame(sample)
   }
   sample()
 })
 // The browser may queue output until the audio device has woken.
 await p.waitForFunction(()=>paris.audio().stats().time>.77&&window.meter.length>=3,null,{timeout:12500})
 const a=await measure('kitchen')
 assert(a.enabled&&!a.orchestra&&a.rms>.00001)
 await press('i')
 await p.waitForFunction(()=>paris.audio().stats().loaded||paris.audio().stats().error)
 await wait(1690)
 const b=await measure('theme')
 assert(b.mix[0]>.95&&b.music>.15&&b.loops[0]===b.loops[1]&&b.loops[0]>99)
 await p.keyboard.down('w')
 await wait(530)
 await p.keyboard.down('Shift')
 await wait(450)
 await press('Space')
 await wait(510)
 await p.keyboard.up('w');await p.keyboard.up('Shift')
 const c=await measure('run')
 assert(c.steps>=2&&c.events>=1&&c.rms>.00035)
 await press('Escape')
 await p.waitForFunction(()=>paris.audio().stats().context==='suspended')
 const stopped=await p.evaluate(()=>paris.audio().stats().time)
 await wait(350)
 const d=await measure('pause')
 assert.equal(stopped,d.time)
 await press('Escape')
 await press('r');await wait(1830)
 const e=await measure('roofs')
 assert(e.mix[1]>.94&&e.mix[0]<.06&&e.ambient==='roof')
 await press('m');await wait(680)
 const f=await measure('music')
 assert(!f.enabled&&f.effects<.01&&f.orchestra&&f.rms>.0002)
 await press('i')
 await p.waitForFunction(()=>paris.audio().stats().context==='suspended')
 await wait(130)
 const h=await measure('disabled')
 assert(!h.orchestra&&!h.enabled)
 await press('k');await press('i');await press('m')
 await wait(1760)
 const j=await measure('return')
 assert(j.plays===1&&j.ambient==='kitchen'&&j.mix[0]>.95&&j.rms>.0002)
 await press('j')
 const cue=async time=>p.evaluate(time=>{paris.run.clock=time},time)
 await cue(atBeat(21))
 await p.waitForFunction(n=>paris.audio().stats().heels>n,j.heels,{timeout:9000})
 const heels=await measure('corridor')
 assert(heels.ambient==='dining'&&heels.rms>.0002)
 await cue(atBeat(32.426))
 await p.waitForFunction(n=>paris.audio().stats().plate>n,heels.plate,{timeout:9000})
 await cue(atBeat(39.439))
 await p.waitForFunction(n=>paris.audio().stats().plate>=n+2,heels.plate,{timeout:9000})
 await wait(565)
 const dish=await measure('cover')
 assert(dish.ambient==='dining'&&dish.rms>.0002)
 assert.deepEqual(network,[])
 assert.deepEqual(errors,[])
}finally{
 fs.mkdirSync('analysis',{recursive:true})
 fs.writeFileSync('analysis/audio-tests.json',JSON.stringify({steps,network,errors},null,2)+'\n')
 await browser.close()
}
