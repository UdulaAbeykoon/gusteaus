// Play with the four moving utensils by pointing at actual world positions.
import assert from 'node:assert/strict'
import {play} from './kitchen-live.mjs'
import {pointerPath} from './pointer-path.mjs'
import {base,pastry,fungus} from '../src/paris/house/layout.js'
import {chives,warmer,maple} from '../src/paris/house/mise.js'
import {pinMotion,ladleMotion} from '../src/paris/cuisine/utensils.js'
import {capX,capZ} from '../src/paris/cuisine/champignons.js'
const [id='chef-hands',...args]=process.argv.slice(2),touch=args.includes('touch')
const tall=args.includes('portrait'),safari=args.includes('webkit'),live=args.includes('live')
const [width,height]=args.includes('small')?[320,568]:args.includes('slim')?[384,932]:touch?tall?[390,844]:[844,390]:[1332,827]
let state
const units=Math.min(width,height)*.21
await play(id,async(p,shot,dir)=>{
 const {tap,down,move,up}=await pointerPath(p,touch,safari)
 const click=id=>touch?p.tap('#'+id):p.click('#'+id)
 const tick=async(n,name)=>{
    state=await p.evaluate(({n,live})=>{
       for(let k=0;k<n;k++){paris.sample(1/60);if(live)paris.still(1/60)}
       if(!live||!n)paris.still(1/60,true)
       const r=paris.run,h=r.interaction,b=h.balance
       return {ride:b?.kind,hand:b?.clasp,root:b?.motion?.hand,seat:b?.motion?.seat,
          hx:b?.hx,hz:b?.hz,pull:b?.pull,lean:b?.across,won:b?.won,
          current:h.current?.type,fromLadle:h.current?.fromLadle,press:h.prompt?.type,
          cue:h.prompt?.extra?.type,gone:b?.returning||b?.release,clock:r.clock,
          amount:h.mushrooms.cuts,ready:h.mushrooms.ready,flour:h.fixtures.flour,
          heat:r.broth.pans[5].swim,yaw:r.yaw,angle:r.pitch,zoom:r.zoom}
    },{n,live})
    if(name&&!args.includes('quiet'))await shot(name,true)
    return state
 }
 const aim=async(name,x,y,z)=>{
    const screen=await p.evaluate(([x,y,z])=>{
       const q=paris.engine.screen({x,y,z})
       const u=Math.round(q.x*innerWidth),v=Math.round(q.y*innerHeight)
       return [u,v,document.elementFromPoint(u,v)?.id||'outside']
    },[x,y,z])
    console.log(name,...screen)
    assert.equal(screen[2],'scene')
    return screen.slice(0,2)
 }
 const meet=async name=>{
    await click('pause')
    await click('meet-'+name)
    await tick(28,name)
 }
 await tick(8)
 if(!args.includes('skip-board')){
    await meet('colette')
    assert.equal(state.press,'lesson')
    const mushroom=await aim('cap',capX,base+fungus.y+.032,capZ)
    if(args.includes('cancel')){
       const yaw=state.yaw
       await down(mushroom)
       await move([mushroom[0]-41,mushroom[1]+27]);await up()
       await tick(15,'orbit')
       assert.ok(!state.current&&Math.abs(state.yaw-yaw)>.017)
       await meet('colette')
       if(touch&&!safari){
          const port=await p.context().newCDPSession(p)
          const send=(type,points)=>port.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
          const [x,y]=mushroom,u=[x-85,y-56],v=[x-123,y-99]
          await send('touchStart',[mushroom]);await send('touchStart',[mushroom,u])
          await send('touchMove',[mushroom,v]);await p.waitForTimeout(65)
          await tick(21)
          await send('touchEnd',[]);await tick(14,'zoom')
          assert.ok(!state.current&&Math.abs(state.zoom-1)>.04)
          await meet('colette')
       }
       await down(mushroom)
       await tick(4)
       await p.keyboard.press('Escape')
       await up()
       await click('resume')
       await tick(15)
       assert.ok(!state.current)
    }
    await down(mushroom)
    await tick(153,'slice')
    assert.equal(state.current,'lesson')
    await tick(182,'offered')
    await up()
    assert.equal(state.amount,4)
    assert.ok(state.ready)
 }
 if(!args.includes('skip-chives')){
    await meet('skinner')
    assert.equal(state.press,'chives')
    const point=await aim('green',chives.x-.126,base+warmer.h+maple.h+.031,chives.z+.068)
    await tap(point)
    await tick(78,'grip')
    assert.equal(state.ride,'chives')
    const {hand:a,root:b,yaw}=state
    const tug=await aim('tug',(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)
    await down(tug)
    await move([tug[0]-.603*units,tug[1]+.289*units])
    await tick(26,'lean')
    assert.ok(state.lean<-.39&&state.pull>.11)
    await move([tug[0]+.736*units,tug[1]+.411*units])
    await tick(20,'lever')
    assert.ok(state.lean>.365&&state.pull>.377)
    assert.equal(yaw,state.yaw)
    await tick(36,'snap')
    await up()
    assert.ok(state.won>0)
    await tick(112,'stolen')
 }
 if(!args.includes('skip-pot')){
    await meet('horst')
    const pot=await aim('pot',warmer.x-.093,base+warmer.h+.164,warmer.z)
    await tap(pot)
    await tick(64,'broth')
    assert.equal(state.press,'paddle')
    const bath=await aim('splash',warmer.x+.056,base+warmer.h+.219,warmer.z-.012)
    await tap(bath)
    await tick(56,'splash')
    assert.equal(state.press,'ladle')
    const {seat}=ladleMotion(state.clock,state.heat)
    const dip=await aim('ladle',seat.x,seat.y,seat.z)
    await tap(dip)
    await tick(145,'ride')
    assert.equal(state.ride,'ladle')
    const s=state.seat,yaw=state.yaw
    const origin=await aim('seat',s.x,s.y,s.z)
    await down(origin)
    await move([origin[0]+units*.714,origin[1]-.531*units])
    await tick(28,'tilt')
    assert.ok(state.hx>.327&&state.hz>.267)
    await up()
    assert.equal(state.yaw,yaw)
    await tick(31)
    const spoon=state.seat
    await down(await aim('sip',spoon.x,spoon.y,spoon.z))
    await tick(62,'sip')
    assert.ok(state.fromLadle)
    await up()
    await tick(104)
    const j=state.seat
    await tap(await aim('dip',j.x,j.y,j.z))
    await tick(83,'back')
    assert.ok(!state.ride||state.gone)
 }
 if(!args.includes('skip-pin')){
    await p.evaluate(({x,z,y})=>paris.run.reset({x,z,y,facing:0,yaw:-.338,pitch:.358}),{x:pastry.x,y:base+.91,z:pastry.z+.258})
    await tick(31,'pin')
    assert.equal(state.cue,'rolling')
    const point=async(n=0)=>{
       const m=pinMotion(state.clock,state.clock-state.flour)
       return aim('wood',pastry.x+n*Math.cos(m.yaw),base+m.y,m.z-n*Math.sin(m.yaw))
    }
    await tap(await point(-.037))
    await tick(86,'rolling')
    assert.equal(state.ride,'rolling')
    const grip=await point(-.093)
    const yaw=state.yaw
    await down(grip)
    await move([grip[0]+.776*units,grip[1]-.32*units])
    await tick(25,'push')
    await up()
    assert.equal(state.yaw,yaw)
    assert.ok(state.hx>.39&&state.hz>.175)
    await tick(29)
    await tap(await point(.089))
    await tick(22,'flour')
    assert.equal(state.current,'flour')
 }
 console.log('Passed',width,height,safari?'WebKit':'Chrome')
},{width,height,safari,query:'?test',options:{isMobile:touch,hasTouch:touch}})

