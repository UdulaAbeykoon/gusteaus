// Sample before plating with a simulated controller, then play the same
// controls in wall time with the real audio output meter attached.
import {play} from './kitchen-live.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [id='soup-input',...args]=process.argv.slice(2)
await play(id,async(p,shoot,dir)=>{
 const press=k=>p.keyboard.press(k)
 const step=async n=>p.evaluate(n=>{
    const {run:r}=paris,c=r.cooking
    for(let i=0;i<n;i++)paris.sample(1/60,paris.pollController(1/60))
    paris.still(1/60,true)
    return {state:c.state,progress:c.progress,mode:r.chef.mode,spice:c.spice,age:c.age,
       turn:c.sample?.turn,name:c.sample?.name,event:c.sample?.events,
       prompt:document.querySelector('#orders').textContent}
 },n)
 await p.evaluate(()=>{
    const pad={connected:true,mapping:'standard',index:0,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({value:0,pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true})
    window.pad=pad
 })
 const hold=(i,down=true)=>p.evaluate(({i,down})=>Object.assign(pad.buttons[i],{value:Number(down),pressed:down}),{i,down})
 const stick=(x,z)=>p.evaluate(([x,z])=>{pad.axes[0]=x;pad.axes[1]=z},[x,z])
 const tap=async i=>{await hold(i);await step(1);await hold(i,false);return step(1)}
 await tap(12);assert.equal((await step(176)).mode,'cook')
 await stick(-.71,-.71);await step(43);await stick(0,0);await step(15)
 await tap(0);await step(37)
 await hold(0);await step(81);await hold(0,false);await step(4)
 const initial=await tap(15)
 assert.equal(initial.state,'stir')
 assert.equal(initial.spice,1)
 assert.match(initial.prompt,/XTaste/)
 await hold(2)
 assert.equal((await step(29)).state,'sample')
 await stick(1,0)
 const a=await step(41)
 assert.equal(a.turn,1);assert.equal(a.spice,1)
 await stick(0,0)
 await step(94);await shoot('taste',true)
 // Held X must never retrigger once the same spoon is back in the pot.
 const again=await step(198)
 assert.equal(again.state,'stir')
 assert.equal(again.progress,initial.progress)
 await hold(2,false);await step(5)
 await tap(2);await step(121);await tap(0)
 const back=await step(51)
 assert.equal(back.state,'stir');assert.equal(back.progress,initial.progress)
 if(!args.includes('quiet')){
    await press('m')
    await p.evaluate(()=>paris.freeze(false))
    await p.waitForFunction(()=>paris.audio()?.stats().context==='running'&&paris.audio().stats().time>.31)
    await p.evaluate(()=>{
       const a=paris.audio(),m=a.output.context.createAnalyser(),data=new Float32Array(2048)
       a.output.connect(m);m.fftSize=data.length
       window.samples=[]
       function check(){
          const c=paris.run.cooking
          const {time,events}=a.stats()
          m.getFloatTimeDomainData(data)
          let peak=0,rms=0
          for(const n of data){peak=Math.max(peak,Math.abs(n));rms+=n*n}
          samples.push({time,events,state:c.state,sound:c.sample?.events||0,age:c.age,peak,rms:Math.sqrt(rms/data.length)})
          requestAnimationFrame(check)
       }
       check()
    })
    await press('d');await press('x')
    await p.waitForFunction(()=>paris.run.cooking.sample?.events===7)
    await p.waitForFunction(()=>paris.run.cooking.state==='stir')
    const result=await p.evaluate(()=>({data:samples,progress:paris.run.cooking.progress,error:paris.audio().stats().error}))
    assert.equal(result.progress,initial.progress);assert.equal(result.error,'')
    const rows=result.data.filter(r=>r.state==='sample')
    const peak=Math.max(...rows.map(r=>r.peak))
    const events=rows.at(-1).events-rows[0].events
    const rms=Math.sqrt(rows.reduce((a,b)=>a+b.rms*b.rms,0)/rows.length)
    fs.writeFileSync(dir+'/levels.json',JSON.stringify(result.data))
    console.log('Tasting',rows.length,'frames',events,'events',peak,'peak',rms,'RMS')
    assert.ok(rows.length>=28&&peak<1&&rms>.0001)
    assert.ok(events>=7)
    await press('m');await p.evaluate(()=>paris.freeze(true))
 }
 await hold(0);await step(179);await hold(0,false);await step(14)
 assert.equal((await tap(0)).state,'season')
 assert.equal((await step(221)).state,'free')
 const dish=await p.evaluate(()=>paris.run.cooking.carry)
 assert.equal(dish.type,'meal')
 assert.equal(dish.spice,args.includes('quiet')?1:2)
 await shoot('plated',true)
 console.log('Passed D-pad, stick, held X, return and plating')
},{query:'?test',safari:args.includes('webkit')})
