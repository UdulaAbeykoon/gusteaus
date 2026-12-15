import {play} from './kitchen-live.mjs'
import {pointerPath} from './pointer-path.mjs'
import assert from 'node:assert/strict'
const [id='accords',...opts]=process.argv.slice(2)
const touch=opts.includes('touch'),tall=opts.includes('portrait'),safari=opts.includes('webkit'),live=opts.includes('live')
const [width,height]=touch?tall?[390,844]:[844,390]:[1320,824]
await play(id,async(p,shot,dir)=>{
 const {down,up}=await pointerPath(p,touch,safari)
 const tick=async(n,k='')=>{
    const data=await p.evaluate(({n,live})=>{
       for(let i=0;i<n;i++){
          paris.sample(1/60)
          if(live)paris.still(1/60)
       }
       if(!live||!n)paris.still(1/60,true)
       const h=paris.run.interaction,c=h.current
       let root=paris.engine.subject().root
       while(root.parent)root=root.parent
       return {prompt:h.prompt?.label,food:c?.food,tag:c?.type,t:c?.t,notes:c?.notes,
               effect:root.getObjectByName('Les saveurs').visible,caption:document.getElementById('feedback').textContent}
    },{n,live})
    if(k&&(!opts.includes('quiet')||k==='both'))await shot(k,opts.includes('hud'))
    return data
 }
 const taste=()=>touch?p.tap('#use',{timeout:2100}):p.keyboard.press('KeyE')
 const hold=async()=>{
   if(!touch)return p.keyboard.down('KeyX')
   const b=await p.locator('#swing').boundingBox()
   await down([b.x+b.width/2,b.y+b.height/2])
 }
 const release=()=>touch?up():p.keyboard.up('KeyX')
 if(opts.includes('sound'))await p.keyboard.press('KeyM')
 await p.keyboard.press('KeyK')
 await tick(27,'start')
 await taste();await tick(18)
 await hold()
 let q=await tick(52,'tomato')
 console.log(q.notes?.name,q.t,q.effect)
 assert.ok(q.effect&&!q.notes.both)
 q=await tick(43,'solo')
 assert.ok(q.notes.held>.38)
 await release()
 q=await tick(37,'end')
 assert.ok(!q.tag&&!q.effect)
 await taste()
 await tick(43,'reach')
 await tick(16,'rise')
 await tick(14,'curl')
 q=await tick(8,'both')
 console.log(q.notes?.name,q.t,q.effect,q.caption)
 assert.ok(q.effect&&q.notes.both)
 await hold()
 await tick(19,'savour');await tick(23,'linger');await tick(55,'ring')
 await release()
 await tick(9,'fade');await tick(36,'done')
 await taste()
 q=await tick(74,'aubergine')
 console.log(q.notes?.name,q.t,q.effect)
 assert.ok(q.effect&&q.notes.both)
 await tick(47)
 await taste()
 await tick(77,'bright')
 await p.keyboard.press('KeyK')
 q=await tick(3,'reset')
 assert.ok(!q.effect)
},{width,height,safari,query:'?test',options:{hasTouch:touch,isMobile:touch}})

