// Filmstrip of the actual sources plus camera and contact records for editing.
import {play} from '../kitchen-live.mjs'
import {actions,strokes,send} from './actions.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [id,...args]=process.argv.slice(2),portrait=!args.includes('wide')
const list=args.filter(a=>actions[a])
const short=+(args.find(a=>a.startsWith('px='))?.slice(3)||360)
const long=Math.round(short*16/9)
const want=+(args.find(a=>a.startsWith('every='))?.slice(6)||18)
const custom=args.find(a=>a.startsWith('select='))?.slice(7).split(',').map(Number)
const start=+(args.find(a=>a.startsWith('start='))?.slice(6)||0)
const end=+(args.find(a=>a.startsWith('end='))?.slice(4)||5000)
const fast=args.includes('skip')
const width=portrait?short:long,height=portrait?long:short
const scale=1
await play('reel/'+id,async(p,shot,dir)=>{
 let warning=''
 p.on('console',m=>{if(m.type()==='error')warning=m.text().slice(0,780)})
 await p.evaluate(({scale,args})=>{paris.engine.quality(scale);paris.run.clock=0;window.targetRays=+(args.find(a=>a.startsWith("rays="))?.slice(5)||1);window.iris=+(args.find(a=>a.startsWith("iris="))?.slice(5)||1)},{scale,args})
 for(const take of list.length?list:Object.keys(actions)){
   await p.evaluate(()=>{paris.run.clock=0})
   const {events,n}=strokes(take)
   const indices=[...new Set([0,...events.keys(),...Array.from({length:Math.ceil(n/60)},(_,i)=>i*60),n])].sort((a,b)=>a-b)
   const track=[]
   let log='',prev=''
   for(const [i,from] of indices.entries()){
     await send(p,events.get(from))
     if(from===n)break
     const to=indices[i+1]
     const batch=await p.evaluate(({from,to,take,want,start,end,custom,fast})=>{
        const {run:r,engine:e}=paris
        const result=[],canvas=document.querySelector('canvas#scene')
        if(!from)paris.still(1/60,true)
        for(let j=from;j<to;j++){
           const k=j+1
           window.filmAt={take,k}
           paris.sample(1/60)
           const capture=k>=start&&k<=end&&(custom?custom.includes(k):k===1||k%want===0)
           if(fast&&!capture&&k!==to)continue
           window.rays=capture?window.targetRays:1
           paris.still(1/60,fast)
           const a=r.interaction,c=r.cooking,b=r.broth,q=r.chef
           const {cam,root}=e.subject()
           const screen=e.screen(root.position)
           const mode=[r.room||'street',q.mode,q.mode==='rat'?(a.balance?.kind||a.current?.type||(b.dive?'diving':!r.ground?r.rope?.caught?'grip':'air':r.surface)):c.state,c.chops].join('/')
           const bits=c.piping?.dots?.length
           result.push({k,mode,root:root.position.toArray(),s:[screen.x,screen.y],cam:cam.position.toArray(),dir:cam.quaternion.toArray(),
             near:cam.near,fov:cam.fov,focus:e.stats().focus,food:a.prompt?.label,reach:a.current?.food,
             dots:bits||c.carry?.art?.dots?.length||c.last?.art?.dots?.length,grip:a.current?.t,pan:c.current?.id,phase:c.age,
             cut:q.cutaway,inside:b.inside?.i,caught:b.dive?.snack?.ate,served:c.count,
             still:capture?canvas.toDataURL('image/jpeg',.974).split(',')[1]:null})
        }
        return result
     },{from,to,take,want,start,end,custom,fast})
     if(warning)throw Error(warning)
     for(const r of batch){
       if(r.mode!==prev){log+=r.k+' '+r.mode+' ';prev=r.mode}
       if(r.still)fs.writeFileSync(dir+'/'+take+r.k+'.jpg',Buffer.from(r.still,'base64'))
       delete r.still
       track.push(r)
     }
   }
   fs.writeFileSync(dir+'/'+take+'.json',JSON.stringify(track,(_,v)=>typeof v==='number'?+v.toFixed(5):v))
   console.log(take,log.slice(0,1200))
   assert.equal(track.at(-1).k,n)
 }
},{width,height})
