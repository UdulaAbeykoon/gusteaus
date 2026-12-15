// Track both faces in NDC through the whole exchange. A still at the
// apex alone misses a clipped ear or a bad handoff on the way out.
import {build} from 'esbuild'
import fs from 'node:fs'
import {play} from './kitchen-live.mjs'
import assert from 'node:assert/strict'
const [id='chive-camera',...opts]=process.argv.slice(2)
const tall=opts.includes('portrait')
await play(id,async(p,shoot,dir)=>{
 const records=[]
 if(opts.includes('mesh')){
    const src=await build({entryPoints:['tools/service-kernel.mjs'],format:'iife',bundle:true,write:false,minify:true})
    await p.addScriptTag({content:src.outputFiles[0].text})
 }
 await p.evaluate(()=>{
   const r=paris.run
   r.warp('windowSide');r.clock=0
   for(let i=0;i<94;i++)r.step(1/60,{z:i<69?1:0})
   paris.still(1/60,true)
 })
 await p.keyboard.down('e')
 for(let j=0;j<=324;j+=18){
    const frames=await p.evaluate(({j,opts})=>{
       const {run:r,engine:e}=paris
       const {cam,root}=e.subject()
       let scene=root
       while(scene.parent)scene=scene.parent
       const artist=scene.getObjectByName('Skinner')
       const project=(o,pos=[0,0,0])=>o.localToWorld(root.position.clone().fromArray(pos)).project(cam).toArray().slice(0,2)
       const rat=name=>project(root.getObjectByName(name))
       const records=[]
       for(let n=j;n<j+18;n++){
          if(n===92&&opts.includes('jump'))r.jump()
          if(n===81&&opts.includes('leave'))r.interaction.use(r,true)
          const moving=(n<55?0:n<91?-1:n<137?1:0)
          r.step(1/60,{x:moving,use:true,z:n>92&&n<104&&opts.includes('jump')?1:0})
          paris.still(1/60)
          const q=r.interaction.balance
          records.push({n,gap:window.sleeveGap?.(),eye:cam.position.toArray(),aim:cam.quaternion.toArray(),fov:cam.fov,
             pos:[r.pos.x,r.pos.y,r.pos.z],lead:project(artist,[0,104,107]),head:rat('Head'),paws:rat('BackPawR'),nose:rat('Snout'),body:project(root),
             active:q&&!q.release&&q.age>.81&&q.won<.239,release:q?.release||0})
       }
       return records
    },{j,opts})
    records.push(...frames)
    if(opts.includes('shots'))await shoot('f'+(j+17))
    if(opts.includes('jump')&&j>=148||opts.includes('leave')&&j>=128)break
 }
 fs.writeFileSync(dir+'/marks.json',JSON.stringify(records))
 for(const key of ['head','nose','body','paws','lead'])for(let j=0;j<2;j++){
    const a=records.filter(q=>key!=='lead'||q.active)
    const v=a.reduce((k,q)=>Math.abs(q[key][j])>Math.abs(k[key][j])?q:k)
    console.log(key,j,v.n,+v[key][j].toFixed(3))
 }
 if(opts.includes('mesh')){
    const worst=records.reduce((k,q)=>q.gap[0][0]<k.gap[0][0]?q:k)
    console.log('closest left forearm',worst.n,worst.gap)
    assert.ok(records.every(q=>q.gap.every(g=>g[0]>.4)))
 }
 assert.ok(records.every(q=>[...q.eye,...q.aim,...q.nose,...q.head,...q.body].every(Number.isFinite)))
 assert.ok(records.every(q=>[...q.head,...q.body,...q.nose].every(k=>Math.abs(k)<.999)))
 assert.ok(records.filter(q=>q.active).every(q=>q.lead.every(k=>Math.abs(k)<.808)))
},{width:tall?514:1008,height:tall?902:630,safari:opts.includes('webkit')})
