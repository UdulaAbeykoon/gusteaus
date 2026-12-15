import {play} from './kitchen-live.mjs'
import {flavours} from '../src/paris/cuisine/stations.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const [id='accords-sound',...opts]=process.argv.slice(2)
await play(id,async(p,shot,dir)=>{
 // Record all ordered pairs against a single sample clock. The live
 // pass below also checks the desktop mix and the two score tracks.
 if(opts.includes('all')){
    const rows=[]
    for(const first of flavours.keys())for(const last of flavours.keys())if(first!==last)rows.push({first,last,both:true})
    await p.evaluate(n=>{
       const ctx=new OfflineAudioContext(2,48000*(n+1),48000)
       window.cueTime=0
       Object.defineProperty(ctx,'currentTime',{get:()=>cueTime,configurable:true})
       window.AudioContext=function(){return ctx}
    },rows.length)
    await p.keyboard.press('KeyM')
    const summary=await p.evaluate(async rows=>{
       const sound=paris.audio(),ctx=sound.output.context
       for(const [i,r] of rows.entries()){
          window.cueTime=i+.185
          sound.event('accord',r)
       }
       delete ctx.currentTime
       const out=await ctx.startRendering()
       return rows.map(({first,last},i)=>{
          const offset=Math.round((i+.185)*48000)
          const power=(a,b)=>[0,1].map(ch=>{
             const data=out.getChannelData(ch).subarray(offset+Math.round(a*48000),offset+Math.round(b*48000))
             let sum=0
             for(const x of data)sum+=x*x
             return +(10*Math.log10(sum/data.length)).toFixed(2)
          })
          return {first,last,lead:power(.012,.292),answer:power(.292,.892)}
       })
    },rows)
    fs.writeFileSync(dir+'/all.json',JSON.stringify(summary))
    for(const {first,last,lead,answer} of summary){
       assert.ok(lead[0]>lead[1]+1.6&&answer[1]>answer[0]+1.6,
          'Stereo balance for '+flavours[first].name+' and '+flavours[last].name+' '+lead+' / '+answer)
       assert.ok([...lead,...answer].every(x=>x< -14&&x> -60))
    }
    console.log(summary.length,'ordered pairs, minimum stereo separation (dB)',
       ...['lead','answer'].map(k=>Math.min(...summary.map(x=>Math.abs(x[k][0]-x[k][1]))).toFixed(2)))
    return
 }
 if(opts.includes('music'))await p.keyboard.press('KeyI')
 await p.keyboard.press('KeyM')
 await p.waitForFunction(()=>paris.audio()?.stats().context==='running')
 if(opts.includes('music'))await p.waitForFunction(()=>paris.audio().stats().loaded)
 await p.waitForTimeout(470)
 const log=await p.evaluate(async foods=>{
    const sound=paris.audio(),ctx=sound.output.context,split=ctx.createChannelSplitter(2)
    sound.output.connect(split)
    const channels=[0,1].map(i=>{
       const m=ctx.createAnalyser();m.fftSize=4096
       split.connect(m,i)
       return m
    })
    const samples=new Float32Array(channels[0].fftSize)
    const log=[]
    for(let i=0;i<foods.length;i++){
       const data={first:i,last:(i+1)%foods.length,both:true}
       const time=ctx.currentTime
       sound.event('accord',data)
       const energy=[[0,0],[0,0]],peak=[0,0]
       let n=0
       do{
          for(const [j,m] of channels.entries()){
             m.getFloatTimeDomainData(samples)
             const k=ctx.currentTime-time<.29?0:1
             for(const x of samples){
                energy[k][j]+=x*x;peak[j]=Math.max(peak[j],Math.abs(x))
             }
          }
          n+=samples.length
          await new Promise(r=>setTimeout(r,21))
       }while(ctx.currentTime<time+.927)
       const db=x=>+(20*Math.log10(Math.max(.0000001,x))).toFixed(1)
       log.push({names:[foods[i].name,foods[data.last].name],peak:peak.map(db),balance:energy.map(row=>row.map(x=>db(Math.sqrt(x/n))))})
    }
    return log
 },flavours)
 fs.writeFileSync(dir+'/sound.json',JSON.stringify(log))
 for(const {names,peak,balance} of log){
    console.log(names.join(' & '),peak,...balance)
    for(const v of peak)assert.ok(v<-.41&&v> -58)
    for(const pair of balance)for(const v of pair)assert.ok(v> -64)
    if(!opts.includes('music')){
       assert.ok(balance[0][0]>balance[0][1])
       assert.ok(balance[1][0]<balance[1][1])
    }
 }
},{width:695,height:460,safari:opts.includes('webkit')})

