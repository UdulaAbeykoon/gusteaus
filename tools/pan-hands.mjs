// Play both recipes from the opening position, using only pointer
// gestures once the chef has stepped up to the pan.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {stackAt} from '../src/paris/cuisine/confitMotion.js'
import {base} from '../src/paris/house/layout.js'
import {play} from './kitchen-live.mjs'
import {pointerPath} from './pointer-path.mjs'
const [id='skillet',...args]=process.argv.slice(2)
const portrait=args.includes('portrait'),touch=args.includes('touch'),web=args.includes('webkit'),hud=!args.includes('clean')
const live=args.includes('live'),second=args.includes('right'),miss=args.includes('miss')
const [width,height]=portrait?touch?[390,844]:[660,1174]:touch?[844,390]:[1312,818]
const shift=Math.min(width,height)*.137
const between=(a,b,k)=>a.map((v,j)=>v+(b[j]-v)*k)
await play(id,async(p,shoot,dir)=>{
 const key=p.keyboard
 const {move,down,up,tap}=await pointerPath(p,touch,web)
 const log=[]
 const slots=Array.from({length:7},(_,i)=>stackAt(i).toArray())
 async function step(n=1,label){
    const report=await p.evaluate(({n,base,live,label,slots})=>{
       const {run:r,engine:e}=paris,c=r.cooking,h=r.chef
       for(let i=0;i<n;i++){paris.sample(1/60);if(live)paris.still(1/60)}
       if(!n||!live)paris.still(1/60,!live)
       const s=c.active,w=e.crew.hands.work,b=w?.bowl,t=w?.skillet
       const toScreen=(x,y,z)=>{
          const u=e.screen({x,y:base+y,z})
          return [u.x*innerWidth,u.y*innerHeight]
       }
       const project=(v,k=0)=>v&&toScreen(h.x+Math.cos(h.a)*v.x+Math.sin(h.a)*v.z,v.y+k,h.z+Math.cos(h.a)*v.z-Math.sin(h.a)*v.x)
       const g=c.gesture
       return {label,at:r.clock,state:c.state,age:c.age,site:c.active?.i,gesture:g?.kind,phase:g?.phase,u:g?.u,rewind:g?.returning,swipe:g?.swipe,
          held:c.held,fan:c.fan.length,first:c.fan[0],lead:c.lead,progress:c.progress,
          flavour:c.flavour,catch:c.griddle?.catch,side:c.tip,spice:c.spice,meal:c.carry?.title,retained:c.carry?.types,
          camera:r.yaw,selection:c.selection,slots:c.slots,
          stacks:b?.pos&&c.carry?.type==='ingredients'?slots.map(v=>project(b.pos.clone().fromArray(v).add(b.pos),.018)):null,hand:project(w?.right?.hand),bowl:project(b?.pos,.057),tool:project(w?.tool?.pos),
          destination:!s?null:toScreen(s.x,s.y+.062,s.z),griddle:t&&s&&toScreen(s.x+t.pos.x,s.y+.027+t.pos.y,s.z+t.pos.z),
          cake:t?.flying&&s&&toScreen(s.x+t.flying.x,s.y+t.flying.y,s.z+t.flying.z),
          panel:document.querySelector('#orders').textContent}
    },{n,base,live,label,slots})
    log.push(report)
    if(label){await shoot(label,hud);fs.writeFileSync(dir+'/path.json',JSON.stringify(log))}
    return report
 }
 async function locate(){
    await key.press('k');await step(9)
    await key.press('Enter');await step(178)
    if(args.includes('inside')){await key.press('q');await step(38)}
 }
 async function drag(a,b,n=5,dt=3){
    await down(a)
    await step(1)
    for(let i=1;i<=n;i++){await move(between(a,b,i/n));await step(dt)}
    await up()
 }
 const swipe=(v,dir)=>drag(v,[v[0]+dir*shift,v[1]],5,1)
 const walk=async(k,n)=>{await key.down(k);await step(n);await key.up(k)}
 const inFrame=v=>v&&v[0]>=0&&v[0]<width&&v[1]>=0&&v[1]<height
 const state=(r,s)=>assert.equal(r.state,s,JSON.stringify(r))
 if(!args.includes('crepe')){
    await locate()
    await key.press('e');await step(45);await walk('e',237);await step(9)
    await key.down('a');await walk('w',71);await step(54);await key.up('a')
    await step(18);await key.press('e')
    const arm=await step(49,'prep')
    state(arm,'fan')
    assert.ok(inFrame(arm.bowl)&&inFrame(arm.destination))
    await swipe(arm.destination,1)
    const changed=await step(13,'choice')
    assert.equal(changed.lead,1)
    assert.equal(changed.fan,0)
    // First, try a half stroke and return the stack to the bowl.
    await down(changed.bowl);await step(10)
    await move(between(changed.bowl,changed.destination,.42))
    const halfway=await step(21,'half')
    state(halfway,'lay')
    assert.equal(halfway.gesture,'stack')
    assert.ok(halfway.u>.36&&halfway.u<.49)
    await up()
    const home=await step(28,'home')
    state(home,'fan')
    assert.equal(home.fan,0);assert.equal(home.gesture,undefined)
    assert.deepEqual(home.slots,changed.slots)
    await down(home.bowl)
    const pick=await step(14,'pick')
    for(let i=1;i<=8;i++){
       await move(between(home.bowl,home.destination,i/8))
       await step(4,i===4?'lift':undefined)
    }
    const carrying=await step(8,'carrying')
    assert.equal(carrying.gesture,'stack')
    assert.equal(carrying.fan,0)
    await up()
    const first=await step(39,'first')
    state(first,'fan')
    assert.equal(first.fan,4)
    assert.equal(first.first,1)
    let layered
    if(args.includes('stacks')){
       let current=first
       for(const [n,index] of [1,4,3,0,5,2].entries()){
          const point=current.stacks[index]
          assert.ok(inFrame(point),JSON.stringify([index,point]))
          await down(point);const log=await step(13,'picked'+index)
          assert.equal(log.gesture,'stack')
          assert.equal(log.slots[n+1],index)
          for(let j=1;j<=6;j++){await move(between(point,current.destination,j/6));await step(3)}
          await up()
          current=await step(61,'placed'+index)
          assert.equal(current.fan,(n+2)*4)
       }
       assert.deepEqual(current.slots,[6,1,4,3,0,5,2])
       state(current,'baste')
       await down(current.destination)
       layered=await step(88,'layered')
    }else{
    await tap(first.destination)
    const two=await step(54,'two')
    assert.equal(two.fan,8)
    await down(two.destination)
    layered=await step(296,'layered')
    }
    assert.equal(layered.fan,28)
    state(layered,'baste')
    assert.ok(layered.progress>.3&&layered.progress<.65)
    await up();const paused=await step(36,'baste')
    await down(paused.destination)
    const browned=await step(180,'browned')
    await up()
    state(browned,'baste');assert.equal(browned.progress,1)
    await step(9)
    await swipe(browned.destination,-1)
    const salted=await step(12,'chives')
    assert.equal(salted.spice,3)
    await tap(salted.destination);await step(34,'dress')
    const result=await step(154,'lifted')
    assert.equal(result.meal,'Ratatouille')
    assert.ok(Math.abs(result.camera-arm.camera)<1e-6)
    console.log('Ratatouille',layered.fan,salted.spice,arm.bowl.map(Math.round),carrying.u)
 }
 if(!args.includes('confit')){
    await locate()
    await walk('w',146);await walk(second?'d':'a',second?94:67)
    await step(17);await key.press('e')
    let arm=await step(52,'pan')
    state(arm,'batter')
    assert.ok(inFrame(arm.griddle))
    await swipe(arm.griddle,1)
    const next=await step(11,'berry')
    state(next,'batter');assert.equal(next.flavour,1)
    await swipe(next.griddle,-1)
    arm=await step(10)
    const handle=!inFrame(arm.hand)||!args.includes('handle')?arm.griddle:arm.hand
    await down(handle)
    const mix=await step(55,'mix')
    state(mix,'ladleful');assert.equal(mix.gesture,'pan')
    const roll=await step(67,'roll')
    state(roll,'round')
    await move([handle[0]+(handle[0]>width*.55?-shift:shift),handle[1]])
    await step(55,'gold')
    const toss=await step(75,'toss')
    state(toss,'readyFlip')
    await up();await step(13)
    await drag(toss.griddle,[toss.griddle[0],toss.griddle[1]-shift],4,2)
    const flick=await step(21,'flick')
    state(flick,'toss')
    await step(21,'up')
    const peak=await step(15,'peak')
    assert.ok(inFrame(peak.cake),JSON.stringify(peak))
    if(!miss)await tap(peak.cake)
    await step(11,'fall')
    const caught=await step(24,'caught')
    state(caught,'settle')
    assert.equal(caught.catch,miss?'rim':'clean')
    let sauce=await step(36,'down')
    if(miss){
       state(sauce,'rim')
       await tap(sauce.griddle)
       await step(27,'shake')
       sauce=await step(42,'recovered')
    }
    state(sauce,'filling')
    if(args.includes('chocolate')){
       await swipe(sauce.griddle,-1)
       sauce=await step(10,'chocolate')
       assert.equal(sauce.flavour,2)
    }
    await tap(sauce.griddle)
    const fold=await step(49,'fold')
    state(fold,'fold')
    await step(108,'glaze')
    if(!args.includes('chocolate')){
       const flames=await step(76,'flames')
       state(flames,'flambe')
       const pivot=args.includes('handle')&&inFrame(flames.hand)?flames.hand:flames.griddle
       await down(pivot);await move([pivot[0]-shift,pivot[1]])
       const left=await step(28,'left')
       await move([pivot[0]+shift,pivot[1]])
       const right=await step(32,'right')
       await up()
       assert.ok(left.side<-.51&&right.side>.51,JSON.stringify([left,right]))
       await step(67)
    }else await step(80)
    await step(41,'transfer')
    const result=await step(86,'done')
    assert.equal(result.meal,args.includes('chocolate')?'Crêpe au chocolat':'Crêpe Suzette')
    assert.ok(Math.abs(result.camera-arm.camera)<1e-6)
    console.log(result.meal,result.flavour,caught.catch,arm.site,peak.cake.map(Math.round))
 }
},{width,height,safari:web,query:hud?'?test':'?test&clean',options:touch?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{}})
