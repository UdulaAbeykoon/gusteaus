import fs from 'node:fs'
import assert from 'node:assert/strict'
import {play} from './kitchen-live.mjs'
const [id='hello',...args]=process.argv.slice(2)
const touch=args.includes('touch'),safari=args.includes('webkit'),live=args.includes('live')
const [width,height]=touch?args.includes('wide')?[844,390]:[390,844]:[1472,920]
await play(id,async(p,shot,dir)=>{
 const cdp=touch&&!safari?await p.context().newCDPSession(p):null
 const keys=p.keyboard,log=[]
 const point=async(key,id)=>{
    const q=await p.locator('#'+key).boundingBox()
    assert.ok(q,'No '+key+' button')
    return {x:q.x+q.width/2,y:q.y+q.height/2,id}
 }
 const fingers=(event,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+event,touchPoints})
 const sample=async(n,name)=>{
    const row=await p.evaluate(({n,live})=>{
       for(let i=0;i<n;i++){
          paris.sample(1/60)
          if(live&&i<n-1)paris.still(1/60)
       }
       paris.still(1/60,!live)
       const {run:r,engine:e}=paris,q=r.chef,v=q.visit
       const $=s=>document.getElementById(s)
       const rect=k=>{
          const x=$(k),b=x.getBoundingClientRect()
          return !x.hidden&&b.height>0&&getComputedStyle(x).visibility==='visible'?[b.x,b.y,b.right,b.bottom]:null
       }
       const parts=['service','toque','orders','vault','stick','use','sample','dive','swing'].map(k=>[k,rect(k)])
       const ui=Object.fromEntries(parts.filter(([_,b])=>b))
       const blocked=Object.entries(ui).flatMap(([i,a])=>Object.entries(ui).filter(([j,b])=>i<j&&i!=='orders'&&j!=='orders'&&
         Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))>42).map(([j])=>[i,j]))
       const at=k=>e.screen(e.crew.hands[k])
       const nose=e.rig().Snout
       return {t:q.age,mode:q.mode,count:v?.count,brush:v?.brush,call:v?.call,wait:v?.hold,
           orders:$('orders').textContent,blocked,ui,hat:$('toque').textContent,
           eyes:at('pupils'),palm:at('palm'),rat:e.screen({x:nose[0],y:nose[1],z:nose[2]}),state:r.cooking.state}
    },{n,live})
    log.push({name,...row})
    fs.writeFileSync(dir+'/notes.json',JSON.stringify(log))
    if(args.includes('shots')&&name)await shot(name,true)
    return row
 }
 await p.evaluate(()=>{paris.run.warp('kitchen');paris.run.clock=0;paris.still(1/60,true)})
 const start=await sample(1,'home')
 const hat=touch?await point('toque',1):null
 if(cdp)await fingers('Start',hat)
 else if(touch){await p.mouse.move(hat.x,hat.y);await p.mouse.down()}
 else await keys.down('Enter')
 await sample(30,'take')
 await sample(32,'raise')
 const wait=await sample(47,'palm')
 assert.equal(wait.wait,true)
 assert.ok(wait.orders.includes(touch?'nuzzle':'Squeak'))
 if(touch)assert.ok(wait.ui.vault&&wait.ui.toque&&wait.ui.stick)
 if(cdp){
    const stick=await point('stick',2)
    await fingers('Start',hat,stick)
    await fingers('Move',hat,{...stick,y:stick.y-42})
 }else await keys.down('w')
 await sample(23,'lean')
 const meet=await sample(20,'close')
 assert.equal(meet.brush,1)
 const held=await sample(37,'meet')
 assert.equal(held.wait,true)
 if(cdp){
    const stick=await point('stick',2)
    await fingers('Move',hat,stick)
    await fingers('Start',hat,stick,await point('vault',3))
 }else{await keys.up('w');await keys.press('e')}
 const squeak=await sample(9,'squeak')
 assert.equal(squeak.count,1)
 await sample(23,'answer')
 await sample(33,'again')
 if(cdp)await fingers('End')
 else if(touch)await p.mouse.up()
 else await keys.up('Enter')
 const release=await sample(21,'lift')
 assert.equal(release.wait,false)
 await sample(39,'free')
 await sample(31,'hat')
 const after=await sample(59,'aboard')
 assert.equal(after.mode,'cook')
 if(touch)await p.locator('#vault').tap({timeout:4800})
 else await keys.press('e')
 const cook=await sample(64,'prep')
 assert.ok(['select','slice'].includes(cook.state),cook.state)
 for(const row of log.filter(q=>q.wait)){
    if(row.call>8||row.brush>0){
       for(const a of [row.eyes,row.rat,row.palm])assert.ok(!a.behind&&a.x>.01&&a.x<.99&&a.y>.037&&a.y<.965,row.name+' '+JSON.stringify(a))
    }
    if(args.includes('strict'))assert.equal(row.blocked.length,0,row.name+' '+JSON.stringify(row.blocked))
 }
 console.log('OK',id,log.length,log.filter(o=>o.blocked.length).map(o=>o.name))
},{width,height,safari,query:'?test',options:touch?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}})

