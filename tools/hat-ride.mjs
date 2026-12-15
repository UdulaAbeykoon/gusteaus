import fs from 'node:fs'
import {play} from './kitchen-live.mjs'
import assert from 'node:assert/strict'
const [id='hat',...args]=process.argv.slice(2)
const portrait=args.includes('portrait'),live=args.includes('live')
const custom=args.find(e=>e.startsWith('shots='))?.slice(6)?.split(',')?.map(Number)
const marks=custom?[...new Set([0,...custom,...(custom.some(n=>n>322)?[322]:[])])].sort((a,b)=>a-b):[0,4,9,15,22,31,38,46,52,63,72,82,89,94,99,104,108,112,119,124,130,137,143,146,159,172,192,202,211,222,229,238,248,265,292,310,322,334,341,353,361,371,385,397,408,419,431]
await play(id,async(p,shoot,dir)=>{
 const records=[]
 await p.evaluate(args=>{
    const r=paris.run
    r.warp('kitchen');r.clock=0
    const floor=args.includes('floor')
    if(floor){
       const {x,z}=r.chef
       r.reset({x:x-1.179,y:r.pos.y-.91,z:z-.539,yaw:1.832,pitch:-.49,facing:1.832},true)
    }
    if(args.includes('full'))r.cooking.carry={type:'meal',pan:0,title:'Essai',spice:1,types:[2]}
    paris.still(1/60,true)
 },args)
 let last=0
 for(const n of marks){
    if(last===0&&n)await p.keyboard.press('Enter')
    if(last<=322&&n>322)await p.keyboard.press('Enter')
    const res=await p.evaluate(({last,n,live})=>{
       const frames=[],r=paris.run,e=paris.engine
       for(let k=last+1;k<=n;k++){
          const sniff=k>164&&k<211
          const x=(k>273&&k<=311)?1:0
          const z=(k>229&&k<=292)?1:0
          r.step(1/60,{x,z,sniff})
          if(k!==n&&!live)continue
          paris.still(1/60,!live)
          const {cam,root}=e.subject(),crew=e.crew
          const foot=crew.linguini.joints.LeftFoot
          const joints=e.rig()
          const tag=v=>v.toArray()
          const frame={k,state:r.chef.mode,angle:r.chef.a,depart:r.chef.exit,q:[r.chef.x,r.chef.z],p:{...r.pos},joints,eye:tag(cam.position),heading:tag(cam.quaternion),view:cam.fov,focus:e.stats().focus,root:tag(root.position),visible:root.visible,foot:tag(foot.getWorldPosition(root.position.clone())),error:[crew.linguini.left.state,crew.linguini.right.state].map(s=>s.error)}
          for(const [key,val] of Object.entries(crew.hands))if(val?.isVector3)frame[key]=tag(val)
          const face=crew.linguini.face
          const anchor=root.position.clone().fromArray(joints.Head)
          anchor.lerp(root.position.clone().fromArray(joints.Snout),.431)
          frame.target=tag(face.root.worldToLocal(anchor))
          frame.gaze=face.gaze?.value.toArray()
          frame.lids=[...face.root.getObjectByName('Regard').morphTargetInfluences]
          const local=pt=>face.root.worldToLocal(root.position.clone().fromArray(pt))
          const marks=Object.values(joints).map(local)
          const tip=root.position.clone().set(0,83,144)
          frame.gap=Math.min(...marks.map(v=>tip.distanceTo(v)))
          frame.tip=local(joints.Snout).toArray()
          frame.dir=tag(cam.quaternion.clone().invert().multiply(crew.hands.crown))
          const tools=crew.tools
          if(r.cooking.carry){
             if(!tools.motion.visible||!tools.platter.bowl.visible)throw Error('Unattended bowl')
             frame.bowl=tag(tools.platter.bowl.getWorldPosition(root.position.clone()))
          }
          frame.tail=e.tail()
          frames.push(frame)
       }
       return frames
    },{last,n,live})
    records.push(...res)
    await shoot('n'+n,args.includes('hud'))
    last=n
 }
 fs.writeFileSync(dir+'/ride.json',JSON.stringify(records))
 const phases=records.filter((e,i,a)=>!i||a[i-1].state!==e.state).map(v=>v.state+'@'+v.k)
 console.log(records.length,phases,'min and max focus',Math.min(...records.map(v=>v.focus)),Math.max(...records.map(v=>v.focus)))
 for(const v of records)assert.ok([...v.eye,...v.root,...v.palm].every(Number.isFinite))
 if(!custom)assert.deepEqual(phases.map(s=>s.split('@')[0]),['lift','cook','lower','rat'])
 if(live){
   const i=records.findIndex(q=>q.state==='rat')
   if(i>0){
     const a=records[i-1],b=records[i]
     const gap=p=>Math.hypot(...a[p].map((x,k)=>x-b[p][k]))
     console.log('landing deltas (mm)',...['eye','pupils','root'].map(p=>+(gap(p)*1000).toFixed(3)))
     assert.ok(gap('pupils')<.022&&gap('eye')<.026&&gap('root')<.018,'discontinuous landing')
   }
 }
},{...(portrait?{width:714,height:1253}:{}),query:args.includes('hud')?'?test':'?test&clean',safari:args.includes('webkit')})
