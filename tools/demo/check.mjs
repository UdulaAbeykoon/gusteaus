// Compare the putative cut to its timecode and its source action log.
// Decode every frame, including the non-reference frames between keyframes.
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [id,file]=process.argv.slice(2)
const dir='checks/reel/'+id+'/'
const json=f=>JSON.parse(fs.readFileSync(dir+f+'.json'))
const {total,width,height,vertical,rate,clips}=json('edit')
const input=file?['-i',file]:['-f','concat','-safe','0','-i',dir+'picture.ffconcat']
const log=clips.flatMap(c=>json(c.label))
assert.equal(log.length,total)
const w=vertical?90:160,h=vertical?160:90
const output=spawnSync('ffmpeg',['-v','error','-xerror','-threads','3','-filter_threads','2',...input,'-map','0:v:0','-fps_mode','passthrough','-vf','scale='+w+':'+h+':flags=area','-pix_fmt','gray','-f','rawvideo','-'],{maxBuffer:width*height+total*w*h+1048576})
if(output.status!==0)throw Error(output.stderr||output.error)
const data=output.stdout
assert.equal(data.length,total*w*h,'Expect '+total+' decoded frames')
let prev=null,prevRow=null
const rows=log.map((row,i)=>{
  assert(row.tick===i)
  const f=data.subarray(i*w*h,(i+1)*w*h)
  let light=0,change=0
  for(let k=0;k<f.length;k++){
     light+=f[k]
     if(prev)change+=Math.abs(f[k]-prev[k])
  }
  const theta=prevRow?2*Math.acos(Math.min(1,Math.abs(row.rot.map((v,j)=>v*prevRow.rot[j]).reduce((a,b)=>a+b))))*180/Math.PI:0
  const delta=prevRow?Math.abs(row.angle-prevRow.angle):0
  prev=f;prevRow=row
  return {i,k:row.k,light:light/f.length,motion:change/f.length,theta,delta,action:row.action}
})
const moving=rows.filter(r=>!clips.some(c=>c.start===r.i))
function rank(input,key,desc=true,n=6){
 const r=[...input].sort((a,b)=>(desc?1:-1)*(b[key]-a[key]))
 return r.slice(0,n).map(f=>'#'+f.i+' ('+f.k+') '+f[key].toFixed(2)).join('   ')
}
console.log(id,total,rate,'fps',file||'rushes',vertical?'portrait':'landscape')
console.log('Bright',rank(rows,'light',true,3),'\nDark',rank(rows,'light',false,3))
console.log('Largest steps',rank(moving,'motion'))
console.log('Smallest steps',rank(moving,'motion',false))
console.log('Rotation',rank(moving,'theta'),'\nFOV change',rank(moving,'delta'))
fs.writeFileSync(dir+(file?'release':'frames')+'.json',JSON.stringify(rows,(_,v)=>typeof v==='number'?+v.toFixed(5):v))
assert(rows.every(r=>r.light>11&&r.light<238),'Over/under-exposed cut')
assert(!moving.some(r=>r.motion===0),'Duplicated frame')
if(file){
 const check=spawnSync('ffmpeg',['-v','error','-xerror','-i',file,'-map','0:a','-f','null','-'])
 assert.equal(check.status,0,check.stderr.toString())
 const probe=JSON.parse(spawnSync('ffprobe',['-v','error','-of','json','-show_format','-show_streams',file]).stdout)
 const [video,sound]=['video','audio'].map(t=>probe.streams.find(x=>x.codec_type===t))
 assert.equal(video.codec_name,'h264')
 assert.equal(video.avg_frame_rate,rate+'/1')
 assert.equal(+video.nb_frames,total)
 assert.equal(video.pix_fmt,'yuv420p')
 assert.equal(video.color_space,'bt709')
 if(Math.min(video.width,video.height)>=1080){
   assert.equal(video.color_transfer,'bt709')
   assert.equal(video.color_primaries,'bt709')
   assert.equal(video.color_range,'tv')
 }
 assert.equal(video.width*(vertical?16:9),video.height*(vertical?9:16))
 assert.equal(sound.codec_name,'aac')
 assert.equal(sound.channels,2)
 assert.equal(sound.sample_rate,'48000')
 for(const s of [video,sound,probe.format])assert(Math.abs(+s.duration-total/rate)<.022)
 console.log('Media',video.width,video.height,'AAC',sound.channels,'duration',probe.format.duration,'size',(+probe.format.size/1048576).toFixed(1),'MiB')
}
