// Browser regression for the visible camera, using real keyboard and mouse events.
// Sample at the same simulation times so that drag handoffs can be compared
// independently of the display refresh rate.
import {play} from './kitchen-live.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [id='look-around',...flags]=process.argv.slice(2)
const check=!flags.includes('report'),shots=flags.includes('shots')
const results=[],issues=[]
const deg=180/Math.PI
const change=(a,b)=>Math.acos(Math.min(1,Math.abs(a.rot.reduce((s,v,i)=>s+v*b.rot[i],0))))*2*deg
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const pos=(a,b)=>Math.hypot(...a.cam.map((x,i)=>x-b.cam[i]))
await play(id,async(p,shoot,dir)=>{
 const key=p.keyboard,mouse=p.mouse
 const frames=(n=1,hard=false,snap=false)=>p.evaluate(({n,hard,snap})=>{
   const out=[]
   const {run:r,engine:e}=paris
   for(let i=0;i<n;i++){
     paris.sample(1/60)
     if(snap&&i<n-1)continue
     paris.still(1/60,hard&&i===n-1)
     const {cam}=e.subject()
     const a=cam.getWorldDirection(cam.position.clone())
     out.push({yaw:Math.atan2(a.x,-a.z),pitch:-Math.asin(a.y),rot:cam.quaternion.toArray(),
        cam:cam.position.toArray(),fov:cam.fov,state:r.interaction.current?.type||r.cooking.active&&r.cooking.state||r.chef.mode,
        sim:[r.yaw,r.pitch,r.zoom],zoom:r.cooking.viewZoom,dist:e.stats().distance,focus:e.stats().focus,cutaway:r.chef.cutaway})
   }
   return out
 },{n,hard,snap})
 const skip=async(n,hard=false)=>(await frames(n,hard,true)).at(-1)
 const reset=async(k='k')=>{
   await key.press(k)
   await p.evaluate(()=>paris.run.clock=0)
   return skip(14,true)
 }
 const describe=(name,arr)=>{
   const compare=arr.slice(1).map((b,i)=>({
     i:i+1,d:change(arr[i],b),m:pos(arr[i],b),f:Math.abs(b.fov-arr[i].fov)}))
   const peak=compare.reduce((a,b)=>a.d>b.d?a:b)
   const last=arr.at(-1)
   const row={name,phase:last.state,first:+compare[0].d.toFixed(2),worst:+peak.d.toFixed(2),at:peak.i,
     step:+Math.max(...compare.map(a=>a.m)).toFixed(3),lens:+Math.max(...compare.map(a=>a.f)).toFixed(2),
     yaw:+(delta(arr[0].yaw,last.yaw)*deg).toFixed(2),pitch:+((last.pitch-arr[0].pitch)*deg).toFixed(2)}
   results.push({row,arr})
   console.log(name,row.phase,'first/peak',row.first,row.worst,'m',row.step,'fov',row.lens,'yaw/pitch',row.yaw,row.pitch)
   return row
 }
 const expect=(value,message)=>{if(!value)issues.push(message)}
 const drag=async(name,from,{x=88,y=314,dx=62,dy=39,button='left',ticks=8}={})=>{
   await mouse.move(x,y);await mouse.down({button})
   const history=[from]
   for(let i=1;i<=ticks;i++){
      await mouse.move(x+dx*i/ticks,y+dy*i/ticks)
      history.push(...await frames())
   }
   await mouse.up({button})
   history.push(...await frames(9))
   const row=describe(name,history)
   expect(Math.sign(dx)*row.yaw>1,name+' horizontal')
   expect(Math.sign(dy)*row.pitch>.6,name+' vertical')
   if(shots)await shoot(name)
   return row
 }
 await drag('kitchen',await reset())
 await drag('right-button',await reset(),{button:'right',dx:-67,dy:-25,x:763,y:500})
 await drag('roof',await reset('r'))
 // The tomato is close enough to push directly from the opening shot.
 const opening=await reset()
 const tomato=await p.evaluate(()=>{
   const {run:r,engine:e}=paris
   const {x,z,item}=r.interaction.select(r,o=>o.type==='nudge'?0:-1)
   const s=e.screen({x,y:item.b.y0+.51*item.h,z})
   return [s.x*innerWidth,s.y*innerHeight]
 })
 await mouse.click(...tomato)
 const shove=await frames(39)
 const push=describe('tomato',[opening,...shove])
 expect(shove.some(f=>f.state==='nudge')&&push.first<5&&push.lens<2&&push.worst<9,'pushing the tomato cut the camera')
 await reset('l')
 await key.down('x')
 const sniff=await skip(65)
 await key.up('x')
 await key.press('e')
 const windowBite=describe('window-bite',[sniff,...await frames(47)])
 expect(windowBite.phase==='taste'&&windowBite.first<5&&windowBite.worst<9,'window taste cut the camera')
 for(const method of ['drag','move','jump','hat']){
   await reset();await key.press('e')
   const before=(await frames(56)).at(-1)
   if(shots)await shoot(method+'-begin')
   let row
   if(method==='drag'){
     row=await drag('over-bite',before,{dx:48,dy:32})
     expect(row.phase==='taste','orbit interrupts eating')
   }else{
     const publicKey={move:'a',jump:'Space',hat:'Enter'}[method]
     await key.down(publicKey)
     const seq=[before,...await frames(32)]
     await key.up(publicKey)
     row=describe('interrupt-'+method,seq)
   }
   expect(row.first<8&&row.lens<3,method+' cuts out of the close-up')
 }
 await reset()
 await key.down('a');await frames(2);await key.press('e');const walking=await skip(1)
 await key.up('a')
 const stopped=await skip(24)
 console.log('moving bite',walking.state,stopped.state)
 expect(stopped.state==='taste','lost bite on key release')
 await reset();await key.press('Enter');await skip(184,true)
 await key.press('q')
 const inside=(await frames(38)).at(-1)
 await drag('inside',inside,{button:'right',x:610,y:360,dx:49,dy:44})
 await key.press('e')
 const board=await skip(56)
 const boardMove=await drag('board',board,{button:'right',x:651,y:428,dx:72,dy:-37})
 expect(boardMove.phase==='select','right drag cut the food')
 const beforeWheel=results.at(-1).arr.at(-1)
 await mouse.wheel(0,-145)
 await p.waitForFunction(()=>paris.run.cooking.viewZoom<.9,null,{timeout:2500})
 const closer=await skip(4)
 expect(pos(beforeWheel,closer)>.04&&closer.zoom<beforeWheel.zoom,'station wheel did not move the lens')
 expect(closer.sim[2]===beforeWheel.sim[2]&&closer.state==='select','station zoom changed the walking camera or work')
 await key.press('q')
 const quit=describe('leave-board',[closer,...await frames(35)])
 expect(quit.first<5&&quit.phase==='cook','leaving changed perspective abruptly')
 expect(results.at(-1).arr.at(-1).sim[2]===board.sim[2],'walking zoom changed on exit')
 // Go straight back to work before the wide shot has settled.
 await key.press('e');await skip(51)
 await key.press('q')
 const backing=(await frames(4)).at(-1)
 await key.press('e')
 const resume=describe('resume-board',[backing,...await frames(41)])
 expect(resume.first<5&&resume.lens<3&&resume.phase==='select','reopening the board cut the camera')
 await key.press('Enter')
 const down=describe('dismount',[results.at(-1).arr.at(-1),...await frames(36)])
 expect(down.phase==='lower'&&down.first<5&&down.lens<3,'jumping down from a station cut the camera')
 fs.writeFileSync(dir+'/motion.json',JSON.stringify({results,issues}))
 console.log('issues',issues.join(', ')||'none')
 if(check)assert.deepEqual(issues,[])
},{width:1280,height:800,safari:flags.includes('webkit')})
