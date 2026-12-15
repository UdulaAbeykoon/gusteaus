import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import assert from 'node:assert/strict'
const [id='morsures',...args]=process.argv.slice(2)
const portrait=args.includes('portrait'),hud=args.includes('hud')
await play(id,async(p,shoot)=>{
 const step=async(n,shot)=>{
    const state=await p.evaluate(n=>{
       for(let i=0;i<n;i++)paris.sample(1/60)
       paris.still(1/60,true)
       const r=paris.run,h=r.interaction
       return [h.prompt?.label,h.prompt?.extra?.label,h.current?.type,h.dynamics.tasted.size]
    },n)
    if(shot)await shoot(shot,hud)
    return state
 }
 await p.evaluate(b=>{
    const r=paris.run
    r.warp('kitchen')
    r.reset({x:.533,y:b+.91,z:3.809,yaw:0,pitch:.344,facing:0},true)
 },base)
 const prompt=await step(22,'before')
 assert.match(prompt[1],/tomato/i)
 await p.keyboard.press('q')
 await step(19,'pick')
 const bite=await step(14,'take')
 assert.equal(bite[3],1)
 await step(26,'eat');await step(45,'after')
 await step(27,'beside')
 await p.keyboard.press('e')
 await step(22,'roll')
 await step(37,'away')
 await p.keyboard.press('k')
 const fresh=await step(22)
 assert.equal(fresh[3],0)
 if(args.includes('quick'))return
 for(const kind of ['tomato','lemon','garlic','carrot','cheese','butter','long','crescent','clove']){
    const rec=await p.evaluate(({kind,base})=>{
       const {run:r,engine:e}=paris,d=r.interaction.dynamics
       const item=Array.from(d.items.values()).find(t=>t.spec.kind===kind&&(kind!=='tomato'||t.spec.x===.532))
       const {x,z,y}=item.origin,b=item.b
       const sample={x,y:b.top-base-.005,z:z+Math.min(item.r*.624,.022),sourceKey:item.spec.key}
       r.inspection={eye:[x+.012,base+y+.144,z+.171],at:[x,base+y+.011,z],field:34,hide:true}
       d.bite(sample,{x:x-.012,z:z+.179})
       const then=performance.now()
       paris.still(1/60,true)
       const dt=performance.now()-then
       const {root}=e.subject()
       let scene=root
       while(scene.parent)scene=scene.parent
       const result=[]
       scene.traverse(o=>{
          if(o.name!=='Morsure')return
          const [skin,inner]=o.children
          const a=inner.geometry
          const fin=Object.values(a.attributes).every(att=>att.array.every(Number.isFinite))
          result.push([a.index.count/3,skin.geometry.index.count/3,Math.round(dt*10)/10,fin])
       })
       return result.at(-1)
    },{kind,base})
    console.log(kind,rec)
    assert.ok(rec&&rec[3]&&rec[0]>0)
    await shoot(kind)
 }
 await p.evaluate(()=>{paris.run.inspection=null})
 await p.keyboard.press('k')
 assert.equal((await step(18,'fresh'))[3],0)
},{...(portrait?{width:706,height:1240}:{width:1192,height:745}),safari:args.includes('webkit'),query:'?test'})

