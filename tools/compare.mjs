// Compare selected *plays* at the same aspect ratio. This intentionally does
// not feed tracking, the clip, or any image from it to the Three.js scene.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import './measure.mjs'
import {overlap,vaultMarks} from './compare-shapes.mjs'
import {markedSource} from './outline-notes.mjs'
const scan=JSON.parse(fs.readFileSync('analysis/scan.js','utf-8').trim().replace(/^window\.scan=/,'').replace(/;$/,''))
const root=process.env.MORSEL_MASKS||'/private/tmp/morsel-good'
const old=fs.existsSync('analysis/angles.json')?JSON.parse(fs.readFileSync('analysis/angles.json')):null
const w=scan.video.width,h=scan.video.height
// A run-length list in source coordinates is small enough for the offline
// study. The game never loads the marked silhouettes or source images.
const overlays='analysis/overlays'
fs.mkdirSync(overlays,{recursive:true})
const patchPath=i=>overlays+'/'+String(i).padStart(2,'0')+'.json'
function spans(array){
   const out=[]
   for(let v=0;v<h;v++){
     let start=-1
     for(let u=0;u<=w;u++){
       const bit=u<w&&array[v*w+u]>0
       if(bit&&start<0)start=u
       if(!bit&&start>=0){out.push(v*w+start,u-start);start=-1}
     }
   }
   return out
}
function readSubject(frame,i){
 const name=resolve(root,String(frame).padStart(3,'0')+'.npy')
 if(!fs.existsSync(name)){
   const a=old?.[i-1]?.source
   return a&&{...a,spans:fs.existsSync(patchPath(i))?JSON.parse(fs.readFileSync(patchPath(i))).a:null}
 }
 const inferred=new Int8Array(fs.readFileSync(name).subarray(-w*h))
 const array=markedSource(i,inferred,w,h)
 let x=0,y=0,n=0,l=w,r=0,t=h,b=0
 for(let k=0;k<array.length;k++)if(array[k]>0){
   const u=k%w,v=k/w|0
   l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v)
   x+=u;y+=v;n++
 }
 return {inference:array!==inferred?spans(inferred):undefined,x:x/n/w,y:y/n/h,area:n*100/w/h,bounds:[l,t,r,b],spans:spans(array)}
}
// Sample times in seconds of 60 Hz gameplay. Each sequence starts with
// a public free-roam shortcut and uses the movement controller.
const groups=[
 ['home','vault',vaultMarks],
 ['serviceCart','hop',[[1,.2]]],
 ['windowSide','sniff',[[2,.7],[3,1.7667]]],
 ['windowSide','run',[[16,32/60],[17,72/60]]]
]
const dir='analysis/preview',out=[]
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:714,height:1253}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message.slice(0,280)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 for(const [place,mode,marks] of groups){
    await p.evaluate(([place,mode])=>{
       const r=paris.run
       paris.freeze(true);r.warp(place);r.clock=0
       paris.still(1/60,true)
       if(mode==='vault'||mode==='hop')r.jump()
    },[place,mode])
    for(const [i,t] of marks){
       const data=await p.evaluate(([mode,t])=>{
          const r=paris.run
          const input=mode==='vault'?{z:1,vault:true}:mode==='sniff'?{sniff:true}:{z:1}
          while(r.clock+.5/60<t){
             r.step(1/60,input)
             paris.still(1/60)
          }
          const stats=paris.engine.stats()
          return {game:paris.engine.measure(true),time:r.clock,cam:stats.cam,origin:r.pos,range:stats.distance,surface:r.ground?r.surface:r.rope?.caught?'cable':'air'}
       },[mode,t])
       const frame=scan.stills[i-1],source=readSubject(frame,i)
       const {game}=data
       assert.ok(source?.area&&game.area)
       const a=source.spans,b=game.spans
       const inferred=source.inference??(!fs.existsSync(resolve(root,String(frame).padStart(3,'0')+'.npy'))&&fs.existsSync(patchPath(i))?JSON.parse(fs.readFileSync(patchPath(i))).inferred:undefined)
       const rawOverlap=inferred?overlap(inferred,b):undefined
       if(a)for(const [mask,s] of [[a,source],[b,game]]){
          const count=mask.reduce((n,value,index)=>n+(index%2?value:0),0)
          assert.equal(count,Math.round(s.area*w*h/100),'Coverage count differs at '+i)
       }
       const shared=a?overlap(a,b):null
       if(a)fs.writeFileSync(patchPath(i),JSON.stringify({a,b,inferred}))
       delete source.spans;delete source.inference;delete game.spans
       out[i-1]={i,frame,at:scan.frames[frame],mode,place,...data,source,shared,rawOverlap}
       const buffer=await p.screenshot({type:'png'})
       await sharp(buffer).resize(614).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(dir+'/'+String(i).padStart(2,'0')+'.jpg')
    }
 }
 assert.deepEqual(errors,[])
 assert.equal(out.length,17)
 fs.writeFileSync('analysis/angles.json',JSON.stringify(out,null,2)+'\n')
 console.log('   | area % ref / game     centroid % ref — game         distance   IoU')
 const have=[]
 for(const {i,source:a,game:b,surface,range,shared} of out){
    console.log(String(i).padStart(2),'|',a.area.toFixed(2),b.area.toFixed(2),'    ',...[a.x,a.y,b.x,b.y].map(v=>Math.round(v*100)),'      ',range.toFixed(2),surface,shared?.toFixed(1))
    have.push({offset:Math.hypot(a.x-b.x,a.y-b.y),gain:Math.abs(Math.log(a.area/b.area)),shared})
 }
 const avg=k=>have.reduce((s,x)=>s+x[k],0)/have.length
 console.log('Avg offset',avg('offset').toFixed(4),'mean |log area ratio|',avg('gain').toFixed(4),'mean overlap',avg('shared').toFixed(1))
}finally{await browser.close()}
