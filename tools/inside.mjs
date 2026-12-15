// Move through the real input layer. Pick from the animated hand joints
// independently of the projected hair used to route the player's press.
import {play} from './kitchen-live.mjs'
import {grasp} from '../src/paris/trapeze.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [id='strings',...flags]=process.argv.slice(2)
const touch=flags.includes('touch'),webkit=flags.includes('webkit'),live=flags.includes('live')
const [width,height]=touch?flags.includes('wide')?[844,390]:[390,844]:[1472,920]
await play(id,async(p,shoot,dir)=>{
 const events=[],keys=p.keyboard
 const driver=touch&&!webkit?await p.context().newCDPSession(p):null
 const mouse=async(type,x,y)=>{
    if(driver)return driver.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y,id:1}]})
    if(type==='Start'){await p.mouse.move(x,y);await p.mouse.down()}
    else if(type==='Move')await p.mouse.move(x,y,{steps:7})
    else await p.mouse.up()
 }
 const cmd=async(key,button)=>touch?p.locator('#'+button).tap({timeout:4000}):keys.press(key)
 async function advance(n,name=null){
    const rows=await p.evaluate(({live,n,name,grasp})=>{
       const data=[],by=id=>document.getElementById(id)
       for(let i=0;i<n;i++){
          const {engine:e,run:r}=paris,q=r.chef
          paris.sample(1/60)
          if(i<n-1&&!live)continue
          paris.still(1/60)
          const {root,cam}=e.subject()
          const {linguini}=e.crew
          const hat=linguini.face.hat.root
          const seam=hat.getObjectByName('Doublure de lin')
          const path=e.crew.curls.handles()
          const v=root.position.clone()
          const screen=o=>{const a=e.screen(o);return [a.x*innerWidth,a.y*innerHeight]}
          const hands=['L','R'].map((side,j)=>{
             const paw=root.getObjectByName('FrontPaw'+side)
             const point=paw.localToWorld(v.set(0,grasp.y,grasp.z))
             const pos=screen(point)
             const grip=path[j]?.points[1]
             return {pos,gap:grip?.distanceTo(point),y:hat.worldToLocal(point).y}
          })
          const head=screen(root.getObjectByName('Snout').getWorldPosition(v))
          const hatDistance=cam.position.distanceTo(e.crew.hands.bonnet)
          const notices=['sample','vault','stick','dive','swing','toque'].map(by).filter(e=>e.offsetHeight>0)
          const service=by('service').getBoundingClientRect()
          const conflict=notices.filter(el=>{
             const b=el.getBoundingClientRect()
             return Math.min(b.right,service.right)-Math.max(b.left,service.left)>.5&&Math.min(b.bottom,service.bottom)-Math.max(b.top,service.top)>.5
          }).map(el=>el.id)
          data.push({name:i===n-1?name:null,t:r.clock,x:q.x,z:q.z,pull:q.pull,look:q.look,a:q.a,yaw:r.yaw,zoom:r.zoom,speed:q.speed,mode:q.mode,
             state:r.cooking.state,active:!!r.cooking.active,cut:q.cutaway,lining:seam.visible,visible:root.visible,eyes:head,hands,
             orient:cam.quaternion.toArray(),camera:cam.position.toArray(),hatDistance,conflict})
       }
       return data
    },{live,n,name,grasp})
    events.push(...rows)
    if(name){
       fs.writeFileSync(dir+'/moves.json',JSON.stringify(events))
       if(!flags.includes('quiet'))await shoot(name,true)
    }
    return rows.at(-1)
 }
 await p.evaluate(()=>{const r=paris.run;r.warp('kitchen');r.clock=0;paris.still(1/60,true)})
 await advance(2,'ready')
 await cmd('Enter','toque')
 const wide=await advance(163,'wide')
 assert.equal(wide.mode,'cook')
 await cmd('q','sample')
 const close=await advance(40,'inside')
 assert.ok(close.visible&&close.lining&&close.cut===1)
 const span=Math.min(width,height)*.147
 for(const j of [0,1]){
    const start=await advance(5)
    const [x,y]=start.hands[j].pos
    await mouse('Start',x,y)
    const hook=await advance(7,'grab'+j)
    assert.equal(Math.sign(hook.pull),j?-1:1,'Captured the opposite hand or no hand')
    assert.ok(hook.hands[j].y-start.hands[j].y>5)
    await mouse('Move',x+(j?-1:1)*span,y)
    const moving=await advance(21,'steer'+j)
    assert.ok(Math.abs(moving.yaw-start.yaw)<.00001,'Orbit stole a curl drag')
    assert.ok((moving.x-start.x)*(j?-1:1)>.39,'Drag did not move the chef')
    assert.ok(Math.abs(moving.pull)>.96)
    await mouse('End')
    const stop=await advance(32,'stop'+j)
    assert.ok(stop.speed<.035&&Math.abs(stop.pull)<.01)
 }
 await mouse('Start',width*.236,height*.324)
 await mouse('Move',width*.236+62,height*.324)
 await mouse('End')
 const orbit=await advance(24,'orbit')
 assert.ok(Math.abs(orbit.yaw-close.yaw)>.182)
 await cmd(' ','vault')
 const action=await advance(39,'board')
 assert.equal(action.state,'select')
 assert.ok(!action.lining)
 await cmd('q','dive')
 const again=await advance(34,'back')
 assert.equal(again.state,'free')
 assert.ok(again.lining)
 await cmd('Enter','toque')
 const down=await advance(125,'floor')
 assert.equal(down.mode,'rat')
 assert.ok(!down.lining)
 const held=events.filter(f=>f.visible&&f.lining&&!f.active&&f.mode==='cook'&&f.cut>.95)
 assert.ok(held.length>=7)
 const pop=held.filter(f=>[...f.hands.map(h=>h.pos),f.eyes].some(([x,y])=>x<0||y<0||x>=width||y>=height))
 const gap=Math.max(...held.flatMap(f=>f.hands.map(h=>h.gap)))
 const conflicts=events.filter(f=>f.conflict.length)
 console.log(id,held.length,'visible frames, off-screen',pop.length,'worst grip (mm)',(1000*gap).toFixed(4),'overlap',conflicts.length)
 assert.ok(gap<.00002)
 if(flags.includes('strict')){
    assert.equal(pop.length,0)
    assert.equal(conflicts.length,0)
 }
},{width,height,query:'?test',safari:webkit,options:touch?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}})

