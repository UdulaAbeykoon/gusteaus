// Hold-run checks use browser input, including an emulated standard controller.
// The test hook records motion only. Watch the same frames a player would see.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='checks/vault',selected=process.argv.slice(2)
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const results={}
try{
 for(const method of ['keys','touch','gamepad']){
  if(selected.length&&!selected.includes(method))continue
  const mobile=method==='touch'
  const p=await browser.newPage(mobile?{viewport:{width:393,height:852},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1440,height:900}})
  const errors=[]
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  p.on('pageerror',e=>errors.push(e.message.slice(0,340)))
  const wait=async f=>p.waitForFunction(f,null,{timeout:16400})
  const photo=n=>p.screenshot({path:dir+'/'+method+'-'+n+'.jpg',quality:97})
  if(method==='gamepad')await p.addInitScript(()=>{
    const testPad={mapping:'standard',index:0,connected:true,buttons:Array.from({length:16},()=>({pressed:false,value:0})),axes:[0,0,0,0]}
    window.testPad=testPad
    Object.defineProperty(navigator,'getGamepads',{value:()=>[testPad]})
  })
  await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&place=home')
  await wait(()=>window.paris&&document.getElementById('cover').hidden)
  const pad=async(i,on)=>p.evaluate(([i,on])=>testPad.buttons[i].pressed=on,[i,on])
  const tap=async i=>{await pad(i,true);await p.waitForTimeout(110);await pad(i,false);await p.waitForTimeout(91)}
  if(method==='gamepad'){
    await tap(9);await wait(()=>paris.view().paused)
    await tap(13);await tap(15)
    assert.equal(await p.evaluate(()=>document.activeElement.id),'score')
    await photo('menu')
    await tap(1);await wait(()=>!paris.view().paused)
  }
  await p.evaluate(()=>{
    const r=paris.run,engine=paris.engine,monitor=window.monitor={frames:[],events:[],done:false}
    let last=-1
    function log(){
      if(last!==r.clock){
        const {Head,Snout,FrontPawL,FrontPawR}=engine.rig()
        const scr=xyz=>{const [x,y,z]=xyz;return engine.screen({x,y,z})}
        const frame={t:r.clock,p:[r.pos.x,r.pos.y,r.pos.z],ground:r.ground,speed:r.speed,room:r.room,
          action:r.rope?.caught?'catch':r.rope?.across?'reach':r.ground?r.surface:'air',
          head:scr(Head),nose:scr(Snout),hands:[scr(FrontPawL),scr(FrontPawR)],cam:engine.stats().cam}
        if(frame.action!==monitor.frames.at(-1)?.action)monitor.events.push(frame.action)
        monitor.frames.push(frame)
        if(r.ground&&r.room==='kitchen'){monitor.final=frame;monitor.done=true}
        last=r.clock
      }
      if(!monitor.done&&monitor.frames.length<2400)requestAnimationFrame(log)
    }
    requestAnimationFrame(log)
  })
  let release
  if(method==='gamepad'){
    await p.evaluate(()=>{testPad.axes[1]=-1;testPad.buttons[0].pressed=true})
    release=()=>p.evaluate(()=>{testPad.axes[1]=0;testPad.buttons[0].pressed=false})
  }else if(method==='keys'){
    await p.keyboard.down('w');await p.keyboard.down('Space')
    release=async()=>{await p.keyboard.up('Space');await p.keyboard.up('w')}
  }else{
    const cdp=await p.context().newCDPSession(p)
    const b=await p.locator('#stick').boundingBox(),j=await p.locator('#vault').boundingBox()
    const active=[{x:b.x+b.width/2,y:b.y+b.height/2,id:0}]
    const send=async type=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:active})
    await send('touchStart');active[0].y-=74;await send('touchMove')
    await wait(()=>document.getElementById('stick').classList.contains('dash'))
    active.push({id:1,x:j.x+j.width/2,y:j.y+j.height/2});await send('touchStart')
    release=async()=>{active.length=0;await send('touchEnd')}
  }
  try{
    await wait(()=>paris.run.sliding&&paris.run.pos.z<48.65)
    await photo('flume')
    await wait(()=>paris.run.rope?.caught&&paris.run.rope.angle>-.12)
    await photo('arc')
    await wait(()=>paris.run.fromAwning&&paris.run.pos.z<7.54)
    await photo('jump')
    await wait(()=>monitor.done)
    await release()
    await photo('arrival')
  }catch(e){
    console.warn(await p.evaluate(()=>({route:monitor.events,pos:paris.run.pos})))
    await photo('error');throw e
  }
  const data=await p.evaluate(()=>monitor)
  fs.writeFileSync(dir+'/'+method+'.json',JSON.stringify(data))
  const {frames,events,final}=data
  const w=frames.filter(f=>f.action==='catch')
  const range=list=>[Math.min(...list),Math.max(...list)].map(x=>+x.toFixed(4))
  const xs=frames.map(f=>f.head.x),ys=frames.map(f=>f.head.y)
  const inFrame=frames.filter(f=>!f.head.behind&&f.head.x>=0&&f.head.y>=0&&f.head.x<1&&f.head.y<1).length
  const metric={frames:frames.length,inFrame,eyes:[range(xs),range(ys)],caught:w.length,final:final.action,route:events,errors}
  console.log(method,metric)
  results[method]=metric
  assert.deepEqual(errors,[])
  assert.equal(final.action,'prep')
  assert.ok(w.length>2&&events.includes('canvas')&&events.includes('chute'))
  assert.equal(inFrame,frames.length)
  if(method==='gamepad'){
    await p.evaluate(()=>{testPad.axes[2]=.72;testPad.axes[3]=.55})
    await wait(()=>paris.run.yaw>.204&&paris.run.pitch>.118)
    await p.evaluate(()=>{testPad.axes[2]=0;testPad.axes[3]=0})
    await tap(3)
    assert.ok(await p.evaluate(()=>Math.abs(paris.run.yaw-paris.run.facing)<.015))
  }
  await p.close()
 }
}finally{
 fs.writeFileSync(dir+'/status.json',JSON.stringify(results,null,2))
 await browser.close()
}
