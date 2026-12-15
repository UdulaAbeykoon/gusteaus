// A faster movement-only version of check-counter. Run the normal game through
// the pose step, with no GPU work after launch. Angular and positional
// differences are in the accelerating root frame of the tail.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const id=process.argv[2]
if(!/^[-\w]+$/.test(id))throw Error('Give a local name.')
const dir='checks/'+id
mkdirSync(dir,{recursive:true})
const plugin={name:'rig-only',setup(b){
 b.onLoad({filter:/[/]stage\.js$/},({path})=>{
    const code=readFileSync(path,'utf8')
    const marker='const pace=clamp((Math.max(r.speed'
    if(!code.includes(marker))throw Error('stage has changed')
    return {contents:code.replace(marker,'if(globalThis.rigOnly){lastPos.copy(p);return}\n   '+marker),loader:'js'}
 })
}}
const bundle=await build({entryPoints:['src/paris/game.js'],plugins:[plugin],format:'iife',bundle:true,write:false,minify:true,target:'es2021',loader:{'.mp3':'binary','.vol':'binary','.glb':'binary','.jpg':'dataurl','.webp':'dataurl','.png':'dataurl'}})
const html=readFileSync('src/paris/game.html','utf8').replace('/*STYLES*/',()=>readFileSync('src/paris/game.css','utf8')).replace('/*GAME*/',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
const out='checks/trace-tail.html'
writeFileSync(out,html)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const page=await browser.newPage({viewport:{width:714,height:1253}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,249))})
try{
 await page.goto(pathToFileURL(resolve(out)).href+'?test&clean&place=windowSide')
 await page.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:59000})
 await page.evaluate(()=>{paris.freeze(true);window.rigOnly=true})
 const sample=process.argv.slice(3).filter(x=>/^\d+$/.test(x)).map(Number)
 const modes=['walk','slow','sprint','trolley','scent','turn','kitchen','steady']
 const cases=modes.filter(m=>process.argv.slice(3).includes(m))
 let trace=[]
 for(const mode of cases.length?cases:modes)for(const hz of sample.length?sample:[24,30,60,90,120,144]){
    const data=await page.evaluate(([hz,mode])=>{
       const {run:r,engine:e}=paris
       const trolley=mode==='trolley',stay=mode==='scent'||mode==='steady'||mode==='kitchen'
       r.warp(trolley?'serviceCart':mode==='kitchen'?'kitchen':'windowSide');r.clock=0
       if(trolley)r.step(1/hz,{})
       paris.still(1/hz,true)
       const root=e.subject().root
       const f=(v,k=6)=>+v.toFixed(k)
       const v=(a,b)=>a.map((q,i)=>q-b[i]),len=a=>Math.hypot(...a)
       const dp=(a,b)=>a.reduce((s,q,i)=>s+q*b[i],0)
       let last,rot=0,peak=0,when=0,worst=0,error=0
       const rows=[]
       const duration=mode==='steady'?6.3:stay||trolley?3.25:mode==='turn'?2.58:1.7
       for(let i=1;i<=hz*duration;i++){
          if(trolley&&i===1)r.jump()
          const leap=trolley&&i<=Math.round(22*hz/60)
          const action=stay||trolley?{z:+leap,vault:leap,sniff:mode==='scent'||trolley&&i>=Math.round(40*hz/60)}:mode==='turn'?{z:Math.cos(i/hz*3.14),x:Math.sin(i/hz*3.14)}:{z:1,sprint:mode==='sprint',walk:mode==='slow'}
          r.step(1/hz,action);paris.still(1/hz)
          const points=e.tail(),base=points[0],q=points.map(a=>v(a,base)),diff=q.slice(1).map((a,j)=>v(a,q[j]))
          const angles=diff.slice(1).map((a,j)=>Math.acos(Math.min(1,Math.max(-1,dp(a,diff[j])/len(a)/len(diff[j]))))*180/Math.PI)
          const speed=last?Math.max(...q.map((a,j)=>len(v(a,last[j]))*hz)):0
          if(speed>peak){peak=speed;when=i}
          const bend=Math.max(...angles)
          if(bend>rot){rot=bend;worst=i}
          error=Math.max(error,...diff.map(a=>Math.abs(len(a)-.198625/26)))
          rows.push({i,v:f(speed),b:f(bend,2),link:angles.indexOf(bend)+1,yaw:f(root.rotation.y),base:base.map(a=>f(a)),p:q.map(a=>a.map(b=>f(b)))})
          last=q
          if(!trolley&&!stay&&mode!=='turn'&&r.pos.x> -5.28)break
       }
       return {mode,hz,rot:f(rot,2),peak:f(peak,3),when,worst,error,rows}
    },[hz,mode])
    writeFileSync(dir+'/'+mode+'-'+hz+'.json',JSON.stringify(data))
    const {rows,...summary}=data
    trace.push({...summary,n:rows.length})
    assert.ok(data.error<.000001,'tail length changed')
    console.log(mode,hz,'Hz',data.peak,'m/s @',data.when,data.rot,'deg @',data.worst)
 }
 writeFileSync(dir+'/summary.json',JSON.stringify(trace,null,2))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
