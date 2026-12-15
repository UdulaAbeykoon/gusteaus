// Film from the real event handlers, at the game's native fixed time step.
// Files are independently encoded so re-rendering one camera never
// forces another generation of compression on the other shots.
import {play} from '../kitchen-live.mjs'
import {strokes,send} from './actions.mjs'
import {rate,program} from './edit.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const [id,...args]=process.argv.slice(2)
assert(/^[a-zA-Z0-9_-]+$/.test(id))
const opt=(key,fallback)=>args.find(a=>a.startsWith(key+'='))?.slice(key.length+1)??fallback
const vertical=args.includes('tall'),splash=args.includes('splash')
const px=+opt('px','396'),rays=+opt('rays','1'),long=Math.round(px*16/9)
const width=vertical?px:long,height=vertical?long:px,audio=args.includes('sound')
const encode=!args.includes('audioOnly'),master=px>=1080
const extra=args.includes('extra')
const {clips,total}=program(splash,extra)
const selected=opt('only','').split(',').filter(Boolean)
assert(!audio||!selected.length,'Always record the effects in a single pass')
const restore=+opt('restore','0')
assert(!restore||(Number.isInteger(restore)&&restore>0&&restore<1224&&encode&&!audio&&selected.join()==='run'&&!extra))
const eyes=+opt('iris','1')
const closeup=+opt('closeup',String(rays))
assert(Number.isInteger(rays)&&rays>=1&&Number.isInteger(closeup)&&closeup>=1)
const sampleRate=48000
const stats={'width':width,'height':height,rays,closeup,vertical,splash,extra,rate,clips,total}
const started=Date.now()
const elapsed=()=>((Date.now()-started)*.001).toFixed(2)
function stream(path){
 const result=spawn('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-y','-f','image2pipe','-framerate',String(rate),
   '-vcodec','mjpeg','-i','pipe:0','-map_metadata','-1','-an',
   '-vf','scale=iw:ih:in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv:flags=spline+accurate_rnd+full_chroma_int',
   '-c:v','libx264','-crf',master?'12':'14','-preset',master?'fast':'veryfast','-g','120','-threads','5',
   '-pix_fmt',master?'yuv444p10le':'yuv420p','-colorspace','bt709','-color_primaries','bt709',
   '-color_trc','bt709','-movflags','+faststart',path+'.partial.mp4'],{stdio:['pipe','ignore','inherit']})
 const done=once(result,'close')
 let fail
 result.stdin.on('error',e=>{fail=e})
 return {
  async frame(bytes){
   if(fail)throw fail
   if(!result.stdin.write(bytes))await once(result.stdin,'drain')
  },
  async end(success){
   result.stdin.end()
   const [code]=await done
   assert.equal(code,0,'Video encoder stopped')
   if(success)fs.renameSync(path+'.partial.mp4',path+'.mp4')
  }
 }
}
async function startSound(page){
 await page.evaluate(({total,rate,sampleRate})=>{
    const ctx=new OfflineAudioContext(2,(total+30)*sampleRate/rate,sampleRate)
    window.filmClock=0;window.audible=false;window.hits=[]
    Object.defineProperty(ctx,'currentTime',{get:()=>filmClock,configurable:true})
    ctx.resume=ctx.suspend=async()=>{}
    window.AudioContext=function(){return ctx}
    window.ear=ctx
 },{total,rate,sampleRate})
 await page.keyboard.press('m')
 await page.evaluate(()=>{
   const bus=paris.audio(),play=bus.event
   if(!bus?.stats().enabled||bus.stats().orchestra)throw Error('Check sound mix')
   bus.event=(type,data)=>{
     if(window.audible){
       hits.push([Math.round(filmClock*60),type,typeof data==='string'?data:null])
       play(type,data)
     }
   }
 })
}
async function printSound(p,dir){
 const {length,events,state}=await p.evaluate(async()=>{
   const state=paris.audio().stats()
   delete ear.currentTime
   const data=await ear.startRendering()
   window.left=data.getChannelData(0);window.right=data.getChannelData(1)
   return {length:data.length,events:hits,state}
 })
 fs.writeFileSync(dir+'/events.json',JSON.stringify({state,events},null,1))
 const file=fs.openSync(dir+'/stereo.f32','w')
 try{
   for(let i=0;i<length;i+=96000){
      const chunk=await p.evaluate(offset=>{
        const n=Math.min(96000,left.length-offset)
        const a=new Float32Array(n*2)
        for(let j=0;j<n;j++){a[2*j]=left[offset+j];a[2*j+1]=right[offset+j]}
        const bytes=new Uint8Array(a.buffer),strings=[]
        for(let j=0;j<bytes.length;j+=8192)strings.push(String.fromCharCode(...bytes.subarray(j,j+8192)))
        return btoa(strings.join(''))
      },i)
      fs.writeSync(file,Buffer.from(chunk,'base64'))
   }
 }finally{fs.closeSync(file)}
 console.log('Gameplay sound',length,'samples',events.length,'events')
}
async function record(page,dir){
 let warning=''
 const listen=m=>{if(m.type()==='error')warning=m.text().slice(-800)}
 page.on('console',listen);page.on('pageerror',e=>{warning=e.message})
 await page.evaluate(({eyes,rays})=>{
    paris.engine.quality(1);paris.run.clock=0
    window.iris=eyes;window.rays=1
    const {res}=paris.engine.stats()
    if(res[0]!==innerWidth||res[1]!==innerHeight)throw Error('Wrong canvas size '+res)
 },{eyes,rays})
 if(audio)await startSound(page)
 let previous=null,src=0
 const heldKeys=new Set()
 const work=clips.filter(c=>!selected.length||selected.includes(c.label)||restore&&c.label==='aroma')
 assert(work.length)
 for(const clip of work){
   const {label,reel:take,first,last,start,length}=clip
   const {events}=strokes(take)
   if(take!==previous||src>first){
     // A cut can happen in the middle of a held button. Releasing it
     // on the keyboard matters as well as resetting the in-game controls.
     for(const key of heldKeys)await page.keyboard.up(key)
     heldKeys.clear()
     await page.evaluate(()=>{window.audible=false;paris.run.clock=0})
     src=0
   }
   previous=take
   // During recovery, replay the same events and camera history from the
   // start, skipping only the extra lens samples and export of saved frames.
   const skip=restore?(label==='aroma'?length:restore):0
   const writer=encode&&skip<length?stream(dir+'/'+(skip?'tail':label)):null,log=[]
   let complete=false
   console.log('In',label,'source',take,first,last,'time',start/rate,'at',elapsed())
   try{
     const lead=Math.max(0,first-1-(encode?88:1))
     const order=[...new Set([src,Math.max(lead,src),...[...events.keys()].filter(n=>n>=src&&n<last),first-1,first-1+skip,last])].sort((a,b)=>a-b)
     for(let i=0;i<order.length-1;i++){
       const from=order[i],to=order[i+1]
       assert.equal(src,from)
       if(audio)await page.evaluate(({clock,on})=>{window.audible=on;window.filmClock=clock},{clock:(start+Math.max(0,from-first+1))/rate,on:from>=first-1})
       const inputs=events.get(from)||[]
       await send(page,inputs)
       for(const ev of inputs){
          if(ev.type==='down')heldKeys.add(ev.key)
          if(ev.type==='up'||ev.type==='press')heldKeys.delete(ev.key)
       }
       const batch=encode&&from>=first-1+skip?(master?1:4):120
       while(src<to){
         const stop=Math.min(to,src+batch)
         const data=await page.evaluate(({src,stop,first,start,take,lead,rays,closeup,audio,encode,master,skip})=>{
           const {run:r,engine:e}=paris,canvas=document.getElementById('scene')
           const result=[]
           for(let j=src;j<stop;j++){
             const k=j+1,tick=start+k-first,live=k>=first
             window.filmAt={take,k}
             if(audio&&live)window.filmClock=tick/60
             const macro=take==='jump'||take==='bridge'&&k>570&&k<990||take==='cook'&&k>1240
             const emitting=encode&&k>=first+skip
             window.rays=emitting?(macro?closeup:rays):1
             paris.sample(1/60)
             if(j<lead&&k!==stop)continue
             if(encode||k===stop)paris.still(1/60,j<=lead||!encode)
             if(!live)continue
             if(audio)paris.audio().update(r)
             const {cam,root}=e.subject()
             const a=r.interaction,c=r.cooking,b=r.broth,q=r.chef,frame=e.screen(root.position)
             const action=q.mode==='rat'?(a.balance?.kind||a.current?.type||(b.dive?'diving':!r.ground?r.rope?.caught?'grip':'air':r.surface)):c.state
             result.push({tick,k,mode:q.mode,room:r.room,action,chops:c.chops,dots:c.piping?.dots?.length||c.carry?.art?.dots?.length||0,peek:q.cutaway,
               pos:root.position.toArray(),uv:[frame.x,frame.y],camera:cam.position.toArray(),rot:cam.quaternion.toArray(),angle:cam.fov,focus:e.stats().focus,
               pixels:emitting?canvas.toDataURL('image/jpeg',master?1:.984).split(',')[1]:null})
           }
           return result
         },{src,stop,first,start,take,lead,rays,closeup,audio,encode,master,skip})
         if(warning)throw Error(warning)
         for(const f of data){
           if(writer&&f.pixels)await writer.frame(Buffer.from(f.pixels,'base64'))
           delete f.pixels
           log.push(f)
           if(log.length%60===0)console.log('Frame',label,log.length,'of',length,'at',elapsed(),f.action,f.chops)
         }
         src=stop
       }
     }
     assert.equal(log.length,length)
     assert(log.every((r,k)=>r.tick===start+k))
     if(label==='run'){
       for(const kind of ['chute','grip','canvas','taste','slice'])assert(log.some(r=>r.action===kind),kind)
       assert(log.some(r=>r.mode==='lift')&&log.some(r=>r.mode==='cook'&&r.peek))
       assert(log.at(-1).chops>=3)
     }
     if(label==='flame')assert(log.filter(f=>f.action==='flambe').length>=61,'Missing flambé')
     if(label==='stock')assert(log.filter(f=>f.action==='diving').length>=69,'Missed the dive')
     if(label==='heart')assert(log.at(-1).dots>170,'The cream did not pipe')
     if(skip<length)fs.writeFileSync(dir+'/'+label+'.json',JSON.stringify(log,(_,v)=>typeof v==='number'?+v.toFixed(6):v))
     complete=true
   }finally{if(writer)await writer.end(complete)}
   console.log('Out',label,elapsed(),log.at(-1).dots,'cream marks')
 }
 if(audio)await printSound(page,dir)
 if(encode&&clips.every(c=>fs.existsSync(dir+'/'+c.label+'.mp4'))){
   fs.writeFileSync(dir+'/picture.ffconcat','ffconcat version 1.0\n'+clips.map(c=>'file '+c.label+'.mp4\nduration '+(c.length/rate).toFixed(6)+'\n').join(''))
 }
 fs.writeFileSync(dir+'/edit.json',JSON.stringify(stats,null,2))
 console.log('Done',id,elapsed())
}
process.env.PARIS_OUTPUT ||= resolve('checks/reel/cinema.html')
console.log(id,width,'x',height,rays,'samples',total,'frames')
await play('reel/'+id,(p,_,dir)=>record(p,dir),{width,height})
