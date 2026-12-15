import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const location=pathToFileURL(resolve('Paris.html')).href
const selected=process.argv.slice(2)
const runTest=name=>!selected.length||selected.includes(name)
const directory='checks/paris-qa'
fs.mkdirSync(directory,{recursive:true})
const records={}
const launch=()=>chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const rec=file=>JSON.stringify(file,null,2)
const save=()=>{
 fs.mkdirSync('analysis',{recursive:true})
 const file='analysis/city-tests.json',existing=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{} 
 fs.writeFileSync(file,rec({...existing,...records})+'\n')
}
const snapshot=(p,name)=>p.screenshot({path:directory+'/'+name+'.jpg',quality:94,timeout:6000})
const until=async(p,func,timeout=9800,value=null)=>p.waitForFunction(func,value,{timeout})
const timer=p=>p.evaluate(()=>performance.now())
async function openGame(browser,mode,debug=false,touch=false){
 const metrics={mode,browser:browser.browserType().name(),version:browser.version(),errors:[],online:[],media:[],results:[]}
 const p=await browser.newPage(touch?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1440,height:900}})
 p.setDefaultTimeout(37000)
 p.on('pageerror',e=>{console.log('PAGE ERROR',e.message);metrics.errors.push(e.message.slice(0,320))})
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&m.text().includes('GL_INVALID')){metrics.errors.push(m.text().slice(0,330));console.warn('Error',m.text().slice(0,540))}})
 p.on('request',r=>{
   if(/^(https?|wss?):/i.test(r.url()))metrics.online.push(r.url().slice(0,100))
   if(r.resourceType()==='media'||/\.(mov|mp4|webm)$/i.test(r.url()))metrics.media.push(r.url().slice(0,100))
 })
 await p.goto(location+(debug?'?test':''))
 await until(p,()=>document.getElementById('cover').hidden||!document.getElementById('fallback').hidden,42000)
 if(await p.isVisible('#fallback'))throw Error('WebGL unavailable: '+rec(metrics.errors))
 assert.equal(await p.evaluate(()=>!!window.paris),debug)
 const env=await p.evaluate(()=>{
   const c=document.getElementById('scene'),gl=c.getContext('webgl2')
   const vendor=gl.getExtension('WEBGL_debug_renderer_info')
   window.recordFrames=[]
   let before=performance.now()
   function fps(t){
      if(t>before)recordFrames.push(t-before)
      before=t;requestAnimationFrame(fps)
   }
   requestAnimationFrame(fps)
   return {gpu:vendor?gl.getParameter(vendor.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
   logical:[innerWidth,innerHeight],pixels:[c.width,c.height],hdr:!!gl.getExtension('EXT_color_buffer_float'),
   mediaElements:document.querySelectorAll('video,audio').length}
 })
 metrics.environment=env
 assert.equal(env.mediaElements,0)
 console.log(mode,env.gpu,env.pixels.join('x'))
 return {p,metrics}
}
async function finish(task){
 const {p,metrics}=task
 metrics.frameTiming=await p.evaluate(()=>{
   const dt=window.recordFrames.sort((a,b)=>a-b),c=document.getElementById('scene')
   const pct=q=>+(dt[Math.floor(q*dt.length)]||0).toFixed(2)
   return {samples:dt.length,medianMs:pct(.5),p95Ms:pct(.95),p99Ms:pct(.99),pixels:[c.width,c.height]}
 })
 for(const l of ['online','media','errors'])assert.deepEqual(metrics[l],[],l+': '+rec(metrics[l]))
 assert.ok(metrics.frameTiming.samples>15)
 records[metrics.mode]=metrics;save();console.log('OK',metrics.mode,metrics.results,metrics.frameTiming)
 await p.close()
}
async function publicKeyboard(browser){
 const t=await openGame(browser,'keyboard'),p=t.p,m=t.metrics
 try{
  await snapshot(p,'ready')
  assert.equal(await p.textContent('#quarter'),'La Cuisine')
  assert.equal(await p.locator('#count,#guide,#timer,#challenge,#objective button,video').count(),0)
  await p.keyboard.down('w');await p.waitForTimeout(1022);await p.keyboard.up('w')
  await snapshot(p,'aisle')
  await p.keyboard.press('Space');await p.waitForTimeout(221);await snapshot(p,'air')
  await p.waitForTimeout(572)
  await p.keyboard.press('Escape');assert.ok(await p.isVisible('#menu'))
  await snapshot(p,'pause')
  await p.click('#sound');await p.click('#sun');await p.click('#paint')
  for(const id of ['sound','sun','paint'])assert.equal(await p.getAttribute('#'+id,'aria-pressed'),'true')
  await p.click('#salon')
  await until(p,()=>document.querySelector('#quarter').textContent==='Salle à manger')
  await p.keyboard.down('w');await p.waitForTimeout(1156);await p.keyboard.up('w')
  await snapshot(p,'salon')
  await p.keyboard.press('n');await p.keyboard.press('b');await p.keyboard.press('m')
  for(const [key,quarter] of [['v','Champ de Mars'],['u','Pont Alexandre III'],['t','Champ de Mars'],['o','Montmartre'],['y','Sacré-Cœur'],['l','La Cuisine'],['g','Les Halles'],['r','Rue des Étoiles'],['j','Salle à manger'],['k','La Cuisine']]){
    await p.keyboard.press(key);await until(p,name=>document.querySelector('#quarter').textContent===name,3300,quarter)
  }
  await p.keyboard.press('h');assert.equal(await p.isVisible('#hud'),false)
  await p.keyboard.press('h');assert.ok(await p.isVisible('#pause'))
  await p.keyboard.down('s');await until(p,()=>document.querySelector('#quarter').textContent==='Gusteau’s')
  await p.keyboard.up('s');await p.waitForTimeout(181);await snapshot(p,'threshold')
  await p.keyboard.down('w');await until(p,()=>document.querySelector('#quarter').textContent==='La Cuisine')
  await p.keyboard.up('w')
  m.results.push('Kitchen spawn and movement','Jump','No collectibles or timer','Esc and menu controls','Sound, sunset, painted mode, hide UI','Ten travel keys','On foot from kitchen to balcony and back')
  await finish(t)
 }catch(e){await snapshot(p,'keyboard-failure');throw e}
}
async function restaurant(browser){
 const t=await openGame(browser,'restaurant',true),p=t.p,m=t.metrics
 try{
   const state=()=>p.evaluate(()=>({pos:paris.run.pos,room:paris.run.room,ride:paris.run.ride,cam:paris.engine.stats()}))
   await p.keyboard.press('j')
   await p.keyboard.down('a')
   await until(p,()=>!!paris.run.ride)
   assert.equal((await state()).ride.up,false)
   await until(p,()=>paris.run.pos.y<11.51)
   await snapshot(p,'lift-down')
   await p.keyboard.press('Escape')
   await p.keyboard.up('a')
   const stop=await state()
   await p.waitForTimeout(267)
   assert.deepEqual(await state(),stop)
   await p.keyboard.press('Escape')
   await p.keyboard.down('a')
   await until(p,()=>paris.run.room==='lobby')
   await snapshot(p,'foyer-out')
   await until(p,()=>paris.run.pos.z>9.924)
   await p.keyboard.up('a')
   await p.waitForTimeout(317)
   assert.equal((await state()).room,'')
   await p.keyboard.down('d')
   await until(p,()=>paris.run.ride?.up)
   await until(p,()=>paris.run.pos.y>7.55)
   assert.ok((await state()).cam.visible)
   await snapshot(p,'lift-up')
   await until(p,()=>paris.run.room==='dining')
   await p.keyboard.up('d')
   await snapshot(p,'back-inside')
   m.results.push('Step from the dining room into the lift','Pause in the shaft','Walk out through reception','Return from the street to the restaurant')
   await finish(t)
 }catch(e){
   await snapshot(p,'lift-failure');console.log('Lift state',await p.evaluate(()=>[paris.run.room,paris.run.pos,paris.run.vel,paris.run.wall,paris.run.ride]))
   throw e
 }
}
async function controls(browser){
 const t=await openGame(browser,'freeRoam',true),p=t.p,m=t.metrics
 const press=async key=>p.keyboard.press(key)
 const info=()=>p.evaluate(()=>({room:paris.run.room,pos:paris.run.pos,s:paris.run.surface,ground:paris.run.ground,zoom:paris.run.zoom,yaw:paris.run.yaw,stats:paris.engine.stats()}))
 try{
   assert.equal((await info()).s,'prep')
   const physical=await p.evaluate(()=>{
      const r=paris.run,rig=paris.engine.rig()
      return {name:r.room,floor:r.pos.y,ratCentre:r.pos,characterHeight:rig.Head[1]-r.pos.y,roofCount:paris.map.blocks.length+paris.map.suburbs.buildings.length}
   })
   m.results.push(physical)
   await p.mouse.move(768,329);await p.mouse.down();await p.mouse.move(608,364,{steps:5});await p.mouse.up()
   const beforeWheel=(await info()).zoom
   await p.mouse.wheel(0,-139);await until(p,limit=>paris.run.zoom<limit,2600,beforeWheel*.89)
   assert.ok(Math.abs((await info()).zoom/beforeWheel-Math.exp(-139*.0012))<.011)
   assert.ok((await info()).yaw<-.44,'A leftward mouse drag should look left')
   await press('z');await until(p,()=>paris.run.zoom===1&&Math.abs(paris.run.yaw-paris.run.facing)<.001)
   await press('t');await until(p,()=>paris.run.pos.z< -900&&paris.run.ground)
   await p.waitForTimeout(237);await snapshot(p,'champ')
   await press('u');await until(p,()=>paris.run.surface==='bridge'&&paris.run.ground)
   await p.waitForTimeout(188);await snapshot(p,'seine')
   await press('k');await p.keyboard.down('x');await until(p,()=>paris.run.sniff>.9)
   await snapshot(p,'sniff');await p.keyboard.up('x')
   await p.keyboard.down('w');await until(p,()=>paris.run.pos.z<1.164);await p.keyboard.up('w')
   await until(p,()=>paris.run.ground&&paris.run.surface==='tile')
   await p.keyboard.down('a');await p.keyboard.down('Shift')
   await until(p,()=>paris.run.room==='dining',7400)
   await p.keyboard.up('a');await p.keyboard.up('Shift')
   await snapshot(p,'through-doors')
   await p.keyboard.down('d');await until(p,()=>paris.run.room==='kitchen')
   await p.keyboard.up('d')
   await press('k');await p.keyboard.down('w');await p.keyboard.down('Shift')
   await until(p,()=>paris.run.walling&&paris.run.wall?.b?.kind==='counter')
   await snapshot(p,'climb')
   await p.keyboard.up('Shift');await p.keyboard.up('w')
   await press('r')
   await p.keyboard.down('w');await p.keyboard.down('Shift')
   await until(p,()=>paris.run.pos.z<74.295)
   await press('Space');await until(p,()=>paris.run.ground&&paris.run.pos.z<68)
   await until(p,()=>paris.run.pos.z<60.38);await press('Space')
   await until(p,()=>paris.run.sliding)
   await snapshot(p,'chute')
   await until(p,()=>paris.run.pos.z<40.43)
   await p.keyboard.down('e');await until(p,()=>!!paris.run.rope?.across)
   await snapshot(p,'approach')
   await until(p,()=>paris.run.rope?.caught&&paris.run.rope.angle>-.279)
   await snapshot(p,'swing')
   // Release on the forward arc. The screenshot can return before the
   // bottom of the swing on a fast renderer, or after automatic release.
   await until(p,()=>paris.run.rope?.angle>.74||paris.run.afterGrip>0)
   await p.keyboard.up('e')
   await until(p,()=>paris.run.surface==='canvas'&&paris.run.ground)
   await snapshot(p,'canvas')
   await until(p,()=>paris.run.room==='kitchen')
   await p.keyboard.up('w');await p.keyboard.up('Shift')
   await press('v');await p.keyboard.down('w');await p.keyboard.down('e')
   await until(p,()=>!paris.run.ground&&!!paris.run.rope,1800).catch(()=>{})
   await p.keyboard.up('e');await p.keyboard.down('q')
   await until(p,()=>paris.run.diving)
   await snapshot(p,'dive')
   await p.keyboard.up('w');await p.keyboard.up('q')
   await press('r');await p.keyboard.down('e');await until(p,()=>!!paris.run.rope&&!paris.run.rope.across)
   await p.keyboard.up('e')
   await press('k');await press('Escape')
   const before=await info()
   await p.keyboard.down('w');await p.waitForTimeout(250);await p.keyboard.up('w')
   assert.deepEqual((await info()).pos,before.pos)
   await press('Escape')
   m.results.push('Drag and wheel','Sniff pose','Cross the swing doors in both directions','Counter climb','Two jumps, gutter slide, light cable swing, awning and kitchen','Dive','Free swing','Pause freezes player')
   await finish(t)
 }catch(e){console.error(await info());await snapshot(p,'controls-failure');throw e}
}
async function touchscreen(browser){
 const t=await openGame(browser,'touch',true,true),p=t.p,m=t.metrics
 try{
  await p.evaluate(()=>{
   window.touchTrace=[]
   for(const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])addEventListener(name,e=>{touchTrace.push([e.type,e.pointerId,e.target.id,Math.round(e.clientY),Math.round(performance.now())])})
  })
  const session=await p.context().newCDPSession(p)
  const center=async selector=>{
    const b=await p.locator(selector).boundingBox();assert.ok(b,selector+' should be visible')
    return {x:b.x+b.width/2,y:b.y+b.height/2}
  }
  const stick=await center('#stick'),jump=await center('#vault'),swing=await center('#swing')
  const point={...stick,id:0},active=[point]
  const send=async type=>session.send('Input.dispatchTouchEvent',{type,touchPoints:active})
  const press=async b=>{active.push({...b,id:1});await send('touchStart')}
  const up=async()=>{const p=active.pop();await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[p]})}
  await snapshot(p,'touch-home')
  await send('touchStart');point.y-=43;await send('touchMove')
  await until(p,()=>paris.run.pos.z<2.072)
  await press(jump);await until(p,()=>!paris.run.ground&&paris.run.vel.y>1.0);await up()
  await snapshot(p,'touch-air')
  await until(p,()=>paris.run.ground&&paris.run.pos.z<.15)
  await up()
  await p.waitForTimeout(380)
  await p.tap('#pause');await snapshot(p,'touch-menu')
  await p.tap('#salon');await until(p,()=>paris.run.room==='dining'&&document.getElementById('swing').textContent==='Sniff')
  assert.equal(await p.textContent('#swing'),'Sniff')
  const b={...swing,id:0};active.push(b);await send('touchStart')
  await until(p,()=>paris.run.sniff>.8);await up()
  await p.tap('#pause');await p.tap('#rooftop');await until(p,()=>!paris.run.room&&document.getElementById('swing').textContent==='Swing')
  assert.equal(await p.textContent('#swing'),'Swing')
  point.y=stick.y;active.push(point);await send('touchStart');point.y-=49;await send('touchMove')
  await press(swing);await until(p,()=>!!paris.run.rope)
  await snapshot(p,'touch-swing');await up();await up()
  await p.tap('#pause');await p.tap('#summit')
  await until(p,()=>document.querySelector('#quarter').textContent==='Champ de Mars')
  await p.tap('#pause');await p.tap('#resume')
  const fingers=[{x:131,y:355,id:0},{x:241,y:355,id:1}]
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers})
  fingers[0].x-=29;fingers[1].x+=27
  await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:fingers})
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await until(p,()=>paris.run.zoom<.926)
  m.results.push('Virtual stick','Jump while holding move','Sniff','Move and swing together','Pause and resume','Dining and tower travel','Pinch zoom')
  await finish(t)
 }catch(e){console.log('Touch trace',await p.evaluate(()=>window.touchTrace));await snapshot(p,'touch-failure');throw e}
}
async function tryWebKit(){
 const browser=await webkit.launch({headless:true})
 try{
  const t=await openGame(browser,'webkit',false,true),p=t.p
  await snapshot(p,'webkit')
  await p.tap('#pause');await p.tap('#summit')
  await until(p,()=>document.querySelector('#quarter').textContent==='Champ de Mars')
  const box=await p.locator('#stick').boundingBox()
  await p.mouse.move(box.x+56,box.y+56)
  await p.mouse.down();await p.mouse.move(box.x+56,box.y+12,{steps:5})
  await p.waitForTimeout(646);await p.mouse.up()
  await p.tap('#vault');await p.waitForTimeout(315)
  await snapshot(p,'webkit-move')
  await p.tap('#pause');await p.tap('#rooftop')
  await until(p,()=>document.querySelector('#quarter').textContent==='Rue des Étoiles')
  t.metrics.results.push('Mobile layout, pause, move, jump, summit and home')
  await finish(t)
 }finally{await browser.close()}
}
if(!selected.length||selected.some(s=>s!=='webkit')){
 const b=await launch()
 try{
   for(const [name,fn] of Object.entries({keyboard:publicKeyboard,controls,restaurant,touch:touchscreen}))if(runTest(name))await fn(b)
 }finally{await b.close()}
}
if(runTest('webkit'))await tryWebKit()
