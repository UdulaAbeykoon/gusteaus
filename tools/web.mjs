// Only dist/public is served. Project files, recordings and source art stay private.
import {build} from 'esbuild'
import sharp from 'sharp'
import {readFileSync,writeFileSync,mkdirSync,readdirSync,unlinkSync} from 'node:fs'
import {basename,extname,resolve} from 'node:path'
import {deflateSync,inflateSync} from 'node:zlib'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {lightSteps,vertexSteps,restore} from '../src/paris/packing.js'

const root='dist/public',outdir=root+'/assets'
const read=file=>readFileSync(file,'utf8')
const options={format:'iife',bundle:true,write:false,minify:true,target:'es2021'}
const worker=await build({...options,entryPoints:['src/paris/cast/features.worker.js']})

// Predict neighboring samples, then store like bytes together. This is
// reversible even for floating point positions and the GLB header.
function pack(bytes,steps){
 let data=bytes
 if(steps){
    assert.equal(bytes.length%4,0)
    const delta=Uint8Array.from(bytes)
    for(const stride of steps){
       for(let i=delta.length-1;i>=stride;i--)delta[i]-=delta[i-stride]
    }
    data=new Uint8Array(delta.length)
    for(let i=0;i<data.length;i++)data[(i&3)*(data.length/4)+(i>>2)]=delta[i]
 }
 const compressed=deflateSync(data,{level:9})
 const inflated=inflateSync(compressed)
 assert.ok(bytes.equals(steps?restore(inflated,steps):inflated),'Packed geometry or light field changed')
 return compressed
}

// jpegtran only repacks the existing DCT coefficients. If libjpeg-turbo
// isn't installed keep the original file, without re-encoding it.
function optimizeJpeg(input){
 let best=input
 for(const flags of [[],['-progressive']]){
    const job=spawnSync('jpegtran',['-copy','all','-optimize',...flags],{input,maxBuffer:input.length*2})
    if(job.error?.code==='ENOENT')break
    if(job.status===0&&job.stdout.length&&job.stdout.length<best.length)best=job.stdout
 }
 return best
}
async function lossless(input,jpeg){
 const output=jpeg?optimizeJpeg(input):await sharp(input).webp({lossless:true,effort:6}).toBuffer()
 if(input===output)return input
 const pixels=file=>sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const [a,b]=await Promise.all([pixels(input),pixels(output)])
 assert.ok(a.info.width===b.info.width&&a.info.height===b.info.height&&a.data.equals(b.data),
    'Texture pixels changed during web export')
 return output
}

const assets={name:'web-assets',setup(b){
 b.onResolve({filter:/\.(png|jpg|glb|vol)$/},args=>{
    const original=resolve(args.resolveDir,args.path)
    const extension={'.png':'.webp','.jpg':'.jpg'}[extname(original)]||'.bin'
    return {namespace:'web-assets',path:original.replace(/\.[^.]+$/,extension),pluginData:original}
 })
 b.onLoad({filter:/.*/,namespace:'web-assets'},async({pluginData:file})=>{
    const input=readFileSync(file)
    let contents=input
    if(/\.(png|jpg)$/.test(file))contents=await lossless(input,file.endsWith('.jpg'))
    else if(file.endsWith('.glb'))contents=pack(input,basename(file)==='Pip.glb'?vertexSteps:null)
    else if(basename(file)==='Paris.vol')contents=pack(inflateSync(input),lightSteps)
    return {contents,loader:'file',watchFiles:[file]}
 })
}}
const {outputFiles}=await build({...options,entryPoints:['src/paris/game.js'],outdir,
   entryNames:'game-[hash]',assetNames:'[name]-[hash]',publicPath:'/assets',
   define:{PARIS_FACE_WORKER:JSON.stringify(worker.outputFiles[0].text)},
   plugins:[assets],loader:{'.mp3':'file','.webp':'file'}})
const paths=outputFiles.map(file=>basename(file.path))
const script=paths.find(s=>s.endsWith('.js'))
// WebKit can download an as=fetch preload twice. Give the game the
// actual fetch promises so it can start decoding as soon as JS is ready.
const binaries=paths.filter(s=>s.endsWith('.bin')).sort((a,b)=>Number(b.startsWith('Pip-'))-Number(a.startsWith('Pip-'))).map(s=>'/assets/'+s)
const early='<script>window.parisDownloads=new Map('+JSON.stringify(binaries)+'.map(url=>[url,fetch(url).catch(()=>null)]))</script>'
const hints=['facades','shops','roof_slates_02_nor_gl','fresco','slices','crudites','crepes'].map(name=>{
    const path=paths.find(s=>s.startsWith(name+'-'))
    assert.ok(path,'Missing preload '+name)
    return '<link rel="preload" href="/assets/'+path+'" as="image" crossorigin="anonymous">'
})
const licenses=['Three.js',read('node_modules/three/LICENSE'),'meshoptimizer',
 read('art/staff/meshoptimizer-LICENSE.md'),'cannon-es',read('node_modules/cannon-es/LICENSE')].join('\n')
const downloadBytes=outputFiles.filter(f=>!f.path.endsWith('.mp3')).reduce((s,f)=>s+f.contents.length,0)
const html=read('src/paris/game.html')
 .replace('<title>',()=>'<script defer src="/assets/'+script+'" fetchpriority="high"></script>\n '+early+'\n '+hints.join('\n ')+'\n <title>')
 .replace('<progress id="progress"',()=>'<progress data-bytes="'+downloadBytes+'" aria-label="Game loading" id="progress"')
 .replace('Lighting the kitchen','Opening the restaurant')
 .replace('</head>','<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 64 64\'%3E%3Crect width=\'64\' height=\'64\' rx=\'16\' fill=\'%2355242a\'/%3E%3Ctext x=\'10\' y=\'50\' font-family=\'serif\' font-style=\'italic\' font-size=\'54\' fill=\'%23f6ddac\'%3EG%3C/text%3E%3C/svg%3E">\n</head>')
 .replace('/*STYLES*/',()=>read('src/paris/game.css'))
 .replace('<script>/*GAME*/</script>',()=>'<!--\n'+licenses+'\n-->')

mkdirSync(outdir,{recursive:true})
for(const file of outputFiles)writeFileSync(file.path,file.contents)
writeFileSync(root+'/index.html',html)
// Retire only the previous generated files in this dedicated output folder.
for(const name of readdirSync(outdir)){
 if(!paths.includes(name)&&/-[A-Z0-9]{8}\.(bin|webp|jpg|mp3|js)$/.test(name))unlinkSync(outdir+'/'+name)
}
const {headers}=JSON.parse(read('vercel.json'))
const config={framework:null,outputDirectory:'public',headers}
writeFileSync('dist/vercel.json',JSON.stringify(config,null,2)+'\n')
const bytes=downloadBytes+Buffer.byteLength(html)
console.log('Ready in '+root+' · '+paths.length+' hashed files · '+(bytes/1e6).toFixed(2)+' MB before CDN compression, music on demand')
