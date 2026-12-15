// The same actions must work when a thumb remains on the use button.
import {play} from './kitchen-live.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {capX,capZ,serviceSpot} from '../src/paris/cuisine/champignons.js'
import {fungus,base} from '../src/paris/house/layout.js'
const [id='worktop-input',...args]=process.argv.slice(2)
const webkit=args.includes('webkit'),wide=args.includes('wide')
const [width,height]=wide?[844,390]:[390,844]
const marks=Array.from({length:5},(_,i)=>{const {x,y,z}=serviceSpot(i);return [x,base+y,z]})
await play(id,async(p,shoot,dir)=>{
 const log=[]
 const tick=async(n,name)=>{
    const row=await p.evaluate(({n,points,live,name})=>{
       const {run:r,engine:e}=paris,h=r.interaction,m=h.mushrooms
       for(let i=0;i<n;i++){
          paris.sample(1/60)
          if(live&&i<n-1)paris.still(1/60,false)
       }
       paris.still(1/60,!live)
       const read=id=>document.querySelector(id)
       const visible=q=>q.offsetWidth&&q.offsetHeight&&!q.hidden?q.textContent:''
       const p=points.map(([x,y,z])=>e.screen({x,y,z}))
       const dot=read('#use').getBoundingClientRect()
       return {name,p,held:h.provision,cmd:h.prompt?.type,inside:h.current?.type,steps:m.cuts,phase:m.stroke,waiting:m.offered,ready:m.ready,
          act:visible(read('#use')),alt:visible(read('#sample')),hint:read('#orders').textContent,hit:[dot.x+.5*dot.width,dot.y+.5*dot.height]}
    },{n,name,points:marks,live:args.includes('live')})
    log.push(row);writeFileSync(dir+'/work.json',JSON.stringify(log))
    if(name&&args.includes('shots'))await shoot(name,true)
    return row
 }
 const tap=other=>p.locator(other?'#sample':'#use').tap({timeout:4200})
 const start=async()=>{
    await p.evaluate(()=>{
       const r=paris.run;r.warp('kitchen');r.clock=0
       for(let i=0;i<83;i++)r.step(1/60,{x:1})
    })
    const at=await tick(15,'plates')
    assert.equal(at.alt,'Prep')
    await tap(true)
    const a=await tick(129,'prep')
    assert.equal(a.inside,'lesson')
    assert.equal(a.act,'Slice')
    assert.equal(a.alt,'Leave')
 }
 await start()
 await tap()
 const b=await tick(53,'one')
 assert.equal(b.steps,1)
 const [x,y]=b.hit
 let lift
 if(webkit){
    await p.mouse.move(x,y);await p.mouse.down()
    lift=()=>p.mouse.up()
 }else{
    const cdp=await p.context().newCDPSession(p)
    const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',[{x,y}])
    lift=()=>send('touchEnd',[])
 }
 await tick(49,'more')
 const done=await tick(58,'offer')
 await lift()
 assert.equal(done.steps,4)
 const plate=await tick(121,'ready')
 assert.equal(plate.waiting,true)
 assert.equal(plate.act,'Taste')
 assert.equal(plate.alt,'Carry')
 assert.ok(plate.p.every(q=>q.x>.029&&q.x<.971&&q.y>.076&&q.y<.916))
 await tap(true)
 const snack=await tick(72,'snack')
 assert.equal(snack.held.food,6)
 assert.equal(snack.held.cap,4)
 await tap()
 const eat=await tick(125,'after')
 assert.ok(!eat.held)
 await start()
 await tap(true)
 const leave=await tick(12,'leave')
 assert.equal(leave.inside,undefined)
 const plate2=await tick(260,'left')
 assert.ok(plate2.ready&&!plate2.waiting)
 console.log(width,height,'tap, hold, carry, taste, break away passed')
},{safari:webkit,width,height,query:'?test',options:{deviceScaleFactor:2,hasTouch:true,isMobile:true}})

