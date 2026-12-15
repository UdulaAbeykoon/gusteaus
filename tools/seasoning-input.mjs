import {play} from './kitchen-live.mjs'
import assert from 'node:assert/strict'
const [id='shakers',...args]=process.argv.slice(2)
const touch=args.includes('touch'),live=args.includes('live'),webkit=args.includes('webkit'),wide=args.includes('wide')
const [width,height]=touch?(wide?[844,390]:[390,844]):[1280,800]
await play(id,async(p,shoot)=>{
 const step=async(n,name)=>{
    const state=await p.evaluate(({n,live})=>{
       const {run:r}=paris,h=r.interaction
       for(let i=0;i<n;i++){
          paris.sample(1/60)
          if(live)paris.still(1/60)
       }
       if(!live)paris.still(1/60,true)
       const s=h.dynamics.seasoning.find(t=>!t.salt)
       return {prompt:h.prompt?.label,alt:h.prompt?.extra?.label,type:h.current?.type,aim:h.current?.aim,
          x:r.pos.x,y:r.pos.y,z:r.pos.z,pass:s?.pass,n:s?.load,inAir:s?.grains.filter(p=>p.active&&p.at<r.clock&&p.y-p.level>.015).length}
    },{n,live})
    if(name)await shoot(name,true)
    return state
 }
 const key=async(k,n,name)=>{
    await p.keyboard.down(k)
    const state=await step(n,name)
    await p.keyboard.up(k)
    return state
 }
 const tap=async(q=false)=>{
    if(touch)await p.locator(q?'#sample':'#use').tap({timeout:4300})
    else await p.keyboard.press(q?'q':'e')
 }
 for(const taste of args.includes('quick')?[false]:[false,true]){
    const label=taste?'taste':'puff'
    await p.keyboard.press('k')
    await step(19,label+'start')
    await key('a',41)
    await key('s',13)
    const prompt=await step(17,label+'arrival')
    console.log(label,JSON.stringify(prompt))
    assert.match(prompt.prompt,/pepper mill/)
    await tap()
    await step(26,label+'lean');await step(27,label+'spill')
    const choice=await step(93,label+'choose')
    assert.equal(choice.prompt,'Sniff the pepper')
    if(touch)assert.equal(await p.locator('#use').textContent(),'Sneeze')
    assert.match(choice.alt,/black pepper/)
    await tap(taste)
    if(taste){
       const result=await step(62,label+'try')
       assert.equal(result.n,392)
       await step(17,label+'sneeze')
    }else{
       const aim=await key('d',70,label+'ready')
       assert.ok(aim.aim>.85)
       const flight=await step(9,label+'sneeze')
       assert.ok(flight.inAir>24)
       await step(5,label+'flight')
    }
    const finish=await step(123,label+'rest')
    console.log(label,JSON.stringify(finish))
    assert.equal(finish.inAir,0)
    assert.equal(finish.pass,1)
 }
},{width,height,query:'?test',safari:webkit,options:touch?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}})
