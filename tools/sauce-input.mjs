import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [id='sauces',...opts]=process.argv.slice(2)
const tall=opts.includes('portrait'),web=opts.includes('webkit'),live=opts.includes('live')
const [width,height]=tall?[625,1140]:[1280,800]
const cases=['cream','tomato','small','coulis']
const chosen=opts.filter(k=>cases.includes(k))
await play(id,async(p,shot,dir)=>{
 const rows=[],keys=p.keyboard,step=async (n,name='',check=false)=>{
    const o=await p.evaluate(({n,live,base,check})=>{
       const {run:r,engine:e}=paris,h=r.interaction,d=h.dynamics
       for(let i=0;i<n;i++){paris.sample(1/60);if(live)paris.still(1/60)}
       if(!live||!n)paris.still(1/60,!live)
       const item=window.creamCup
       if(!item)return
       const {spec:s,filling:f}=item
       const {root}=e.subject(),v=root.position.clone()
       const gaps=[]
       if(check){
          // Distance from the real finger mesh to the china at grip height.
          root.updateWorldMatrix(true,true)
          for(const id of ['FrontPawL','FrontPawR','Nose']){
             let gap=1,at=0,low=1
             root.getObjectByName(id).traverse(o=>{
               if(!o.isMesh||!o.visible)return
               const points=o.geometry.attributes.position
               for(let i=0;i<points.count;i++){
                  v.fromBufferAttribute(points,i).applyMatrix4(o.matrixWorld)
                  const y=(v.y-base-s.y)/(.86*item.r)
                  low=Math.min(low,y)
                  if(y<.055||y>1.042)continue
                  const R=y<.73?.843+.098*(y-.072)/.658:y<.794?.941+.059*(y-.73)/.064:1
                  const d=Math.hypot(v.x-s.x,v.z-s.z)-item.r*R
                  if(d<gap){gap=d;at=y}
               }
             })
             gaps.push([gap*1000,at,low].map(v=>+v.toFixed(3)))
          }
       }
       return {time:r.clock,pos:{...r.pos},key:h.prompt?.key,active:h.current?.key,
          type:h.current?.type,plant:!!h.current?.push,kind:f.kind,volume:f.volume,served:f.served,
          tilt:[f.x,f.z],gaps,spots:item.stream?.pools.map(s=>[s.x,s.y,s.z,s.volume,s.load]),
          falling:item.stream?.drops.length,marks:h.residue.traces.map(o=>o.kind)}
    },{n,live,base,check})
    if(name&&!opts.includes('quiet'))await shot(name,opts.includes('hud'))
    if(o)rows.push({...o,name})
    return o
 }
 for(const label of chosen.length?chosen:cases){
    await keys.press('k')
    await p.evaluate(({label,base})=>{
       const r=paris.run,d=r.interaction.dynamics
       const [x,a]={cream:[.72,0],tomato:[-.856,0],small:[-.681,4.712],coulis:[.869,1.57]}[label]
       const cup=window.creamCup=[...d.items.values()].find(o=>o.filling&&o.spec.x===x)
       if(label!=='cream'){
          const s=cup.spec
          r.reset({x:x-.185*Math.sin(a),y:base+s.y,z:s.z+.185*Math.cos(a),yaw:a,pitch:.409,facing:a},true)
       }
    },{base,label})
    await step(18)
    if(label==='cream'){
       await keys.down('d');await step(30);await keys.up('d')
    }
    const start=await step(19,label+'Ready')
    await keys.press('q')
    const bite=await step(26,label+'Dip')
    assert.equal(bite.type,'taste',label)
    const taste=await step(29,label+'Taste')
    assert.ok(taste.served>0&&taste.volume<start.volume)
    await step(19,label+'Face')
    await step(53)
    await keys.press('e')
    let prev=0,grip=[],peak=0
    const frames=[12,18,21,24,25,26,27,28,29,30,31,33,35,37,39,41,44,46,49,53,58,65,73,87,103,126,148]
    for(const k of frames){
       const detail=k>=21&&k<=29
       const o=await step(k-prev,detail&&k!==28&&k!==21?'':label+k,detail)
       if(detail&&k>=24)grip.push(o.gaps)
       if(k===21)assert.ok(o.plant,label+' brace')
       peak=Math.max(peak,o.falling||0)
       prev=k
    }
    fs.writeFileSync(dir+'/timeline.json',JSON.stringify(rows))
    const end=rows.at(-1)
    const nearest=grip.map(o=>o.slice(0,2).map(a=>a[0])).flat()
    const amount=end.spots?.reduce((s,p)=>s+p[4],0)??0
    console.log(label,peak,'drops',amount.toFixed(4),'grip',Math.min(...nearest),Math.max(...nearest),'mm')
    assert.ok(peak>=1&&amount>.033,'No spill from '+label)
    assert.ok(Math.abs(1-amount-end.volume-end.served)<1e-6)
    assert.equal(end.falling,0)
    if(opts.includes('strict'))assert.ok(nearest.every(mm=>mm>-.96&&mm<1.28),label+' gap')
 }
 await keys.press('k')
 const fresh=await step(16)
 assert.equal(fresh.volume,1);assert.ok(!fresh.spots)
},{width,height,safari:web,query:opts.includes('hud')?'?test':'?test&clean'})

