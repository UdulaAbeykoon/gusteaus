import {play} from './kitchen-live.mjs'
import {pointerPath} from './pointer-path.mjs'
import {burners} from '../src/paris/cuisine/stations.js'
import {base} from '../src/paris/house/layout.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [id='rosette',...args]=process.argv.slice(2)
const touch=args.includes('touch'),tall=args.includes('portrait'),web=args.includes('webkit'),live=args.includes('live')
const hud=!args.includes('clean'),small=args.includes('small')
const [width,height]=touch?(tall?(small?[320,568]:[390,844]):[844,390]):[1320,824]
const sites=args.includes('all')?[1,2,0,3,4]:[args.includes('back')?2:1]
await play(id,async(p,shot,dir)=>{
 const log=[]
 const {down,move,up,tap}=await pointerPath(p,touch,web)
 const press=k=>p.keyboard.press(k)
 const clock=async(n,k='')=>{
    const state=await p.evaluate(({n,live})=>{
       const {run:r,engine:e}=paris,c=r.cooking,q=r.chef
       for(let i=0;i<n;i++){
          paris.sample(1/60)
          if(live)paris.still(1/60)
       }
       if(!live||!n)paris.still(1/60,true)
       const dish=e.crew.tools.platter,actor=e.crew.linguini
       const world=dish.bowl.localToWorld(dish.bowl.position.clone().set(0,.071,0))
       const v=e.screen(world)
       const p=c.piping,t=e.crew.hands.work?.tool
       const art=(c.carry||c.last)?.art
       const {position:pos,fov}=e.subject().cam
       const dinner=c.orders.atSeat('judge')?.served
       const b=e.guestPose().runner.china.get('judge')?.bowl
       const served=b?.getObjectByName('Dressage')
       let ripple=0
       const strip=served?.getObjectByName('Filet de crème')
       if(strip?.visible&&dinner?.art){
          const v=strip.geometry.attributes.position
          for(const [i,d] of dinner.art.dots.entries()){
             const x=.5*(v.getX(i*10)+v.getX(i*10+9))
             const z=.5*(v.getZ(i*10)+v.getZ(i*10+9))
             ripple=Math.max(ripple,Math.hypot(x-d.x,z-d.z))
          }
       }
       return {state:c.state,age:c.age,site:c.active?.i,carry:c.carry?.title,progress:c.progress,
          centre:[v.x,v.y],distance:pos.distanceTo(world),fov,spice:c.spice,drawing:c.custom,points:art?.dots.length,
          at:art?.dots.at(-1),tip:p&&[p.x,p.z],hand:t?.kind,grip:actor.right.state,rest:p?.rest,
          queue:p?.queue.length,ink:p?.ink,control:c.gesture?.kind,heading:r.yaw,
          guest:!!dinner,delivered:dinner?.art?.dots.length,phase:c.orders.q,
          ripple,angle:b?.rotation.y,design:served?.visible&&served.children.filter(g=>g.visible).length,
          show:c.following?.view}
    },{n,live})
    log.push({k,...state})
    if(k){
       fs.writeFileSync(dir+'/replay.json',JSON.stringify(log))
       if(!args.includes('quiet')||/heart|draw|place|taste/.test(k))await shot(k,hud)
    }
    return state
 }
 const inside=async(x,z)=>p.evaluate(({x,z})=>{
    const e=paris.engine,b=e.crew.tools.platter.bowl
    const pt=e.screen(b.localToWorld(b.position.clone().set(x,.071,z)))
    return [innerWidth*pt.x,innerHeight*pt.y]
 },{x,z})
 const button=sel=>p.locator(sel).boundingBox().then(b=>[b.x+.5*b.width,b.y+.5*b.height])
 if(args.includes('music')){await press('m');await press('i')}
 for(const index of sites){
    const tag='pot'+index+'-'
    await press('k');await clock(11);await press('Enter');await clock(173)
    if(args.includes('inside')){await press('q');await clock(38)}
    if(index===1){
       await press('e');await clock(48);await press('d')
       await p.keyboard.down('e');await clock(193);await p.keyboard.up('e')
       await p.keyboard.down('w');await p.keyboard.down('a')
       await clock(57);await p.keyboard.up('a');await clock(25);await p.keyboard.up('w');await clock(17)
    }else{
       await p.evaluate(spot=>{
          const q=paris.run.chef
          Object.assign(q,spot);q.place(q)
       },burners[index].stand)
       await clock(15)
    }
    await p.keyboard.down('e')
    const hot=await clock(265)
    await p.keyboard.up('e');await clock(17)
    assert.equal(hot.progress,1,JSON.stringify(hot))
    const topping=args.includes('herbs')?0:args.includes('zest')?3:args.includes('pepper')?2:args.includes('all')?index%4:1
    for(let i=0;i<topping;i++)await press('d')
    const ready=await clock(14,tag+'ready')
    assert.equal(ready.spice,topping)
    if(args.includes('direct')){
       const target=await p.evaluate(y=>{
          const {run:r,engine:e}=paris,{x,z}=r.cooking.active
          const pt=e.screen({x,y,z})
          return [innerWidth*pt.x,innerHeight*pt.y]
       },base+burners[index].y)
       await down(target)
    }else if(touch)await down(await button('#vault'))
    else await p.keyboard.down('e')
    const start=await clock(39,tag+'season')
    if(args.includes('direct')||touch)await up()
    else await p.keyboard.up('e')
    assert.ok(start.drawing,JSON.stringify(start))
    if(args.includes('direct'))await clock(28)
    await clock(96,tag+'ladle')
    await clock(14,tag+'lift');await clock(13,tag+'turn');await clock(12,tag+'focus')
    const st=await clock(18,tag+'bowl')
    console.log(index,topping,st.state,st.centre,st.distance,st.fov)
    assert.equal(st.state,'pipe')
    await tap(await inside(.037,.023));await clock(13,tag+'dot')
    if(touch)await tap(await button('#sample'))
    else await press('x')
    assert.equal((await clock(4)).points,0)
    const heart=t=>[.056*Math.sin(t)**3,-.0034*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))-.009]
    const n=58
    for(let j=0;j<=n;j++){
       const here=heart(Math.PI*2*j/n)
       const pos=await inside(...here)
       if(j===0)await down(pos)
       else await move(pos)
       const data=await clock(j===0?7:2,[12,29,43,52].includes(j)?tag+'draw'+j:'')
       if(!j)assert.equal(data.control,'decoration',JSON.stringify(data))
    }
    await up()
    await clock(6,tag+'finished')
    for(const [x,z] of [[-.059,.046],[-.046,.053],[-.032,.059]]){
       await tap(await inside(x,z));await clock(11)
    }
    const final=await clock(34,tag+'heart')
    console.log('points',final.points,'grip',final.grip,'at',final.at)
    assert.ok(final.points>56)
    assert.ok(Math.hypot(final.at.x+.032,final.at.z-.059)<.0035)
    if(args.includes('classic')){
       await press('q')
       const plain=await clock(37,tag+'classic')
       assert.ok(plain.carry&&!plain.points&&plain.state==='free')
       continue
    }
    if(touch)await tap(await button('#vault'))
    else await press('e')
    await clock(12,tag+'bow');await clock(17,tag+'back')
    const done=await clock(44,tag+'walk')
    assert.equal(done.state,'free')
    assert.equal(final.points,done.points)
    let meal
    if(index===1&&args.includes('waiter')){
       await p.keyboard.down('s');await clock(28);await p.keyboard.up('s')
       await p.keyboard.down('a');await clock(175);await p.keyboard.up('a');await clock(13)
       await p.keyboard.down('s');await clock(33);await p.keyboard.up('s');await clock(13,tag+'bell')
       await press('e');await clock(72,tag+'ring');await clock(56)
       await press('e')
       let q=0
       for(const k of [3.3,4.24,9,14.5,23,26,27.8,28.4,32,33.8,34.51,35,35.61,36.1,40.2,44.1]){
          const v=await clock(Math.max(1,Math.round((k-q)*60*.424)),tag+'tray'+k)
          if(v.phase>=28.2)meal=v
          q=v.phase
       }
       assert.equal(meal?.guest,true,JSON.stringify(log.at(-1)))
    }else if(index===1&&args.includes('serve')){
       await p.keyboard.down('a');await clock(416);await p.keyboard.up('a');await clock(21,tag+'guest')
       await press('e')
       await clock(71,tag+'arrive');await clock(72,tag+'place')
       await clock(78,tag+'cream')
       await clock(36,tag+'look');await clock(24,tag+'scoop')
       meal=await clock(34,tag+'taste')
    }
    if(meal){
       console.log('At table',meal.guest,meal.delivered,meal.state)
       assert.ok(meal.guest&&meal.delivered===final.points)
       if(topping===1){
          const amplitudes=log.map(e=>e.ripple)
          const reach=Math.max(...amplitudes)
          console.log('Max lateral wake',+(reach*1000).toFixed(3),'mm')
          assert.ok(reach>.00084&&reach<.011)
          assert.ok(meal.ripple<.0001)
       }
       assert.ok(meal.design>0&&Math.abs(meal.angle-2.378395)<.0001)
    }
    for(const row of log)if(row.state==='pipe'){
       assert.ok(row.grip.error<.0005,'Right wrist error '+JSON.stringify(row))
    }
 }
},{width,height,safari:web,query:'?test',options:{hasTouch:touch,isMobile:touch}})
