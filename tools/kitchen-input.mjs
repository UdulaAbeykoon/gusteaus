// Real touch buttons and a held pointer on the virtual stick. The
// engine samples the same pointer state as the animation frame callback.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {play} from './kitchen-live.mjs'
const [id='cooking-input',...flags]=process.argv.slice(2)
const safari=flags.includes('webkit'),landscape=flags.includes('landscape')
const crepe=!flags.includes('soup'),quiet=!flags.includes('sound')
const width=landscape?844:390,height=landscape?390:844
await play(id,async(page,snap,dir)=>{
 const data=[]
 const tap=async key=>page.locator('#'+key).tap({timeout:3500})
 async function tick(n,name,state){
    const frame=await page.evaluate(n=>{
       for(let j=0;j<n;j++)paris.sample(1/60)
       paris.still(1/60,true)
       const r=paris.run,q=r.chef,c=r.cooking,button=document.getElementById('vault')
       const parts=['toque','vault','use','dive','swing','sample','stick'].map(k=>document.getElementById(k))
       const boxes=parts.filter(el=>el.offsetWidth&&el.offsetHeight).map(el=>el.getBoundingClientRect())
       let blocked=0
       for(const a of boxes)for(const b of boxes){
          if(a===b)continue
          const dx=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))
          const dy=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))
          if(dx*dy>65)blocked++
       }
       return {mode:q.mode,state:c.state,t:r.clock,inside:q.inside,lens:q.cutaway,recipe:c.griddle?.dish?.title||c.carry?.title,
          served:c.count,blocked,x:q.x,z:q.z,button:button.textContent,choice:c.flavour,
          controls:document.getElementById('orders').textContent,following:c.following?.view}
    },n)
    if(name){
       data.push({name,...frame})
       await snap(name,true)
       fs.writeFileSync(dir+'/input.json',JSON.stringify(data))
       assert.equal(frame.blocked,0,name)
    }
    if(state)assert.equal(frame.state,state,name)
    return frame
 }
 async function hold(key,n,name,dx=0,dy=0){
    const a=await page.locator('#'+key).boundingBox()
    assert.ok(a,key+' is hidden')
    await page.mouse.move(a.x+a.width*.5+dx,a.y+a.height*.5+dy)
    await page.mouse.down()
    const result=await tick(n,name)
    await page.mouse.up()
    return result
 }
 const walk=(x,z,n,name)=>{
    const r=41/Math.hypot(x,z)
    return hold('stick',n,name,r*x,-r*z)
 }
 const action=()=>tap('vault')
 await tick(2,'counter')
 if(!quiet){
    await page.keyboard.press('m')
    await page.waitForFunction(()=>paris.audio()?.stats()?.context==='running')
    await page.evaluate(()=>{
       const out=paris.audio().output,meter=out.context.createAnalyser()
       const buffer=new Float32Array(4096)
       out.connect(meter);meter.fftSize=buffer.length
       window.level={peak:0,rms:0}
       function sample(){
          meter.getFloatTimeDomainData(buffer)
          let rms=0
          for(const n of buffer){window.level.peak=Math.max(window.level.peak,Math.abs(n));rms+=n*n}
          window.level.rms=Math.max(window.level.rms,Math.sqrt(rms/buffer.length))
          requestAnimationFrame(sample)
       }
       sample()
    })
 }
 await tap('toque')
 await tick(95,'onHead')
 assert.equal((await tick(82,'hat')).mode,'cook')
 if(flags.includes('inside')){
    await tap('sample')
    assert.equal((await tick(38,'under')).lens,1)
 }
 await hold('swing',34,'peek')
 await tick(39,flags.includes('inside')?'close':null)
 if(crepe){
    await walk(0,1,146,'ranges');await walk(-1,0,67);await tick(15,'griddle')
    await action();await tick(43,'pan','batter')
    await tap('dive');await tick(6,'backAway','free')
    await action();await tick(43,'again','batter')
    const choice=await walk(1,0,11,'filling')
    assert.equal(choice.choice,1)
    await tick(5)
    await walk(-1,0,8)
    await tick(3)
    const hot=await hold('vault',216,'ready')
    assert.equal(hot.state,'readyFlip')
    await tick(19)
    await action();await tick(58,'catch','toss')
    await action();await tick(83,'caught','filling')
    await action();await tick(58,'fold','fold')
    await tick(108,'glaze','glaze')
    await tick(94,'flame','flambe')
    await tick(66);await tick(69,'transfer')
    await tick(73,'readyDish','free')
    await walk(-1,0,73,'leave');await walk(0,-1,113)
    await walk(-1,0,92);await tick(13)
    await walk(0,-1,25)
 }else{
    await action();await tick(42,'board','select')
    await walk(1,0,13);await tick(5)
    await hold('vault',229,'chopped')
    await tick(14,'carry','free')
    await walk(-1,1,57)
    await walk(0,1,25);await tick(24,'copper')
    await action();await tick(104,'pour')
    await hold('vault',192,'stir')
    await tick(14,'finish','stir')
    await action();await tick(81,'scoop')
    await tick(94,'bowl','free')
    await walk(0,-1,28)
    await walk(-1,0,175);await tick(13)
    await walk(0,-1,33)
 }
 const walkUp=await tick(13,'bell')
 if(flags.includes('inside'))assert.equal(walkUp.lens,1)
 await action();await tick(89,'served')
 const complete=await tick(32,'follow','free')
 assert.equal(complete.served,1)
 await action();const shot=await tick(230,'waiter')
 assert.ok(shot.following)
 await action();await tick(24,'back')
 await tap('toque')
 const end=await tick(126,'exit')
 assert.equal(end.mode,'rat')
 assert.equal(end.lens,0)
 if(!quiet){
    const audio=await page.evaluate(()=>({...window.level,...paris.audio().stats()}))
    assert.equal(audio.enabled,true)
    assert.ok(audio.peak<.981&&audio.rms>.0001&&audio.events>=8)
    fs.writeFileSync(dir+'/audio.json',JSON.stringify(audio))
    console.log('peak',audio.peak,'max rms',audio.rms,'events',audio.events)
 }
 console.log(id,crepe?'crêpe':'soup','passed')
},{width,height,safari,query:'?test',options:{isMobile:true,hasTouch:true,deviceScaleFactor:2}})

