import {play} from './kitchen-live.mjs'
import assert from 'node:assert/strict'
import {flavours} from '../src/paris/cuisine/stations.js'
await play(process.argv[2]||'bite-test',async p=>{
 await p.keyboard.press('m')
 await p.waitForFunction(()=>paris.audio()?.stats().context==='running')
 await p.evaluate(()=>{
    const a=paris.audio(),ctx=a.output.context,m=ctx.createAnalyser()
    m.fftSize=4096
    a.output.connect(m)
    window.levels=async()=>{
       const before=a.stats()
       const start=ctx.currentTime, samples=new Float32Array(m.fftSize)
       let count=0,sum=0,peak=0
       const stroke=[0,0,0]
       do{
          m.getFloatTimeDomainData(samples)
          const beat=Math.floor((ctx.currentTime-start)/.214)
          for(const v of samples){
             if(beat<3)stroke[beat]=Math.max(stroke[beat],Math.abs(v))
             sum+=v*v;count++;peak=Math.max(peak,Math.abs(v))
          }
          await new Promise(r=>setTimeout(r,19))
       }while(ctx.currentTime-start<.782)
       return [Math.sqrt(sum/count),peak,...stroke].map(x=>Math.round(x*100000)/100000)
    }
 })
 await p.waitForTimeout(480)
 for(const [i,food] of flavours.entries()){
    await p.evaluate(()=>{
       const {run:r}=paris
       r.warp('kitchen')
       for(let i=0;i<17;i++)paris.sample(1/60)
    })
    await p.keyboard.press('e')
    const row=await p.evaluate(async i=>{
       const r=paris.run
       for(let k=0;k<19;k++)paris.sample(1/60)
       const c=r.interaction.current,a=paris.audio()
       if(c?.type!=='taste')throw Error('No tasting pose')
       c.food=i
       const before=a.stats().events
       for(let k=0;k<34;k++)paris.sample(1/60)
       return [a.stats().events-before,c.tasted,...await levels()]
    },i)
    console.log(food.name,...row)
    assert.ok(row[0]===1&&row[1]&&row[2]>.0004&&row[3]<.94)
    assert.ok(row.slice(4).every(v=>v>.0008))
    await p.evaluate(()=>{for(let k=0;k<87;k++)paris.sample(1/60)})
 }
},{width:720,height:540,query:'?test&clean'})
