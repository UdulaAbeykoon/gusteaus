// Check keyboard focus, a physical screen gesture and a standard controller.
// No simulation state injection is needed to operate the rail.
import {play} from './kitchen-live.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [id='ticket-input',...args]=process.argv.slice(2)
const webkit=args.includes('webkit'),wide=args.includes('wide'),mouse=args.includes('desktop')
const [width,height]=mouse?[1440,900]:wide?[844,390]:args.includes('small')?[320,568]:[390,844]
await play(id,async(p,shoot,dir)=>{
 const log=[]
 const tick=async(n,name)=>{
    const row=await p.evaluate(({name,n})=>{
       const {run:r}=paris
       for(let i=0;i<n;i++)paris.sample(1/60)
       paris.still(1/60,true)
       const book=r.cooking.tickets
       const regions={}
       for(const id of ['checks','putBack','pinCheck','prevCheck','nextCheck','pause','use','sample','toque','vault']){
          const item=document.getElementById(id)
          if(!item.offsetWidth)continue
          const {left:l,right:b,top:t,bottom:f}=item.getBoundingClientRect()
          regions[id]=[l,t,b,f]
       }
       return {name,open:book.open,which:book.selected.name,pin:book.pin?.name,mode:r.chef.mode,
          held:r.cooking.carry?.title,touch:document.body.classList.contains('touch'),
          help:document.getElementById('checkLabel').textContent,regions}
    },{name,n})
    log.push(row);writeFileSync(dir+'/controls.json',JSON.stringify(log))
    if(name&&args.includes('shots'))await shoot(name,true)
    for(const [k,[x,y,r,b]] of Object.entries(row.regions)){
       if(!row.open&&k!=='checks')continue
       assert.ok(x>=-.01&&y>=-.01&&r<=width+.1&&b<=height+.1,JSON.stringify([k,row]))
       for(const [q,rect] of Object.entries(row.regions)){
          if(q===k)continue
          const [u,v,s,t]=rect
          assert.ok(x>=s||y>=t||u>=r||v>=b,JSON.stringify([k,q,row]))
       }
    }
    return row
 }
 const tap=id=>mouse?p.locator('#'+id).click({timeout:2500}):p.locator('#'+id).tap({timeout:2500})
 const key=k=>p.keyboard.press(k)
 assert.equal((await tick(10,'kitchen')).touch,!mouse)
 await tap('checks')
 let shot=await tick(32,'one')
 assert.ok(shot.open)
 assert.match(shot.help,/Tomato/)
 if(!mouse&&!webkit){
    const cdp=await p.context().newCDPSession(p)
    const stroke=async(type,amount)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:width*amount,y:height*.463,id:1}]})
    await stroke('touchStart',.721)
    for(let i=0;i<6;i++)await stroke('touchMove',.681-.081*i)
    await stroke('touchEnd',0);await cdp.detach()
 }else await tap('nextCheck')
 assert.equal((await tick(29,'two')).which,'Théo')
 await tap('prevCheck');await tick(29);await tap('prevCheck')
 assert.equal((await tick(29,'four')).which,'Oscar')
 await tap('pinCheck')
 assert.equal((await tick(12,'pin')).pin,'Oscar')
 await tap('checks');await tick(16);await tap('nextCheck');await tick(28)
 await tap('putBack')
 assert.equal((await tick(2,'back')).pin,'Oscar')
 await tap('checks');await tick(34,'again')
 await tap('pinCheck')
 assert.equal((await tick(4,'free')).pin,undefined)
 if(mouse)await key('Enter')
 else await tap('toque')
 assert.equal((await tick(177,'hat')).mode,'cook')
 await tap('checks');await tick(34);await tap('nextCheck');await tick(35);await tap('pinCheck')
 assert.equal((await tick(2,'pinnedHat')).pin,'Mathilde')
 await tap('checks');await tick(14)
 await key('Escape')
 assert.equal((await tick(7)).open,false)
 assert.equal(await p.locator('#menu').isVisible(),false)
 // D-pad from free roam, A to confirm, B to back out without cooking.
 await p.evaluate(()=>{
    const pad={connected:true,mapping:'standard',index:0,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true})
    window.strokeBtn=n=>{
       pad.buttons[n].pressed=true;paris.pollController(.01666)
       pad.buttons[n].pressed=false;paris.pollController(.01666)
    }
 })
 const press=n=>p.evaluate(n=>window.strokeBtn(n),n)
 await press(15);await tick(14,'pad1')
 await press(15)
 assert.equal((await tick(30,'pad2')).which,'Théo')
 await press(1);assert.equal((await tick(5)).pin,'Mathilde')
 await press(14);await press(14);await tick(30);await press(0)
 assert.equal((await tick(14,'pad4')).pin,'Oscar')
 assert.equal(await p.evaluate(()=>paris.run.cooking.state),'free')
 await key('k');assert.equal((await tick(21)).pin,undefined)
 await key('r');const rooftop=await tick(4)
 assert.equal(rooftop.regions.checks,undefined)
 console.log(width,height,'Touch or mouse, keyboard, D-pad and pin controls passed')
},{safari:webkit,width,height,query:'?test',options:mouse?{}:{deviceScaleFactor:2,hasTouch:true,isMobile:true}})

