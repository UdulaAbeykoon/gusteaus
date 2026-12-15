// Check the path from an opening slice, over the burners, into the bowl.
import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {burners} from '../src/paris/cuisine/stations.js'
import {base} from '../src/paris/house/layout.js'
const [id='provision',...args]=process.argv.slice(2)
const tall=args.includes('portrait'),snap=args.includes('shots'),strict=args.includes('strict')
const mobile=args.includes('touch')
const width=tall?721:snap?1472:895,height=tall?1238:snap?920:561
await play(id,async(p,shoot,dir)=>{
 const rows=[]
 const siteIds=args.includes('all')?[1,0,2,3,4]:[args.includes('back')?2:1]
 const step=async n=>p.evaluate(n=>{for(let i=0;i<n;i++)paris.sample(1/60);paris.still(1/60,true)},n)
 function button(key,which){return mobile?p.locator(which).tap():p.keyboard.press(key)}
 for(const index of siteIds){
   await p.evaluate(()=>{paris.run.warp('kitchen');paris.run.clock=0})
   await step(5)
   await button('q','#sample')
   await step(76)
   assert.equal(await p.evaluate(()=>paris.run.interaction.provision?.food),1)
   if(snap)await shoot('get',true)
   await button('Enter','#toque')
   await step(172)
   if(index===1&&!mobile){
      await p.keyboard.down('w');await p.keyboard.down('a');await step(57)
      await p.keyboard.up('a');await step(25);await p.keyboard.up('w')
   }else await p.evaluate(({s,args})=>{
      const r=paris.run
      Object.assign(r.chef,s.stand)
      r.chef.place(r.chef)
      if(args.includes('full'))r.cooking.carry={type:'ingredients',types:[4]}
   },{s:burners[index],args})
   await step(19)
   if(snap)await shoot(index+'ready',true)
   await button('e','#vault')
   for(let k=0;k<144;k+=4){
      const data=await p.evaluate(({k,index,base})=>{
         const {run:r,engine:e}=paris,c=r.cooking,h=r.interaction
         const {root,cam}=e.subject()
         let scene=root
         while(scene.parent)scene=scene.parent
         const held=scene.getObjectByName('Une bouchée')
         const records=[]
         for(let i=0;i<4;i++){
            paris.sample(1/60)
            paris.still(1/60,false)
            const o=held.children.find(o=>o.visible&&!o.isInstancedMesh)||held.children[0]
            const s=e.screen(o.position)
            records.push({index,i:k+i,t:r.clock,age:c.age,state:c.state,flight:h.flight?.age,shown:held.visible&&o.visible,
               x:s.x,y:s.y,p:[o.position.x,o.position.y-base,o.position.z],eyes:cam.position.toArray(),
               fov:cam.fov,direction:cam.quaternion.toArray(),count:c.current?.pieces?.length})
         }
         return records
      },{k,index,base})
      rows.push(...data)
      if(snap&&k>=36&&k<=132)await shoot(index+'_'+(k+3))
   }
   if(!mobile)await p.keyboard.down('e')
   if(mobile)await p.evaluate(()=>{for(let i=0;i<237;i++)paris.run.step(1/60,{use:true})})
   else await step(237)
   if(!mobile)await p.keyboard.up('e')
   await step(2)
   await button('e','#vault')
   await step(171)
   if(snap)await shoot(index+'plate',true)
   const meal=await p.evaluate(()=>paris.run.cooking.carry)
   assert.ok(meal?.types.includes(1),'Ingredient missing from finished bowl')
   const air=rows.filter(d=>d.index===index&&d.flight!==undefined)
   assert.ok(air.length>27)
   const gap=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
   const maxDelta=Math.max(...rows.filter(rec=>rec.index===index&&rec.i).map((o,i,arr)=>i?gap(arr[i-1].eyes,o.eyes):0))
   const edge=Math.min(...air.map(s=>Math.min(s.x,1-s.x,s.y,1-s.y)))
   console.log({index,meal:meal.title,maxDelta,edge,frames:air.length})
   fs.writeFileSync(dir+'/flight.json',JSON.stringify(rows))
   if(strict){
      assert.ok(air.every(d=>d.shown))
      assert.ok(edge>.065,'Slice exits frame')
      assert.ok(maxDelta<.286,'Camera cut across stove')
   }
 }
},{width,height,query:'?test',safari:args.includes('webkit'),options:{hasTouch:mobile}})

