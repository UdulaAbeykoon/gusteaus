// Assemble, mix and encode one of the two independent cameras.
// ffconcat sets exact edit durations for gap-free decoding at the cut.
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {basename} from 'node:path'
import {program} from './edit.mjs'
const [id,...args]=process.argv.slice(2)
assert(/^[a-zA-Z0-9_-]+$/.test(id))
const dir='checks/reel/'+id
const edit=fs.existsSync(dir+'/edit.json')?JSON.parse(fs.readFileSync(dir+'/edit.json')):(()=>{
 assert(args.includes('sample'))
 const {width,height}=JSON.parse(execute('ffprobe',['-v','error','-show_streams','-of','json',dir+'/aroma.mp4'])).streams[0]
 return {width,height,vertical:width<height,rate:60,...program()}
})()
const {width:w,height:h,vertical,rate,total,clips}=edit
const mix='checks/reel/au-vol-mix.wav'
const path=dir+'/picture.ffconcat'
const reel=vertical?'A-Pinch-of-Paris-Vertical':'A-Pinch-of-Paris'
const test=args.includes('sample')
function execute(cmd,args,report=false){
  const ret=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:4*1024*1024})
  if(ret.status!==0)throw Error(ret.error||ret.stderr.slice(-1355))
  return report?ret.stderr:ret.stdout
}
const probe=path=>JSON.parse(execute('ffprobe',['-v','error','-show_format','-show_streams','-of','json',path]))
const ff=(args,report=false)=>execute('ffmpeg',['-nostdin','-hide_banner','-y','-loglevel',report?'info':'error',...args],report)
const metadata=title=>['-map_metadata','-1','-metadata','title='+title,'-metadata','comment=Gameplay from A Pinch of Paris. Original score – Au vol.']
const input=['-threads','3',...(test?['-i',dir+'/aroma.mp4']:['-f','concat','-safe','0','-i',path])]
const sceneCuts=clips.map(x=>(x.start/rate).toFixed(6)).join(',')
const length=test?144:total
const title='A Pinch of Paris'+(vertical?' | Portrait':'')
const validate=(file,w,h,n)=>{
  const p=probe(file)
  const v=p.streams.find(s=>s.codec_type==='video')
  assert.equal(v.width,w);assert.equal(v.height,h)
  assert.equal(+v.nb_frames,n)
  assert.equal(v.avg_frame_rate,rate+'/1')
  return p
}
if(!test){
  assert.equal(Math.min(w,h),1440)
  assert.equal(total,1728)
  for(const c of clips)validate(dir+'/'+c.label+'.mp4',w,h,c.length)
  assert(Math.abs(+probe(mix).format.duration-total/rate)<.00002)
  if(!args.includes('measure-only'))execute('node',['tools/demo/check.mjs',id])
}
const outputDir=test?dir+'/evaluation':'Demo'
fs.mkdirSync(outputDir+'/1080p',{recursive:true})
function video(small){
  const target=small?1080:1440
  const width=vertical?target:target*16/9,height=vertical?target*16/9:target
  const targetPath=outputDir+(small?'/1080p':'')+'/'+reel+(small?'-1080p':'')+'.mp4'
  const work=dir+'/'+basename(targetPath)+'.partial.mp4'
  const exact=':in_color_matrix=bt709:out_color_matrix=bt709:in_range=tv:out_range=tv'
  const resize='scale='+width+':'+height+':flags=lanczos+accurate_rnd+full_chroma_int'+exact+',setsar=1'
  const detail=small?',unsharp=5:5:0.169:3:3:0.0':''
  // Discard the browser's canvas-specific ICC attachment after sampling
  // so all H.264 players see the same three explicit Rec. 709 fields.
  const scale=resize+detail+',format=yuv420p,sidedata=mode=delete:type=ICC_PROFILE,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709'
  // Native 10-bit 4:4:4 capture stays intact until this single scale,
  // chroma downsample and H.264 delivery encode.
  const recipe=['-c:v','libx264','-profile:v','high','-level:v',small?'4.2':'5.1',
    '-vf',scale,'-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv',
    '-preset','slow','-threads','5','-crf',small?'15.5':'14.5','-maxrate',small?'24M':'58M',
    '-bufsize',small?'42M':'90M','-bf','2','-refs',small?'4':'5','-g','120','-keyint_min','12',
    '-x264-params','aq-mode=3:aq-strength=0.82:deblock=-1,-1:psy-rd=0.98,0.10:open-gop=0',
    '-force_key_frames',sceneCuts,'-fps_mode','passthrough','-c:a','aac','-b:a','256k','-ar','48000',
    '-movflags','+faststart+write_colr','-video_track_timescale','60000']
  if(!args.includes('measure-only')){
    ff(['-filter_threads','3',...input,'-i',mix,'-map','0:v:0','-map','1:a:0',...metadata(title),...recipe,'-t',(length/rate).toFixed(6),work])
    validate(work,width,height,length)
    fs.renameSync(work,targetPath)
  }
  const p=validate(targetPath,width,height,length)
  if(!test&&!args.includes('measure-only'))console.log(execute('node',['tools/demo/check.mjs',id,targetPath]).trim().split('\n').pop())
  const s=ff(['-i',targetPath,'-map','0:a:0','-af','ebur128=peak=true','-f','null','-'],true).split('Summary:').at(-1)
  const loud=+s.match(/I:\s+([\-.\d]+) LUFS/)[1],peak=+s.match(/Peak:\s+([\-.\d]+) dBFS/)[1]
  if(!test)assert(loud< -13.5&&loud> -15.7&&peak<-.1,'Review AAC level '+loud+' peak '+peak)
  console.log(targetPath,(+p.format.size/1048576).toFixed(2)+' MiB',loud+' LUFS',peak+' dBTP')
  if(args.includes('measure')||args.includes('measure-only')){
    const metrics=dir+'/'+(test?'sample':'release')+'-'+target+'.json'
    const vf='[0:v]settb=AVTB,setpts=PTS-STARTPTS[d];[1:v]'+resize+',format=yuv420p,settb=AVTB,setpts=PTS-STARTPTS[r];'+
       '[d][r]libvmaf=log_path='+metrics+':log_fmt=json:n_threads=4:n_subsample='+(test?'3':'8')+':feature=name=psnr|name=float_ssim'
    ff(['-filter_complex_threads','2','-threads','3','-i',targetPath,...input,'-lavfi',vf,'-an','-f','null','-'])
    const analysis=JSON.parse(fs.readFileSync(metrics,'utf8'))
    const grades=analysis.frames.map(f=>f.metrics.vmaf).sort((a,b)=>a-b)
    console.log(target,'VMAF',analysis.pooled_metrics.vmaf.mean.toFixed(2),'5th percentile',grades[Math.floor(.05*grades.length)].toFixed(2),'SSIM',analysis.pooled_metrics.float_ssim.mean.toFixed(5))
  }
  return targetPath
}
if(!args.includes('small'))video(false)
if(!args.includes('large'))video(true)
if(!test&&!args.includes('measure-only')){
 const poster=vertical?1145:936 // 144 + (source frame - 23)
 ff(['-filter_threads','2',...input,'-vf',"select='eq(n,"+poster+")',scale=iw:ih:in_color_matrix=bt709:out_color_matrix=bt601:out_range=full,format=yuvj444p",
       '-frames:v','1','-q:v','1','-update','1',outputDir+'/'+reel+'.jpg'])
}

