import fs from 'node:fs'
import assert from 'node:assert/strict'
import {play} from './kitchen-live.mjs'
import {pointerPath} from './pointer-path.mjs'
import {base} from '../src/paris/house/layout.js'
import {burners} from '../src/paris/cuisine/stations.js'
import {rounds} from '../src/paris/cuisine/rondelles.js'
const [id='across',...opts]=process.argv.slice(2)
const touch=opts.includes('touch'),tall=opts.includes('portrait'),web=opts.includes('webkit')
const live=opts.includes('live'),quiet=opts.includes('quiet')
const [width,height]=touch?tall?[390,844]:[844,390]:[1360,820]
await play(id,async(p,shoot,dir)=>{
 const {down,up,move,tap}=await pointerPath(p,touch,web)
 const rows=[]
 async function tick(n,name='',cut=false){
    const o=await p.evaluate(({n,cut,live})=>{
       const r=paris.run,h=r.interaction
       for(let i=0;i<n;i++){
          paris.sample(1/60)
          if(live&&!cut)paris.still(1/60)
       }
       if(!live||cut||!n)paris.still(1/60,true)
       const c=h.current
       return {x:r.pos.x,y:r.pos.y,z:r.pos.z,ground:r.ground,yaw:r.yaw,key:c?.key,plant:!!c?.push,source:c?.sourceKey,
          t:c?.t,bite:c?.title?.name,type:c?.type,food:c?.food,carry:h.provision?.source,inside:r.broth.inside?.i,
          spills:h.dynamics.puddles.map(o=>o.spill.liquid),label:document.getElementById('orders').innerText}
    },{n,cut,live})
    rows.push({name,...o})
    if(name)fs.writeFileSync(dir+'/walk.json',JSON.stringify(rows))
    if(!quiet&&name)await shoot(name,true)
    return o
 }
 async function place(yaw,pitch,start){
    await p.keyboard.press('k')
    if(yaw!==undefined)await p.evaluate(({yaw,pitch,start,base})=>{
       const r=paris.run
       if(start)r.reset({...start,y:base+start.y,yaw,pitch,facing:yaw},true)
       r.yaw=yaw;r.pitch=pitch
    },{yaw,pitch,start,base})
    return tick(14,'',true)
 }
 async function point({x,y,z}){
    const pt=await p.evaluate(obj=>{
       const t=paris.engine.screen(obj),u=t.x*innerWidth,v=t.y*innerHeight
       return [u,v,document.elementFromPoint(u,v)?.id]
    },{x,y:y+base,z})
    assert.equal(pt[2],'scene',JSON.stringify({x,y,z,pt}))
    return pt.slice(0,2)
 }
 const bottle={x:.806,y:1.129,z:3.018}
 const start=async()=>{
    const o=tall?await place(1.081,.046):await place()
    return {o,v:await point(bottle)}
 }
 const {o,v}=await start()
 await down(v);await tick(3,'hover');await move([v[0]-136,v[1]+7]);await up()
 const orbit=await tick(73,'orbit')
 assert.ok(Math.abs(orbit.yaw-o.yaw)>.21)
 assert.ok(Math.hypot(orbit.x-o.x,orbit.z-o.z)<.01)
 const a=await start()
 await tap(a.v)
 const running=await tick(16,'cancel')
 assert.ok(running.x>.05,JSON.stringify({running,a}))
 await p.keyboard.down('s');await tick(10);await p.keyboard.up('s')
 assert.ok(!(await tick(106)).spills.length)
 await tap((await start()).v)
 await tick(16,'go')
 await tick(23,'between')
 const braced=await tick(31,'push')
 console.log('wine',braced.key,braced.type,braced.t)
 assert.ok(braced.plant&&braced.key.startsWith('cruet:8060'),JSON.stringify(braced))
 await tick(31,'land');const poured=await tick(59,'pour')
 assert.ok(poured.spills.includes('wine')||(await tick(99,'rest')).spills.includes('wine'))
 if(opts.includes('wine'))return
 await place(1.795,.611)
 const cup=await point({x:.72,y:.967,z:3.72})
 await down(cup);await tick(28,'cream');await up()
 const dip=await tick(53,'dip')
 console.log('dip',dip.source,dip.bite)
 assert.equal(dip.bite,'Crème fraîche',JSON.stringify(dip))
 await tick(31,'lick')
 await place(1.148,.926)
 const cut=rounds[6]
 const coin=await point(cut)
 await down(coin);await tick(30);await up()
 await tick(46,'carrot')
 const bite=await tick(78,'mine')
 console.log('carry',bite.carry)
 assert.ok(bite.carry?.startsWith('carotte-'),JSON.stringify(bite))
 const pot=burners[0]
 await place(-1.397,.292,{x:pot.x+.719,y:.918,z:pot.z+.336})
 const site=await point(pot)
 await tap(site)
 const last=await tick(90,'pot')
 assert.equal(last.inside,0,JSON.stringify(last))
 console.log('swimming',last.inside)
},{width,height,safari:web,query:'?test',options:touch?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{}})
