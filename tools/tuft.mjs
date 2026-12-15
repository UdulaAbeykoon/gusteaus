import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {grasp,cordRadius} from '../src/paris/trapeze.js'
const [id='tug',...flags]=process.argv.slice(2)
const portrait=flags.includes('portrait'),hud=flags.includes('hud'),studio=flags.includes('studio')
const all=flags.includes('live')
const source=flags.find(s=>s.startsWith('frames='))?.slice(7).split(',').map(Number)
const marks=source||[0,3,5,7,9,11,14,21,36,39,43,47,51,55,61,66,70,74,79,83,91,95,101,108,114,120,130,143,151,155,157,159,161,165,168,175,182,193]
await play(id,async(p,shoot,dir)=>{
 await p.evaluate(flags=>{
   const r=paris.run
   r.warp('kitchen');r.clock=0
   if(flags.includes('bowl'))r.cooking.carry={type:'ingredients',color:3,title:'Essai',spice:1,types:[2]}
   r.chef.board(r)
   for(let k=0;k<160;k++)r.step(1/60,{})
   paris.still(1/60,true)
 },flags)
 const list=[]
 let last=-1
 for(const n of marks){
   const result=await p.evaluate(({n,last,studio,all,grasp,cordRadius,flags})=>{
     const r=paris.run,e=paris.engine,{root,cam}=e.subject(),q=r.chef
     const records=[]
     for(let k=last+1;k<=n;k++){
       const x=k<36?0:k<65?1:k<113?-1:k<152?1:0
       const z=k<46?0:k<91?1:k<135?-.5:0
       if(flags.includes('spin'))r.yaw=k/28
       const sniff=k>0&&k<155
       r.inspection=null
       r.step(1/60,{x,z,sniff,sprint:k>=71&&k<119})
       if(k<n&&!all)continue
       paris.still(1/60,!all)
       const {hands:h,linguini}=e.crew
       const v=new root.position.constructor(),head=linguini.face.root,locks=head.getObjectByName('Boucles tirées')
       const a=q.a
       const front=h.curls.clone();front.x+=Math.sin(a)*.293;front.y+=.116;front.z+=Math.cos(a)*.293
       if(k===n&&studio){
          const aim=h.curls.clone();aim.y+=.081
          r.inspection={eye:front.toArray(),at:aim.toArray(),field:45,hide:false}
          paris.still(1/60,true)
       }
       const focus=e.stats().focus
       const grip=(palm,b)=>{
          const hand=root.getObjectByName('FrontPaw'+palm)
          const local=hand.localToWorld(v.set(0,grasp.y,grasp.z))
          const hit=local.clone()
          const projection=local.clone().project(cam)
          const g=locks.geometry.attributes.position
          const point=v.clone().setScalar(0)
          let min=1,max=0
          const width=g.count/2
          const start=b*width+36*14
          for(let i=0;i<13;i++){
            const pt=locks.localToWorld(v.fromBufferAttribute(g,start+i))
            point.add(pt);const d=pt.distanceTo(hit)
            min=Math.min(d,min);max=Math.max(d,max)
          }
          const error=point.multiplyScalar(1/13).distanceTo(hit)
          return {x:projection.x,y:projection.y,z:projection.z,w:hit.toArray(),centre:head.worldToLocal(hit).toArray(),min,max,error}
       }
       const l=locks.visible?grip('L',0):null,rr=l?grip('R',1):null
       const eye=cam.position.toArray(),turn=q.spin,velocity=q.speed,look=q.look
       const p=h.curls.clone().toArray(),where=root.position.clone().project(cam).toArray()
       const tail=e.tail().map(a=>head.worldToLocal(v.fromArray(a)).toArray())
       const extra=tail.reduce((max,p)=>Math.max(max,Math.hypot(p[0],p[2])-.94*Math.max(0,p[1]-258)),0)
       const back=cam.position.clone().sub(h.curls)
       const distance=back.length()
       const facing=(back.x*Math.sin(a)+back.z*Math.cos(a))/distance
       const cap=linguini.face.hat.root
       const hat=cap.position.y
       const limb=(r.cooking.carry?1:q.side)===1?linguini.right:linguini.left
       const band=limb.aligned.getObjectByName('calot')
       const wrist=cap.worldToLocal(limb.hand.getWorldPosition(v)).toArray()
       const lip=[(r.cooking.carry?1:q.side)*-115/1.12,214+Math.sign(wrist[0])*.077*79-72/1.12,0]
       const gap=band.visible?Math.hypot(...wrist.map((t,i)=>t-lip[i])):null
       records.push({k,eye,where,angle:a,p,turn,velocity,look,hat,focus,facing,l,rr,visible:root.visible,extra,tail,gap})
     }
     return records
   },{n,last,studio,all,flags,grasp,cordRadius})
   list.push(...result)
   await shoot('n'+n,hud)
   last=n
 }
 fs.writeFileSync(dir+'/points.json',JSON.stringify(list))
 const take=list.filter(e=>e.l&&e.look>.8)
 const allPoints=take.flatMap(p=>[p.l,p.rr])
 const max=Math.max(...allPoints.map(p=>p.error))*1000
 const de=Math.max(...allPoints.map(p=>Math.max(Math.abs(p.max-cordRadius),Math.abs(p.min-cordRadius))))*1000
 const visible=take.filter(f=>!f.visible||Math.max(Math.abs(f.l.x),Math.abs(f.l.y),Math.abs(f.rr.x),Math.abs(f.rr.y))>1)
 console.log(take.length,'exposed frames, max mm',max,'radius mm',de,'outside frame',visible.map(f=>f.k).join(' '))
 const err=Math.max(...take.map(f=>f.gap??Infinity))
 console.log('maximum wrist error',err,'mm')
 assert.ok(take.length>1&&max<.01&&de<.01&&err<.01)
 if(!flags.includes('spin'))assert.ok(take.filter(f=>f.look>.989).every(f=>f.facing>.81))
},{...(portrait?{width:714,height:1253}:{}),query:hud?'?test':'?test&clean',safari:flags.includes('webkit')})

