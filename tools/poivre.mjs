import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import assert from 'node:assert/strict'
const [id='poivre',...args]=process.argv.slice(2)
const portrait=args.includes('portrait'),hud=args.includes('hud'),live=args.includes('live')
const cases=['pepper','salt','bite','taste','edge']
const use=args.filter(a=>cases.includes(a))
await play(id,async(p,shoot)=>{
 let frame=0
 const step=async(frameEnd,shot)=>{
    const state=await p.evaluate(({n,live})=>{
       const r=paris.run,h=r.interaction,d=h.dynamics
       for(let i=0;i<n;i++){
          paris.sample(1/60)
          if(live)paris.still(1/60,false)
       }
       if(!live)paris.still(1/60,true)
       const s=d.seasoning[0]
       return {name:h.prompt?.label,extra:h.prompt?.extra?.label,t:h.current?.type,planted:!!h.current?.push,
          n:s?.grains.length,sites:s?.sites?.length,rest:s?.load,pass:s?.pass,awake:s?.grains.filter(p=>p.active).length,
          audio:paris.audio()?.stats().events}
    },{n:frameEnd-frame,live})
    frame=frameEnd
    if(shot)await shoot(shot,hud)
    return state
 }
 if(args.includes('sound'))await p.keyboard.press('m')
 for(const name of use.length?use:cases){
   const salt=['salt','taste','edge'].includes(name),edge=name==='edge',bite=['bite','taste'].includes(name)
   await p.evaluate(({salt,edge,base})=>{
      const {run:r}=paris
      r.warp('kitchen')
      const a=salt&&!edge?Math.PI:0,x=edge?-.973:salt?-.835:-.94,z=edge?2.994:salt?3.742:3.824
      r.reset({x,y:base+.91,z:z+.16*Math.cos(a),yaw:a,pitch:.267,facing:a},true)
      r.clock=0
      paris.still(1/60,true)
   },{salt,edge,base})
   frame=0
   const before=await step(17,name+'0')
   assert.match(before.name,salt?/salt/:/pepper/)
   await p.keyboard.press('e')
   frame=0
   const stance=await step(18,name+'18')
   assert.ok(stance.planted)
   for(const f of [26,31,36,42,49,56,63,78,97,126])await step(f,bite?'':name+f)
   if(salt&&!edge){
      await p.keyboard.down('w')
      await step(131)
      await p.keyboard.up('w')
   }
   const prompt=await step(156,name+'156')
   console.log(name,JSON.stringify(prompt))
   assert.equal(prompt.n,salt?504:411)
   if(edge)continue
   assert.match(prompt.name,salt?/Blow the salt/:/Sniff the pepper/)
   const macro=async suffix=>{
      await p.evaluate(b=>{
         const r=paris.run
         const {x,y,z}=r.interaction.prompt
         window.peek={eye:[x+.147,b+y+.123,z+.092],at:[x,b+y+.022,z],field:36,hide:true}
         r.inspection=peek;paris.still(1/60,true)
      },base)
      await shoot(name+suffix)
      await p.evaluate(()=>{paris.run.inspection=null;paris.still(1/60,true)})
   }
   if(!bite)await macro('macro')
   await p.keyboard.press(bite?'q':'e')
   frame=0
   for(const f of [14,23,28,33,41,49,55,60,65,70,73,76,79,84,89,98,112,133])await step(f,name+'p'+f)
   const after=await step(160,name+'after')
   console.log(name,JSON.stringify(after))
   if(!salt||!bite)assert.equal(after.pass,1)
   assert.equal(after.awake,0)
   if(bite)assert.ok(after.rest<prompt.n)
   await p.keyboard.press('k')
   assert.equal((await step(166)).n,undefined)
 }
},{...(portrait?{width:702,height:1217}:{width:1296,height:810}),safari:args.includes('webkit'),query:'?test'})
