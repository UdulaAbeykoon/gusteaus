// A repeatable playthrough of the offline build. All cuts use the same
// K / L bookmarks and the same keys and mouse input as a normal session.
// Advance input at 60 Hz independently of readback or encoding latency.
import fs from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {play} from './kitchen-live.mjs'
const [id='restaurant-film',...opts]=process.argv.slice(2)
const encode=opts.includes('encode'),sound=encode||opts.includes('audio')
const fps=opts.includes('60')?60:30,step=60/fps,quick=!encode&&!opts.includes('live')
const width=opts.includes('small')?960:encode?1920:1024
const height=width*9/16,rate=48000
const classic=opts.includes('classic')
const scene=[],time=()=>scene.reduce((s,o)=>s+(o.keep?o.n:0),0)
const key=(key,action='press')=>scene.push({key,action})
const press=(...keys)=>keys.forEach(k=>key(k))
const down=(...keys)=>keys.forEach(k=>key(k,'down'))
const up=(...keys)=>keys.forEach(k=>key(k,'up'))
const film=(n,name='')=>scene.push({n,name,keep:true})
const cut=(n=0)=>scene.push({n,keep:false})
// The artist's gesture is specified in bowl space to keep the drawing
// the same size on a phone or at 1080p. Actual mouse events do the work.
const pointer=(action,x,z)=>scene.push({pointer:action,x,z,n:0,keep:true})
function rosette(){
   down('e');film(37,'season');up('e')
   film(39,'scoop');film(38,'swirl');film(40,'china');film(34,'dress');film(17,'chinaReady')
   const n=80
   for(let i=0;i<=n;i++){
      const t=i/n*2*Math.PI
      const x=.056*Math.sin(t)**3
      const z=-.0034*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))-.009
      pointer(i?'move':'down',x,z)
      film(i?2:7,[15,40,58,78].includes(i)?'drizzle'+i:'')
   }
   pointer('up');film(8)
   for(const [x,z] of [[-.059,.046],[-.046,.053],[-.032,.059]]){
      pointer('down',x,z);film(5);pointer('up');film(6)
   }
   film(39,'heart')
   press('e');film(34,'withdraw');film(37,'dish')
}

// Tasting, a collision and the two worktops.
press('k');cut(9);film(48,'counter')
press('e');film(31,'pick');film(30,'tomato');film(34,'eyes');film(30,'delight')
if(!classic){
   press('e');film(40,'green');down('x')
   film(38,'duet');film(44,'fragrance');film(49,'accord');up('x')
   film(29,'savour')
}
down('a');film(52,'approach');up('a');film(19,'bottles')
press('e');film(25,'push');film(19,'fall');film(26,'bounce');film(39,'spill');film(24,'wine')
cut();press('k');down('d');cut(83);up('d');cut(16)
press('q');film(43,'ask');film(36,'colette');film(39,'guard')
down('e');film(15,'mushroom');film(52,'slices');film(47,'cut');up('e');film(43,'offered')

// Skinner and Horst at the long window counter.
cut();press('l');down('w');cut(69);up('w');cut(25)
down('e');film(33,'sprig');film(22,'grip')
down('a');film(36,'pull');up('a')
down('d');film(46,'skinner');up('d')
film(42,'yield');film(34,'chives');up('e')
cut();press('k','l');down('w');cut(167);up('w');cut(20)
press('e');cut(60);press('e');film(21,'splash');film(22,'ladle')
press('e');film(47,'lower');film(34,'lift');film(33,'horst')
press('q');film(40,'drink');film(35,'sip')

// Sprint off the board and jump into the deep stockpot.
cut();press('k');down('Shift','w','a');cut(63)
up('a');down('Space');film(26,'leap');film(10,'air')
up('Shift','w','Space');film(25,'soup');film(14,'surface')
press('x');down('s','a');film(36,'dive');up('a');film(35,'under');up('s')
press('e');film(37,'swim');film(29,'deep')
press('q');film(31,'catch');film(33,'snack')
press('x');film(28,'rise');film(29,'afloat')

// A continuous play from a fresh kitchen to the table. The chef is
// controlled by the same key events while the lining is open.
cut();press('k');cut(14);down('Enter')
film(23,'jump');film(25,'caught');film(25,'palm');film(30,'hello')
down('w');film(35,'nuzzle');film(26,'touch');up('w')
press('e');film(17,'squeak');film(27,'answer');up('Enter')
film(15,'raise');film(26,'climb');film(29,'toque');film(78,'aboard')
press('q');film(43,'inside')
down('a');film(24,'left');up('a');down('d');film(24,'right');up('d')
film(25,'stop');press('q');film(36,'wide')
press('e');film(37,'board');press('d');film(12,'choose')
down('e');film(20,'first');film(47,'chop');film(58,'last')
film(29,'sweep');film(34,'catching');film(46,'bowl');up('e')
down('w','a');film(30,'walk');film(27,'range');up('a')
film(25,'turn');up('w');film(17,'stove')
down('e');film(35,'tip');film(26,'pour');film(42,'spoon')
film(56,'stir');film(60,'simmer');film(41,'ready');up('e')
film(16);press('d');film(16,'cream');press('x')
film(31,'sample');film(42,'garnish');film(46,'cool')
film(53,'lips');film(52,'smile');film(34,'nod');film(77,'return')
if(classic){
   press('e');film(37,'season');film(39,'scoop');film(38,'swirl');film(61,'dish')
}else rosette()
down('a');film(45,'carry');film(78,'pass');film(71,'doors');film(97,'carpet');film(126,'hall')
up('a');film(13,'guest');press('e')
film(42,'present');film(40,'place');film(33,'linen');film(48,'thanks')
film(57,'wait');film(62,'diner');film(39,'spoonful');film(47,'bite')
film(56,'enjoy');film(66,'reply');film(58,'friends')

function video(dir){
 const path=dir+'/picture.mp4'
 const v=spawn('ffmpeg',['-loglevel','error','-nostdin','-y','-f','image2pipe','-framerate',String(fps),
    '-vcodec','mjpeg','-i','pipe:0','-vf','scale=iw:ih:out_color_matrix=bt709:out_range=tv',
    '-c:v','libx264','-crf','15','-preset','veryfast','-pix_fmt','yuv420p','-colorspace','bt709',
    '-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',path],{stdio:['pipe','ignore','inherit']})
 const finished=once(v,'close')
 return {
    async frame(buffer){
       if(!v.stdin.write(buffer))await once(v.stdin,'drain')
    },
    async end(){
       v.stdin.end()
       const [code]=await finished
       assert.equal(code,0,'Unsuccessful capture')
    }
 }
}

// Schedule the actual soundscape and its two score channels against the
// recorded frame clock. Keep resource loading outside that clock.
async function startSound(p,frames){
 await p.evaluate(({frames,rate})=>{
    const ctx=new OfflineAudioContext(2,Math.ceil(frames*rate/60),rate)
    window.filmClock=0
    Object.defineProperty(ctx,'currentTime',{get:()=>filmClock,configurable:true})
    window.AudioContext=function(){return ctx}
    window.ear=ctx
 },{frames,rate})
 await p.keyboard.press('m');await p.keyboard.press('i')
 await p.waitForFunction(()=>paris.audio()?.stats().loaded,null,{timeout:12000})
}
async function printSound(p,dir,seconds){
 console.log('Sound',await p.evaluate(()=>paris.audio().stats()))
 const length=await p.evaluate(async()=>{
    delete ear.currentTime
    const data=await ear.startRendering()
    window.left=data.getChannelData(0);window.right=data.getChannelData(1)
    return data.length
 })
 const path=dir+'/stereo.f32',file=fs.openSync(path,'w')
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
 const input=['-f','f32le','-ar',String(rate),'-ac','2','-i',path]
 const fade='volume=9.5dB,afade=t=in:d=0.36,afade=t=out:st='+(seconds-1.7)+':d=1.7'
 execFileSync('ffmpeg',['-loglevel','error','-y',...(encode?['-i',dir+'/picture.mp4']:[]),...input,
   '-af',fade,'-c:a','aac','-b:a','256k',...(encode?['-c:v','copy','-shortest']:[]),
   '-movflags','+faststart',dir+(encode?'/Restaurant.mp4':'/sfx.m4a')],{stdio:'inherit'})
}

await play(id,async(p,shoot,dir)=>{
 const total=time(),log=[],checks=[]
 console.log('Capturing',id,width,height,fps,+(total/60).toFixed(2),'seconds')
 const writer=encode?video(dir):null
 await p.evaluate(()=>{
    paris.run.clock=0
    paris.engine.quality(1)
    const a=paris.engine.stats()
    if(a.res[0]!==innerWidth||a.res[1]!==innerHeight)throw Error('Unexpected resolution '+a.res)
 })
 if(sound)await startSound(p,total)
 let saved=0,active=true
 try{
    for(const [index,s] of scene.entries()){
       const on=s.key?scene.slice(index+1).find(o=>!o.key)?.keep:s.keep
       if(active!==on){
          active=on
          if(sound)await p.evaluate(on=>paris.audio().set(on,true,false),active)
       }
       if(s.key){await p.keyboard[s.action](s.key);continue}
       if(s.pointer){
          if(s.pointer==='up')await p.mouse.up()
          else{
             const pos=await p.evaluate(({x,z})=>{
                const {run:r,engine:e}=paris,b=e.crew.tools.platter.bowl
                if(!r.cooking.piping)throw Error('The bowl is not ready to decorate')
                const point=e.screen(b.localToWorld(b.position.clone().set(x,.071,z)))
                return [innerWidth*point.x,innerHeight*point.y]
             },s)
             await p.mouse.move(...pos)
             if(s.pointer==='down')await p.mouse.down()
          }
          continue
       }
       if(!active){
          await p.evaluate(n=>{
             for(let i=0;i<n;i++)paris.sample(1/60)
             paris.still(1/60,true)
          },s.n)
          continue
       }
       const stride=encode?step:180
       for(let i=0;i<s.n;i+=stride){
          const n=Math.min(stride,s.n-i)
          const frame=await p.evaluate(({n,saved,sound,encode,quick,step})=>{
             let emit=false
             for(let j=0;j<n;j++){
                const tick=saved+j
                if(sound)window.filmClock=tick/60
                paris.sample(1/60)
                if(tick%step===0){
                   if(!quick)paris.still(step/60)
                   if(sound)paris.audio().update(paris.run)
                   emit=true
                }
             }
             if(quick)paris.still(step/60,true)
             if(encode&&emit)return document.getElementById('scene').toDataURL('image/jpeg',.987).split(',')[1]
          },{n,saved,sound,encode,quick,step})
          if(frame)await writer.frame(Buffer.from(frame,'base64'))
          saved+=n
       }
       if(!s.name)continue
       const row=await p.evaluate(()=>{
          const {run:r}=paris,q=r.chef,h=r.interaction,c=r.cooking,b=r.broth
          return {age:r.clock,x:r.pos.x,z:r.pos.z,who:q.mode,hold:q.visit?.hold,inside:q.cutaway,prompt:h.prompt?.label,
             type:h.current?.type,ride:h.balance?.kind,marks:h.dynamics.puddles.length,stock:b.inside?.i,
             pair:h.current?.notes?.both,glow:h.current?.notes?.glow,dots:(c.carry||c.last)?.art?.dots.length,
             caught:b.dive?.snack?.ate,dive:b.dive?.p,room:r.room,cuts:h.mushrooms.cuts,
             state:c.state,food:c.carry?.title||c.last?.title,spice:c.carry?.spice??c.last?.spice,
             serving:c.count,served:!!c.last&&c.orders.atSeat('judge')?.served===c.last}
       })
       log.push({frame:saved,id:s.name,...row})
       if(!encode||opts.includes('proof'))await shoot(s.name)
       if(['duet','heart','wine','offered','chives','sip','snack','hello','inside','bowl','ready','smile','dish','hall','friends'].includes(s.name)){
          console.log((saved/60).toFixed(1),s.name,row.who,row.state,row.type||row.ride||row.prompt||row.food||'')
       }
       fs.writeFileSync(dir+'/take.json',JSON.stringify(log,null,1))
    }
 }finally{
    if(writer)await writer.end()
 }
 assert.equal(total,saved)
 if(sound)await printSound(p,dir,saved/60)
 const at=k=>log.find(o=>o.id===k)
 const confirm=(k,seen)=>{if(!seen)checks.push(at(k))}
 confirm('tomato',at('tomato').type==='taste')
 if(!classic){
    confirm('duet',at('duet').pair&&at('duet').glow>.8)
    confirm('heart',at('heart').state==='pipe'&&at('heart').dots>202)
    confirm('friends',at('friends').dots===at('heart').dots)
 }
 confirm('wine',at('wine').marks>0)
 confirm('offered',at('offered').cuts===4)
 confirm('skinner',at('skinner').ride==='chives')
 confirm('horst',at('horst').ride==='ladle')
 confirm('snack',at('snack').caught)
 confirm('hello',at('hello').hold)
 confirm('inside',at('inside').inside>.99)
 confirm('wide',at('wide').inside===0)
 confirm('chop',at('chop').state==='slice')
 confirm('stir',at('stir').state==='stir')
 confirm('smile',at('smile').state==='sample')
 confirm('dish',at('dish').food==='Tomato velouté'&&at('dish').spice===1)
 confirm('friends',at('friends').served&&at('friends').serving===1)
 assert.equal(checks.length,0,JSON.stringify(checks))
 console.log('Verified through the last bite')
},{width,height,query:'?test&clean'})
