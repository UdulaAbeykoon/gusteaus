// Cut the existing vertical camera on exact source frames. Avoid a second
// delivery encode by decoding the 10-bit run just once in presentation order.
import {shortCut} from './edit.mjs'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [race='portrait',spice='stunt',name='sprint',...args]=process.argv.slice(2)
const root='checks/reel/'
const read=(dir,file)=>JSON.parse(fs.readFileSync(root+dir+'/'+file+'.json','utf8'))
const {width,height,vertical,rate}=read(race,'edit')
const b=read(spice,'edit')
assert(vertical&&b.vertical&&b.width===width&&b.height===height&&b.extra)
const dir=root+name
fs.mkdirSync(dir,{recursive:true})
const {total,clips}=shortCut()
const full=width===1440
const large=full&&args.includes('large')
const small=full&&!large
const w=small?1080:width,h=small?1920:height
const plan={width:w,height:h,vertical,rate,clips,total}
fs.writeFileSync(dir+'/edit.json',JSON.stringify(plan,null,2))
for(const clip of clips){
 const frames=read(clip.reel==='run'?race:spice,clip.reel)
 const use=frames.slice(clip.offset,clip.offset+clip.length)
 assert.equal(use[0].k,clip.first);assert.equal(use.at(-1).k,clip.last)
 const log=use.map((row,i)=>({...row,tick:clip.start+i}))
 fs.writeFileSync(dir+'/'+clip.label+'.json',JSON.stringify(log))
}
const select=clips.filter(c=>c.reel==='run').map(c=>'between(n,'+c.offset+','+(c.offset+c.length-1)+')').join('+')
const target=large?'Demo/Paris-Quick-Run.mp4':small?'Demo/1080p/Paris-Quick-Run.mp4':dir+'/Short-preview.mp4'
if(full)fs.mkdirSync('Demo/1080p',{recursive:true})
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-xerror','-nostdin','-y',...args],{stdio:'inherit'})
const early="[0:v]select='"+select+"',settb=1/60,setpts=N[v0];[1:v]settb=1/60,setpts=N[v1];[2:v]settb=1/60,setpts=N[v2];"
const graph=early+'[v0][v1][v2]concat=n=3:v=1:a=0,settb=1/60,setpts=N,'+
  'scale='+w+':'+h+':flags=lanczos+accurate_rnd+full_chroma_int:in_color_matrix=bt709:out_color_matrix=bt709:out_range=tv,'+
  (small?'unsharp=5:5:0.169:3:3:0.0,':'')+'format=yuv420p,setsar=1,sidedata=mode=delete:type=ICC_PROFILE,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709[v]'
const temp=dir+'/temp.mp4'
ff('-filter_complex_threads','3','-threads','2','-i',root+race+'/run.mp4','-threads','2','-i',root+spice+'/flame.mp4','-threads','2','-i',root+spice+'/stock.mp4','-i',root+'dash-mix.wav',
    '-filter_complex',graph,'-map','[v]','-map','3:a:0','-map_metadata','-1',
    '-metadata','title=A Pinch of Paris | Quick Run','-metadata','comment=Gameplay from A Pinch of Paris. Original score – Au vol.',
    '-c:v','libx264','-crf',large?'14.5':small?'15.5':'14','-preset',full?'slow':'veryfast','-maxrate',large?'58M':'24M','-bufsize',large?'90M':'42M',
    '-force_key_frames',clips.map(c=>(c.start/rate).toFixed(6)).join(','),'-profile:v','high','-level:v',large?'5.1':'4.2',
    '-pix_fmt','yuv420p','-r','60','-fps_mode','cfr','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
    '-bf','2','-refs',large?'5':'4','-threads','5','-g','120','-keyint_min','12','-x264-params','aq-mode=3:aq-strength=0.82:deblock=-1,-1:psy-rd=0.98,0.10:open-gop=0',
    '-movflags','+faststart+write_colr','-c:a','aac','-ar','48000','-b:a','256k','-video_track_timescale','60000','-t',(total/rate).toFixed(6),temp)
execFileSync('node',['tools/demo/check.mjs',name,temp],{stdio:'inherit'})
fs.renameSync(temp,target)
if(full)ff('-threads','3','-filter_threads','2','-i',target,'-vf',"select='eq(n,858)',scale=iw:ih:in_color_matrix=bt709:out_color_matrix=bt601:out_range=full,format=yuvj444p",'-frames:v','1','-q:v','1','-update','1',target.replace(/\.mp4$/,'.jpg'))
console.log(target)

