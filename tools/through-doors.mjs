// Traverse the doorway twice with the real bindings and a moving lens.
import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [id='passage',...args]=process.argv.slice(2)
const portrait=args.includes('portrait'),live=args.includes('live')
const strict=args.includes('strict'),shots=args.includes('shots')
await play(id,async(p,shoot,dir)=>{
 const rows=[]
 const n=Number(args.find(s=>/^walk=/.test(s))?.slice(5)??58)
 const step=async (k,name)=>{
    const list=await p.evaluate(({k,live,name})=>{
       const {run:r,engine:e}=paris
       const q=r.chef
       const out=[]
       for(let j=0;j<k;j++){
          paris.sample(1/60)
          if(!live&&j<k-1)continue
          paris.still(1/60,!live)
          const {cam,root}=e.subject()
          const f=e.crew.linguini.face.root
          const head=f.localToWorld(root.position.clone().set(0,137,0))
          const point=head.clone().project(cam)
          const seen=f.parent.visible&&e.crew.linguini.root.visible&&e.crew.linguini.root.parent.visible
          out.push({name,x:q.x,z:q.z,t:r.clock,room:r.room,mode:q.mode,spin:q.spin,eye:cam.position.toArray(),
             target:point.toArray(),turn:cam.quaternion.toArray(),range:e.stats().focus,dist:cam.position.distanceTo(head),seen})
       }
       return out
    },{k,live:live&&name[0]!=='_',name})
    rows.push(...list)
    if(shots&&name[0]!=='_')await shoot(name,args.includes('hud'))
 }
 const key=p.keyboard
 await p.evaluate(to=>{const r=paris.run;r.warp('kitchen');r.clock=to;paris.still(1/60,true)},Number(args.find(s=>/^clock=/.test(s))?.slice(6)||0))
 await key.press('Enter');await step(166,'_ride')
 if(args.includes('inside')){await key.press('q');await step(47,'_open')}
 await key.down('w');await step(n,'_stoves');await key.up('w')
 await key.down('a');await step(125,'_aisle')
 for(let i=0;i<23;i++)await step(10,'door'+i)
 await step(42,'guest');await step(84,'after')
 await key.up('a');await step(20,'stop')
 assert.equal(rows.at(-1).room,'dining')
 await key.press('Enter');await step(61,'_leap');await step(59,'rat')
 assert.equal(rows.at(-1).mode,'rat')
 assert.equal(rows.at(-1).room,'dining')
 await key.press('Enter');await step(83,'_lift');await step(86,'back')
 assert.equal(rows.at(-1).mode,'cook')
 await key.down('d');await step(72,'_first')
 for(let i=0;i<24;i++)await step(10,'home'+i)
 await key.up('d');await step(45,'stop2')
 fs.writeFileSync(dir+'/passage.json',JSON.stringify(rows))
 const walk=rows.filter(a=>/^(door|after|guest|home|back|stop)/.test(a.name))
 for(let j=1;j<walk.length;j++){
    const a=walk[j],b=walk[j-1]
    if(a.t-b.t>.02)continue
    a.step=Math.hypot(...a.eye.map((x,k)=>x-b.eye[k]))
    a.angle=Math.acos(Math.min(1,Math.abs(a.turn.reduce((s,n,k)=>s+n*b.turn[k],0))))*360/Math.PI
 }
 for(const [key,order] of Object.entries({dist:1,range:1,step:-1,angle:-1})){
    const worst=walk.filter(v=>Number.isFinite(v[key])).sort((a,b)=>order*(a[key]-b[key]))[0]
    if(worst)console.log(key,worst[key].toFixed(3),worst.name,worst.x.toFixed(3),worst.z.toFixed(3))
 }
 if(strict){
   assert.ok(walk.every(a=>a.seen&&a.dist>.28&&Number.isFinite(a.target[0])))
   assert.equal(rows.at(-1).room,'kitchen')
   assert.ok(walk.every(a=>(a.angle||0)<6&&(a.step||0)<.241))
 }
},{width:portrait?537:1016,height:portrait?923:635,safari:args.includes('webkit')})
