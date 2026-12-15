import assert from 'node:assert/strict'
import fs from 'node:fs'
import {play} from './kitchen-live.mjs'
import {pointerPath} from './pointer-path.mjs'
import {rounds} from '../src/paris/cuisine/rondelles.js'
import {base} from '../src/paris/house/layout.js'
const [id='rondelle',...args]=process.argv.slice(2)
const touch=args.includes('touch'),web=args.includes('webkit'),portrait=args.includes('portrait')
const live=args.includes('live'),hud=!args.includes('clean')
const [width,height]=touch?portrait?[390,844]:[844,390]:portrait?[629,971]:[1248,780]
await play(id,async(p,shoot,dir)=>{
 const {tap,down,up}=await pointerPath(p,touch,web)
 const rows=[]
 const keys=p.keyboard
 async function frame(n=1,name){
    const f=await p.evaluate(({n,live,rounds,base})=>{
       const {run:r,engine:e}=paris,h=r.interaction,c=r.cooking
       for(let i=0;i<n;i++){
          paris.sample(1/60)
          if(live)paris.still(1/60)
       }
       if(!live||!n)paris.still(1/60,!live)
       const points=rounds.map(({x,y,z})=>{
          const s=e.screen({x,y:y+base,z}),u=innerWidth*s.x,v=innerHeight*s.y
          return [u,v,document.elementFromPoint(u,v)?.id]
       })
       const a=h.current
       return {points,key:a?.key,food:a?.food,pick:a?.collect,carried:h.provision?.round?.index,
          missing:[...h.recent.keys()],next:h.prompt?.key,pos:{...r.pos},time:r.clock,fly:h.flight?.round?.index,
          cook:r.chef.mode,near:r.chef.near(r),action:c.state,active:c.current?.id,
          vegetables:c.pans.map(p=>p.pieces.map(f=>f.round?.index)),dish:c.carry?.title,
          orders:document.querySelector('#orders').textContent}
    },{n,live,rounds,base})
    rows.push({...f,name});fs.writeFileSync(dir+'/timeline.json',JSON.stringify(rows))
    if(name)await shoot(name,hud)
    return f
 }
 const k=async name=>{
    await keys.press('k')
    await frame(15)
    await keys.down('w');await keys.down('d');await frame(12)
    await keys.up('w');await keys.up('d')
    return frame(20,name)
 }
 const start=await k('near')
 assert.equal(start.next,'carotte-6')
 await keys.press('e')
 const bite=await frame(26,'lift')
 assert.equal(bite.key,start.next);assert.deepEqual(bite.missing,[start.next])
 await frame(32,'taste')
 const after=await frame(67,'less')
 assert.equal(after.next,'carotte-5')
 await keys.press('q');await frame(28,'get')
 const carry=await frame(51,'carry')
 assert.equal(carry.carried,5)
 await keys.press('Enter');await frame(159)
 const hat=await frame(18,'hat')
 assert.equal(hat.cook,'cook')
 assert.equal(hat.carried,5)
 await keys.down('w');await keys.down('a');await frame(57);await keys.up('a')
 await frame(25);await keys.up('w');await frame(21,'at')
 await keys.press('e')
 let flight=false
 for(let i=0;i<26;i++){
    const f=await frame(4)
    if(f.fly!==undefined){
       assert.equal(f.fly,5)
       if(!flight){flight=true;await shoot('flight',hud)}
    }
 }
 assert.ok(flight)
 const soup=await frame(19,'pot')
 assert.deepEqual(soup.vegetables[1],[5])
 assert.equal(soup.action,'stir')
 await keys.down('e');await frame(242,'ready');await keys.up('e')
 await frame(3);await keys.press('e')
 const plated=await frame(185,'bowl')
 assert.match(plated.dish,/carrot/i)
 const selected=[]
 for(const index of [0,1,2,3,4,5,6]){
    await keys.press('k')
    await p.evaluate(base=>{
       const r=paris.run
       r.reset({x:.362,y:base+.937,z:3.456,yaw:0,pitch:.989,facing:0},true)
       r.manual=4
    },base)
    const before=await frame(23,index===0?'choose':undefined)
    const v=before.points[index]
    assert.equal(v[2],'scene',JSON.stringify(v))
    if(index%2){await down(v.slice(0,2));await frame(26);await up()}
    else await tap(v.slice(0,2))
    const picked=await frame(3)
    assert.equal(picked.key,'carotte-'+index,JSON.stringify(picked))
    assert.equal(!!picked.pick,!!(index%2))
    selected.push(picked.key)
 }
 console.log(width,height,selected.join(', '),plated.dish)
},{width,height,safari:web,query:hud?'?test':'?test&clean',options:touch?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}})
