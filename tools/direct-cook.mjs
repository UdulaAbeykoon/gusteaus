// Exercise the hit tests against the rendered camera using browser events.
// Use the actual cooking route for stove 1, and visit the other rings
// from their matching station markers to check both camera directions.
import {pointerPath} from './pointer-path.mjs'
import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import {burners} from '../src/paris/cuisine/stations.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [id='hands',...args]=process.argv.slice(2)
const touch=args.includes('touch'),tall=args.includes('portrait'),web=args.includes('webkit')
const hud=!args.includes('clean'),live=args.includes('live')
const [width,height]=touch?(tall?[390,844]:[844,390]):tall?[681,1124]:[1204,752]
const sites=args.includes('all')?[1,2,0,3,4]:[args.includes('back')?2:1]
await play(id,async(p,shoot,dir)=>{
 const log=[]
 const clock=async(n=1,label='')=>{
    const state=await p.evaluate(({n,base,live})=>{
       const {run:r,engine:e}=paris,c=r.cooking
       for(let i=0;i<n;i++){
          paris.sample(1/60)
          if(live)paris.still(1/60)
       }
       if(!n||!live)paris.still(1/60,!live)
       const t=e.crew.hands.work?.tool
       const gesture=c.gesture
       const ctrl=document.querySelector('#orders')
       const common={state:c.state,selection:c.selection,age:c.age,food:c.food.name,meal:c.carry?.title,site:c.active?.i,
          ingredients:c.carry?.types,gesture:gesture?.kind,turn:gesture?.started,goal:gesture?.goal,hand:gesture?.hand,budget:gesture?.budget,
          angle:c.angle,radius:c.stirRadius,chops:c.chops,cooking:r.chef.inControl,steering:r.yaw,progress:c.progress,
          motion:c.motion,shaft:c.current&&r.broth.pans[c.current.id].shaft,tip:t?.pos.toArray(),hint:ctrl.textContent}
       if(t?.kind==='spoon'&&c.active){
          const v=t.pos.clone(),q=r.chef
          const u=Math.sin(q.a),k=Math.cos(q.a)
          const x=q.x+v.x*k+v.z*u-c.active.x,z=q.z-v.x*u+v.z*k-c.active.z
          common.tipAngle=Math.atan2(x,z)-q.a;common.tipRadius=Math.hypot(x,z)/c.active.radius
       }
       return common
    },{n,base,live})
    if(label)await shoot(label,hud)
    log.push({...state,label})
    if(label||log.length%14===0)fs.writeFileSync(dir+'/readings.json',JSON.stringify(log))
    return state
 }
 const {down,move,up,tap}=await pointerPath(p,touch,web)
 const point=(a=0,rad=0,rod=0)=>p.evaluate(({a,rad,rod,base})=>{
    const {run:r,engine:e}=paris,c=r.cooking,s=c.active,q=r.chef
    const angle=a+q.a,v=rad*(s.radius||1)
    let x=s.x+v*Math.sin(angle),z=s.z+v*Math.cos(angle),y=base+s.y+(s.type==='prep'?.029:0)
    if(rod){
       const t=e.crew.hands.work.tool
       const p=t.pos.clone().set(0,rod,0).applyQuaternion(t.q).add(t.pos)
       x=q.x+p.x*Math.cos(q.a)+p.z*Math.sin(q.a);z=q.z-p.x*Math.sin(q.a)+p.z*Math.cos(q.a);y=p.y+base
    }
    const pt=e.screen({x,y,z})
    return [pt.x*innerWidth,pt.y*innerHeight]
 },{a,rad,rod,base})
 const press=k=>p.keyboard.press(k)
 for(const index of sites){
    const prefix='s'+index
    await press('k');await clock(8)
    await press('Enter');await clock(173)
    if(args.includes('inside')){await press('q');await clock(39)}
    await press('e')
    const b=await clock(43,index===1?'board':'')
    assert.equal(b.state,'select')
    const v=await point(),swipe=.109*Math.min(width,height)
    if(args.includes('interrupt')){
       await down(v);await clock(6)
       await press('Escape');await up();await press('Escape')
       const after=await clock(22)
       assert.equal(after.chops,0);assert.equal(after.gesture,undefined)
       assert.equal(after.state,'select')
    }
    await down(v)
    for(let j=1;j<=5;j++){
       await move([v[0]+j*swipe*.272,v[1]])
       await clock(2)
    }
    await up()
    const item=await clock(9,index===1?'tomato':'')
    assert.equal(item.selection,1,JSON.stringify(item))
    assert.equal(item.chops,0)
    await tap(v)
    const first=await clock(28,index===1?'first':'')
    assert.equal(first.chops,1,JSON.stringify(first))
    await down(v)
    const cutting=await clock(94,index===1?'cutting':'')
    assert.ok(cutting.chops>4)
    await up()
    if(cutting.chops<6){
       const stopped=await clock(21)
       assert.equal(stopped.chops,5)
       await tap(v)
    }
    const bowl=await clock(138,index===1?'bowl':'')
    assert.deepEqual(bowl.ingredients,[1])
    if(index===1){
       await p.keyboard.down('a');await p.keyboard.down('w')
       await clock(57);await p.keyboard.up('a')
       await clock(25);await p.keyboard.up('w')
    }else{
       await p.evaluate(site=>{
          const {run:r}=paris
          Object.assign(r.chef,site.stand);r.chef.place(r.chef)
       },burners[index])
    }
    await clock(20)
    await press('e')
    const start=await clock(132,prefix+'start')
    assert.equal(start.site,index)
    assert.equal(start.state,'stir')
    const a=start.angle,dir=index===2?-1:1
    if(args.includes('interrupt')){
       const off=await point(.68,.581)
       await down(off);await clock(17)
       await press('Escape');await up();await press('Escape')
       const after=await clock(23)
       assert.equal(after.progress,0)
       assert.equal(after.gesture,undefined)
       assert.equal(after.state,'stir')
    }
    const startAt=await point(a,.487)
    await down(startAt)
    const wait=await clock(19)
    assert.equal(wait.gesture,'spoon',JSON.stringify(wait))
    assert.equal(wait.progress,0)
    const turns=args.includes('exact')?40:47
    let best=0,gap=0,mid
    for(let j=1;j<=turns;j++){
       const angle=a+dir*j*Math.PI/10
       const f=await point(angle,.492+.089*Math.sin(angle*2))
       await move(f)
       const v=await clock(4,[6,17,31,46].includes(j)?prefix+'turn'+j:'')
       const error=angle-v.tipAngle
       gap=Math.max(gap,Math.abs(Math.atan2(Math.sin(error),Math.cos(error))))
       best=Math.max(best,Math.abs(v.shaft))
       assert.ok(v.tipRadius<.621&&v.tipRadius>.233)
       if(j===17)mid=v
    }
    await up()
    const done=await clock(24,prefix+'end')
    console.log(index,mid.progress.toFixed(3),best.toFixed(3),gap.toFixed(3),done.progress,done.state)
    assert.ok(mid.progress>.31&&mid.progress<.49)
    assert.ok(best>.5&&gap<.172)
    assert.equal(done.state,'stir')
    assert.equal(done.gesture,undefined)
    assert.equal(done.progress,1)
    assert.ok(Math.abs(done.steering-start.steering)<1e-6)
    await press('d');await clock(5)
    await tap(await point(.246,.412))
    const plated=await clock(197,prefix+'soup')
    assert.deepEqual(plated.ingredients,[1])
    assert.equal(plated.meal,'Tomato velouté')
 }
},{width,height,safari:web,query:'?test',options:touch?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{}})
