// Real gestures over the active service clock, including a walking
// approach to the guest's place. A second pointer can be used to zoom.
import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [id='banquet-input',...flags]=process.argv.slice(2)
const safari=flags.includes('webkit'),landscape=flags.includes('landscape')
const width=landscape?844:390,height=landscape?390:844
await play(id,async(page,snap,dir)=>{
 const frames=[]
 const step=async(n,input,name)=>{
    const state=await page.evaluate(({n,input})=>{
       const {run:r}=paris
       for(let i=0;i<n;i++)if(input)r.step(1/60,input);else paris.sample(1/60)
       paris.still(1/60,true)
       const h=r.interaction
       return {guest:h.current?.reader||h.prompt?.reader,action:h.current?.type,pan:h.current?.pan,
          intro:document.getElementById('orders').textContent,location:r.surface,visible:paris.engine.subject().root.visible}
    },{n,input})
    if(name){await snap(name,true);frames.push({name,...state})}
    return state
 }
 await page.evaluate(()=>{paris.run.warp('dining');paris.run.clock=0})
 await step(9,{z:1});await step(132,{x:1});await page.evaluate(()=>paris.run.jump())
 await step(33,{vault:true,x:1})
 const plate=await step(36,null,'arrive')
 assert.equal(plate.guest,'iris')
 await page.locator('#use').tap()
 const book=await step(50,null,'open')
 assert.equal(book.action,'menu')
 assert.equal(book.visible,false)
 await page.mouse.move(width*.811,height*.42);await page.mouse.down()
 for(let i=0;i<11;i++){
    await page.mouse.move(width*(.811-.059*i),height*.42)
    await step(2)
 }
 await page.mouse.up()
 const right=await step(42,null,'right')
 assert.ok(right.pan>.93)
 await page.locator('#use').tap()
 const out=await step(37,null,'closed')
 assert.equal(out.visible,true)
 assert.equal(out.guest,'iris')
 assert.equal(out.action,undefined)
 fs.writeFileSync(dir+'/input.json',JSON.stringify(frames,null,2))
 console.log(id,'menu, turn, close passed')
},{width,height,safari,query:'?test',options:{isMobile:true,hasTouch:true,deviceScaleFactor:2}})
