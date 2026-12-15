import {checkInput} from './cuisine/checkInput.js'
import {atRail,servingHint} from './cuisine/tickets.js'
import {canDive} from './cuisine/plunge.js'
import {chefGestures} from './cuisine/chefGestures.js'
import {counterPointer} from './cuisine/counterPointer.js'
import {hatPointer} from './cuisine/hatPointer.js'
import {kitchenHands} from './cuisine/kitchenHands.js'
import {heatPointer} from './cuisine/dialInput.js'
import {curlSteering} from './cuisine/strings.js'
import {cueBoard} from './cuisine/guidance.js'
import {visitChef} from './atlas/brigade.js'
import {atlas} from './atlas/index.js'
import {renderScale} from './display.js'
import {soundscape} from './audio.js'
import {stage} from './stage.js'
import {chirrup} from './cuisine/visit.js'
import {readPad,cursor,thumb,turnView,dragView,zoomView,wheelZoom} from './controls.js'
import {createMap,home,summit,kitchen,district,dining,street,windowSide,serviceCart,quays,launch,canalArrival,awning,plaza,approachHill,overlook} from './map.js'
import {Explorer} from './movement.js'
import {clamp,mix} from '../run.js'
const $=s=>document.getElementById(s)
const keys=new Set(),pointers=new Map(),mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
const map=createMap(),run=new Explorer(map,event)
let freeze=false
let engine=null,paused=false,hud=true,sound=false,sunset=false,night=1,paint=false,first=true,flashTime=0,camJump=true,lock=false
let context=null,mixBoard=null,score=false,pressedSwing=false,pressedDive=false,pressedHat=false
let stick=thumb(0,0),pressedJump=false
const checks=checkInput(run,()=>{clearInput();flashTime=0;first=false;camJump=true})
const controller=readPad(),journal=atlas(map,run,option,meet)
const cues=cueBoard(),steer=curlSteering(run),dial=heatPointer(run),cookHands=kitchenHands(run),cap=hatPointer(run,hat)
const lessons=chefGestures(run,secondary=>{
 if(paused||!run.interaction.use(run,secondary))return false
 first=false
 return true
})
const counter=counterPointer(run,(secondary,target)=>{
 if(!paused&&run.interaction.use(run,secondary,target))first=false
})
let usingPad=false,pressedUse=false
function inputHints(pad=false){
 if(usingPad===pad&&$('menu').dataset.mode)return
 usingPad=pad
 const mode=pad?'controller':mobile?'touch':'keyboard'
 $('menu').dataset.mode=mode
 document.body.classList.toggle('touch',mode==='touch')
 const keys=pad?['Left stick  ·  A','LB  ·  RT','Hold X  ·  B','Right stick  ·  RB / LT','View  ·  Hold X']:
    mobile?['Stick  ·  Jump','Nudge  ·  Push past rim','Swing  ·  Dive','Drag  ·  Pinch','Hold Sniff']:
    ['W A S D  ·  Space','Hold C  ·  Shift','Hold E  ·  Q','Right-drag or arrows  ·  Scroll','H  ·  Hold X']
 keys.push(...(pad?['↑  ·  ↓ / A','Left stick  ·  B']:mobile?['Hat  ·  Use / Cook','Stick  ·  Back']:['Enter  ·  E','A D  ·  Q']))
 const help=document.querySelectorAll('#menu dd')
 help.forEach((node,i)=>node.textContent=keys[i])
 help[4].previousElementSibling.textContent=mobile&&!pad?'Sniff near a dish':'Hide controls · Sniff'
 const read=pad?'Press left or right on the D-pad':mobile?'Tap Orders':'Press Tab'
 $('tip').textContent=read+' in the restaurant to see four favourite dishes. Choose one or cook freely. Serve guests yourself or ring the bell and follow the waiter.'
 $('keys').hidden=mobile||pad
 $('padlegend').hidden=!pad
}
inputHints()
let last=performance.now(),lastMouse=last,initial=last,frames=0
const display=renderScale()
let blur=true
const canvas=$('scene'),params=new URLSearchParams(location.search),test=params.has('test')
function show(text,sub='',duration=1710){
  const panel=$('feedback')
  panel.firstElementChild.textContent=text;panel.lastElementChild.textContent=sub
  panel.style.opacity='1';flashTime=performance.now()+duration
}
function soundControls(){
 try{
    if((sound||score)&&!context){
       context=new AudioContext({latencyHint:'interactive'})
       mixBoard=soundscape(context)
    }
    mixBoard?.set(sound,score,paused)
 }catch{
    sound=false;score=false
    show('Audio unavailable')
 }
}
function event(type,data){
 mixBoard?.event(type,data)
 if(type==='water'||type==='limit'){camJump=true;show(type==='water'?'Back on dry land':'Back in Paris')}
 if(type==='warp'||type==='water'||type==='limit')journal.track.cut()
 if(type==='warp'){camJump=true;placeTime=performance.now();flashTime=0}
 if(type==='hat'){
    if(data==='play')show('Linguini',usingPad?'Use the left stick to walk. Hold X to peek.':mobile?'Use the stick to walk. Hold Peek to lift the hat.':'Move with WASD. Hold X to peek under the hat.',2340)
 }
 if(type==='season'||type==='station'||type==='pick'||type==='rustle'||type==='sample'&&data==='dip')flashTime=0
 if(type==='carry')show(data,'Carry the slice to a pot or climb into Linguini’s hat.',1940)
 if(type==='added')show(data+' in the pot',run.chef.inControl?'Stir it into the soup.':'Hop in for a taste.',1380)
 if(type==='favourite')show(data.name+'’s favourite',data.dish+'  ·  Table '+data.table,2310)
 if(type==='taste')show(data.name,data.flavour,1930)
 if(type==='accord'&&data.both)show(data.name,data.flavour,2430)
 if(type==='simmer')show('Ready to finish','Choose a garnish. Hold '+(usingPad?'A':mobile?'Finish':'E')+' to decorate it yourself.',1750)
 if(type==='sear')show('Baste the vegetables',usingPad?'Hold A to spoon the sauce over them.':mobile?'Hold Baste to spoon the sauce over them.':'Hold E to spoon the sauce over them.',1840)
 if(type==='plate')show(data,servingHint(run.cooking),3240)
 if(type==='serve')show('Bon appétit',data.title+' is ready for service',2070)
 if(type==='follow'){camJump=true;flashTime=0}
 if(type==='noGrip')show('Out of reach','Aim toward a higher light or rooftop.',1190)
}
let lastPlace='',placeTime=0
function settings(){
 for(const [id,on] of [['sound',sound],['score',score],['sun',sunset],['paint',paint],['blur',blur],['fullscreen',!!document.fullscreenElement]])$(id).setAttribute('aria-pressed',String(on))
 $('resolution').textContent=display.title
 $('touch').hidden=paused||!mobile
 $('hud').hidden=paused||!hud
 $('shade').hidden=$('menu').hidden=!paused
}
function clearInput(){
 clearHover()
 for(const p of heldPointers.values())if(p.el.hasPointerCapture(p.id))p.el.releasePointerCapture(p.id)
 heldPointers.clear();steer.release();dial.release();cookHands.release();cap.release();lessons.release();counter.release();canvas.classList.remove('pullable','pulling','hat-target')
 keys.clear();stick=thumb(0,0);pressedHat=pressedUse=pressedSwing=pressedDive=pressedJump=false;pointers.clear();$('stick').classList.remove('dash');$('stickpad').style.transform='none'
}
function pause(state=!paused){
 if(!engine)return
 paused=state;clearInput();settings()
 if(paused){$('menu').scrollTop=$('settings').scrollTop=0;journal.open();$('resume').focus({preventScroll:true});soundControls()}
 else{canvas.focus({preventScroll:true});soundControls();last=performance.now()}
}
function meet(name){
 if(!paused)return
 first=false
 clearInput()
 const ok=visitChef(run,name)
 pause(false)
 if(!ok)show('No clear landing','Move closer to Linguini to climb in.')
 guide(performance.now())
}
function restart(name){
 first=false
 clearInput();run.warp(name)
 if(paused)pause(false)
 settings();guide(performance.now())
}
function option(id){
 if(!engine)return
 switch(id){
  case 'sound':sound=!sound
   soundControls()
   if(!paused)show(sound?'Sound on':'Sound off','',850);break
  case 'score':score=!score;soundControls()
   if(!paused)show(score?'Music on':'Music off','',850);break
  case 'sun':sunset=!sunset;break
  case 'paint':paint=!paint;lock=true;break
  case 'blur':blur=!blur;lock=true;break
  case 'graphics':engine.quality(display.select());lock=true;break
  case 'fullscreen':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.())?.catch(()=>show('Use browser fullscreen'));break
  case 'salon':restart('dining');break
  case 'rooftop':restart('home');break
  case 'summit':restart('tower');break
  case 'street':restart('street');break
  case 'canal':restart('canalArrival');break
  case 'awning':restart('awning');break
  case 'bateau':restart('launch');break
  case 'seine':restart('quays');break
  case 'butte':restart('approachHill');break
  case 'belvedere':restart('overlook');break
  case 'esplanade':restart('plaza');break
  case 'centre':run.introduction=null;run.cooking.viewYaw=run.cooking.viewPitch=0;run.cooking.viewZoom=1;run.yaw=run.facing;run.pitch=run.room?.146:.105;run.zoom=1;run.manual=0;run.opening=run.atWindow=0;camJump=true;if(paused)pause(false);break
  case 'trolley':restart('serviceCart');break
  case 'copper':restart('windowSide');break
  case 'bistro':restart('kitchen');break
 }
 settings()
}
function hat(){
 if(paused||!engine||run.broth.dive)return
 first=false
 if(!run.chef.mounted&&run.room!=='kitchen'&&!run.chef.near(run))return
 if(run.chef.inControl){
    if(!run.chef.board(run))show('Find a clear place to jump down')
 }else if(!run.chef.mounted)run.chef.greet(run)
}
function interact(secondary=false){
 if(paused||!engine)return
 first=false
 if(hud&&checks.rail(secondary))return
 if(run.chef.visit&&!secondary)chirrup(run.chef,run)
 else if(run.chef.inControl&&secondary)run.chef.toggleInside(run)
 else if(run.chef.inControl)run.cooking.open(run)
 else if(!run.chef.mounted)run.interaction?.use(run,secondary)
}
function action(){
 if(paused||!engine)return
 first=false
 if(run.chef.mounted)interact()
 else run.jump()
}
for(const id of ['sound','score','sun','paint','fullscreen','graphics','blur','salon','rooftop','summit','bistro','street','copper','trolley','seine','esplanade','butte','belvedere','bateau','canal','awning','centre'])$(id).onclick=()=>option(id)
$('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false)
document.addEventListener('fullscreenchange',settings)
const shortcuts={KeyM:'sound',KeyI:'score',KeyN:'sun',KeyB:'paint',KeyF:'fullscreen',KeyR:'rooftop',KeyV:'summit',KeyK:'bistro',KeyJ:'salon',KeyL:'copper',Digit1:'trolley',Digit2:'bateau',Digit3:'canal',Digit4:'awning',KeyG:'street',KeyT:'esplanade',KeyU:'seine',KeyO:'butte',KeyY:'belvedere',KeyZ:'centre'}
window.addEventListener('keydown',e=>{
 if(!engine||e.ctrlKey||e.altKey||e.metaKey)return
 const c=e.code
 inputHints(false)
 if(!paused&&hud&&checks.key(e)){e.preventDefault();return}
 if(paused&&c.startsWith('Arrow')){
   e.preventDefault()
   selectButton(Number(c==='ArrowDown')-Number(c==='ArrowUp'),Number(c==='ArrowRight')-Number(c==='ArrowLeft'))
   return
 }
 if(!paused&&['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(c))e.preventDefault()
 if(e.repeat)return
 if(c==='Escape'||c==='KeyP'){pause();return}
 if(shortcuts[c]){option(shortcuts[c]);return}
 if(c==='KeyH'){hud=!hud;settings();return}
 if(paused){if(c==='KeyE'||c==='KeyQ')journal.flip(c==='KeyE'?1:-1);return}
 if(c==='Enter'||c==='Digit5'){e.preventDefault();keys.add(c);hat();return}
 keys.add(c)
 if(c==='KeyQ'&&(atRail(run,true)||run.chef.inControl||!run.chef.mounted&&(run.interaction.prompt?.extra||run.interaction.current?.type==='menu')))interact(true)
 if(c==='KeyX'&&run.cooking.taste(run)){first=false;return}
 if(c==='KeyX'&&(run.broth.dive||canDive(run)))run.broth.asked=true
 if(c==='Space')action()
 if(c==='KeyE'&&run.room)interact()
 if(c==='KeyQ'&&run.cooking.active&&!['serve','release'].includes(run.cooking.state))run.cooking.cancel()
 if((c==='KeyA'||c==='KeyD')&&run.cooking.active){
    const direction=c==='KeyA'?-1:1,cook=run.cooking
    if(cook.change(direction)){
       cook.direction=direction
       run.emit('select',cook.cutting?cook.selection:cook.spice)
    }
 }
 if(['KeyW','KeyS','KeyD','KeyA','KeyE','KeyQ','KeyX'].includes(c))first=false
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('pointerdown',()=>inputHints(false))
const heldPointers=new Map()
document.addEventListener('gotpointercapture',e=>heldPointers.set(e.pointerId,{el:e.target,id:e.pointerId}))
document.addEventListener('lostpointercapture',e=>heldPointers.delete(e.pointerId))
window.addEventListener('blur',()=>{if(!test&&engine&&!paused&&!first)pause(true);else clearInput()})
document.addEventListener('visibilitychange',()=>{if(!test&&document.hidden&&engine&&!paused&&!first)pause(true)})
// Coalesce hover raycasts and route previews, never the actual presses.
let hover=null
function clearHover(){
 hover=null
 counter.aim(null)
 canvas.classList.remove('hat-target','pullable')
}
function preview(e){
 const pull=steer.hit(e,engine)||dial.hit(e,engine)||cookHands.hit(e,engine)||lessons.hit(e,engine)
 canvas.classList.toggle('pullable',!!pull)
 const crown=!pull&&!!cap.hit(e,engine)
 const a=counter.aim(pull||crown?null:e,engine)
 canvas.classList.toggle('hat-target',crown||a)
}
canvas.onpointerdown=e=>{
 if(!engine||paused)return
 clearHover()
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.focus({preventScroll:true})
 if(pointers.size>1){steer.release();dial.release();cookHands.release();cap.release();lessons.release();counter.release();canvas.classList.remove('pulling','hat-target')}
 else if(e.button===0&&(steer.press(e,engine)||dial.press(e,engine)||cookHands.press(e,engine)||cap.press(e,engine)||lessons.press(e,engine)||counter.press(e,engine)))canvas.classList.add('pulling')
}
canvas.onpointerleave=clearHover
canvas.onpointermove=e=>{
 lastMouse=performance.now();canvas.classList.remove('idle')
 const prev=pointers.get(e.pointerId)
 if(!prev||paused){
    if(!paused&&engine&&e.pointerType==='mouse'&&!e.buttons)hover=e
    return
 }
 const next=[e.clientX,e.clientY]
 if(pointers.size===1){
   if(steer.move(e)||dial.move(e)||cookHands.move(e)||lessons.move(e)){pointers.set(e.pointerId,next);return}
   // Keep the press origin while deciding between a tap and a drag.
   if(cap.move(e)||counter.move(e))return
   dragView(run,next[0]-prev[0],next[1]-prev[1],e.pointerType==='touch',innerWidth,innerHeight)
 }else{
   const other=[...pointers.entries()].find(([k])=>k!==e.pointerId)[1]
   const d=v=>Math.max(1,Math.hypot(other[0]-v[0],other[1]-v[1]))
   if(run.introduction)run.manual=2
   zoomView(run,d(prev)/d(next))
 }
 pointers.set(e.pointerId,next)
}
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=e=>{
   if(!pointers.delete(e.pointerId)||pointers.size)return
   steer.release();dial.release();cookHands.release(e);cap.release(e);lessons.release(e);counter.release(e);canvas.classList.remove('pulling','pullable','hat-target')
   const book=run.interaction.current
   if(book?.type==='menu'&&window.innerWidth<window.innerHeight*.78&&book.zoom>.78){
      const through=book.pan+(run.yaw-book.yaw)*1.353
      book.pan=through>0?1:-1
      run.yaw=book.yaw
   }
}
canvas.onwheel=e=>{
 e.preventDefault()
 if(!paused&&engine&&e.deltaY){
    if(run.introduction)run.manual=2
    wheelZoom(run,e.deltaY,e.deltaMode,innerHeight)
 }
}
canvas.oncontextmenu=e=>e.preventDefault()
const stickMove=e=>{
 const r=$('stick').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 stick=thumb(x,y,stick.sprint)
 const travel=stick.sprint?39:32
 $('stick').classList.toggle('dash',stick.sprint)
 $('stickpad').style.transform='translate('+stick.x*travel+'px,'+-stick.z*travel+'px)';first=false
}
$('stick').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);stickMove(e)}
$('stick').onpointermove=e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))stickMove(e)}
$('stick').onpointercancel=$('stick').onlostpointercapture=$('stick').onpointerup=()=>{stick=thumb(0,0);$('stick').classList.remove('dash');$('stickpad').style.transform='none'}
for(const id of ['swing','dive']){
 const b=$(id)
 const set=on=>{if(id==='swing')pressedSwing=on;else pressedDive=on}
 b.onpointerdown=e=>{
    first=false
    if(id==='swing'&&(run.broth.dive||canDive(run)))run.broth.asked=true
    if(id==='dive'&&run.cooking.active){
       if(!['serve','release'].includes(run.cooking.state))run.cooking.cancel()
       return
    }
    b.setPointerCapture(e.pointerId);set(true)
 }
 b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>set(false)
}
const toque=$('toque')
toque.onpointerdown=e=>{
 e.preventDefault();toque.setPointerCapture(e.pointerId)
 pressedHat=true;hat()
}
toque.onpointerup=toque.onpointercancel=toque.onlostpointercapture=()=>{pressedHat=false}
$('sample').onpointerdown=e=>{e.preventDefault();if(!run.cooking.taste(run))interact(true)}
$('use').onpointerdown=e=>{
 e.currentTarget.setPointerCapture(e.pointerId);pressedUse=true;interact()
}
$('use').onpointerup=$('use').onlostpointercapture=$('use').onpointercancel=()=>{pressedUse=false}
const vault=$('vault')
vault.onpointerdown=e=>{vault.setPointerCapture(e.pointerId);pressedJump=true;action()}
vault.onpointercancel=vault.onlostpointercapture=vault.onpointerup=()=>{pressedJump=false}
function selectButton(line,across){
  if(journal.steer(line,across))return
  const buttons=Array.from(document.querySelectorAll('#controls button'))
  const index=buttons.indexOf(document.activeElement)
  const button=buttons[cursor(index,buttons.length,line,across)]
  button.focus({preventScroll:true})
  button.scrollIntoView({block:'nearest'})
}
function pollController(dt){
  const p=controller()
  if(!p||!p.active)return
  inputHints(true)
  if(!paused&&hud&&checks.pad(p))return
  if(p.pause||paused&&p.back){pause();return}
  if(paused){
    if(p.flip)journal.flip(p.flip)
    if(p.line||p.across)selectButton(p.line,p.across)
    if(p.jump&&$('menu').contains(document.activeElement))document.activeElement.click()
    return
  }
  if(p.hud){hud=!hud;settings()}
  if(p.sample)run.cooking.taste(run)
  if(p.centre)option('centre')
  if(p.line<0)hat()
  if(p.line>0)interact()
  if(p.back&&(atRail(run,true)||run.chef.inControl||!run.chef.mounted&&(run.interaction.prompt?.extra||run.interaction.current?.type==='menu')))interact(true)
  if(p.across&&run.cooking.active&&run.cooking.change(p.across))run.emit('select',run.cooking.cutting?run.cooking.selection:run.cooking.spice)
  if(p.jump)action()
  turnView(run,p.yaw*dt*2.961,p.pitch*dt*1.629)
  if(p.zoom)zoomView(run,Math.exp(p.zoom*dt*1.374))
  first=false
  return p
}
function guide(now){
 const p=run.pos,room=run.room
 const title=run.cooking.following&&run.cooking.orders.q>11?'Salle à manger':district(p.x,p.z,p.y)
 if(title!==lastPlace){
   lastPlace=title;placeTime=now
   $('quarter').textContent=title
   $('name').textContent=room?'Gusteau’s':'Paris'
 }
 $('identity').classList.toggle('quiet',now-placeTime>4610)
 $('pause').classList.toggle('quiet',now-initial>5130)
 const welcome=first&&now-initial<5800
 $('keys').style.opacity=welcome?'1':'0'
 $('padlegend').style.opacity=welcome?'1':'0'
 checks.update(usingPad,mobile,welcome)
 cues(run,engine,usingPad,mobile&&!usingPad,welcome,pressedHat,usingPad?null:counter.preview())
 if(now>flashTime)$('feedback').style.opacity=0
 if(mobile){
   $('swing').textContent=run.chef.inControl||run.interaction.current?.type==='nap'?'Peek':run.broth.dive?'Surface':canDive(run)?'Dive':room?'Sniff':'Swing'
   $('dive').textContent=run.cooking.active?'Back':room?'Sprint':'Dive'
 }
}
const key=c=>Number(keys.has(c))
function sample(dt,pad){
   if(hover){preview(hover);hover=null}
   turnView(run,(key('ArrowRight')-key('ArrowLeft'))*dt*2.21,(key('ArrowDown')-key('ArrowUp'))*dt*1.32)
   const indoor=!!run.room
   counter.input(dt)
   const handHat=cap.input(dt)
   const grab=pressedSwing||pad?.grab||handHat==='peek'
   const pull=steer.input()
   if(!pull&&!dial.live()&&!cookHands.live()&&!cap.live()&&!lessons.live()&&!counter.live()&&canvas.classList.contains('pulling'))canvas.classList.remove('pulling','pullable')
   const x=(pull?.x||0)+stick.x+key('KeyD')-key('KeyA')+(pad?.x||0)
   const z=(pull?.z||0)+stick.z+key('KeyW')-key('KeyS')+(pad?.z||0)
   const route=counter.steer(dt,Math.abs(x)+Math.abs(z)>.035||key('KeyX')||key('KeyQ')||key('KeyE')||
      pressedSwing||pressedUse||pressedJump||pressedDive||key('Space')||pad?.grab||pad?.sprint||pad?.vault)
   const assist=lessons.input(dt,Math.abs(x)+Math.abs(z)>.035||key('KeyE')||key('KeyQ')||key('Space')||key('KeyX')||pressedJump||pressedUse||pressedSwing||pressedDive||pad?.pull)
   run.step(dt,{
     hat:key('Enter')||key('Digit5')||pressedHat||pad?.hat||handHat==='palm',
     hand:pull?.side||0,x:assist?.x??route?.x??x,z:assist?.z??route?.z??z,
     sprint:!route&&(key('ShiftLeft')||key('ShiftRight')||stick.sprint||pad?.sprint||indoor&&pressedDive&&!run.cooking.active),
     walk:!route&&(key('KeyC')||pad?.walk),vault:pressedJump||key('Space')||pad?.vault,
     sniff:key('KeyX')||indoor&&grab,swing:!indoor&&(grab||key('KeyE')),
     use:indoor&&(assist?.use||key('KeyE')||pressedUse||(run.interaction.balance?.kind==='chives'||['lather','lesson'].includes(run.interaction.current?.type))&&pad?.pull),
     dive:(!indoor||!!run.cooking.active)&&pressedDive||key('KeyQ')||pad?.dive
   })
}
function draw(now){
 if(freeze){last=now;requestAnimationFrame(draw);return}
 const dt=clamp((now-last)*.001,0,.069)
 last=now
 const pad=pollController(dt)
 if(!paused){
   sample(dt,pad)
   journal.track.visit(run.pos)
 }
 const before=night
 night=mix(night,sunset?0:1,1-Math.exp(-dt*3.85))
 if(!paused||camJump||Math.abs(night-before)>.00001||lock){
   engine.draw(run,dt,night,paint?1:0,camJump,blur);camJump=false;lock=false
 }
 if(!paused)mixBoard?.update(run)
 if(!paused&&(hud||mobile))guide(now)
 if(now-lastMouse>2360&&!paused)canvas.classList.add('idle')
 if(!paused&&dt>0&&now-initial>1700&&!document.hidden){
   const adjust=display.step(dt)
   if(adjust)engine.quality(adjust)
 }
 frames++;requestAnimationFrame(draw)
}
window.addEventListener('resize',()=>{engine?.quality(display.reset());camJump=true})
async function start(){
 const meter=$('progress'),bytes=Number(meter.dataset.bytes)
 let assets=0,step=8,observer
 function progress(){
   meter.value=bytes&&observer?Math.max(8,Math.round(47*Math.min(assets/bytes,1)+.53*step)):step
 }
 if(bytes&&globalThis.PerformanceObserver?.supportedEntryTypes?.includes('resource')){
    observer=new PerformanceObserver(list=>{
       for(const item of list.getEntries()){
          if(item.name.startsWith(location.origin+'/assets/'))assets+=item.decodedBodySize||0
       }
       progress()
    })
    observer.observe({type:'resource',buffered:true})
 }
 try{
    engine=await stage(canvas,map,p=>{
       step=p
       if(bytes&&p>=66){
          assets=bytes
          $('loading').textContent=p<86?'Lighting the kitchen':'Setting the table'
       }
       progress()
    })
 }finally{observer?.disconnect()}
 if(params.get('place')==='street'){run.reset(street);first=false}
 if(params.get('place')==='trolley'){run.reset(serviceCart);first=false}
 if(params.get('place')==='counter'){run.reset(windowSide);first=false}
 if(params.get('place')==='park'){run.reset(plaza);first=false}
 if(params.get('place')==='canal'){run.reset(canalArrival);first=false}
 if(params.get('place')==='awning'){run.reset(awning);first=false}
 if(params.get('place')==='boat'){run.reset(launch);first=false}
 if(params.get('place')==='seine'){run.reset(quays);first=false}
 if(params.get('place')==='hill'){run.reset(approachHill);first=false}
 if(params.get('place')==='bell'){run.reset(overlook);first=false}
 if(params.get('place')==='tower'){run.reset(summit);first=false}
 if(params.get('place')==='home'){run.reset(home);first=false}
 if(params.get('place')==='dining'){run.reset(dining);first=false}
 if(params.get('light')==='sunset'){sunset=true;night=0}
 if(params.has('clean'))hud=false
 engine.draw(run,0,night,0,true)
 if(test)window.paris={run,map,engine,sample,pollController,audio:()=>mixBoard,freeze(state){freeze=state},still(delta=.0167,hard=false){engine.draw(run,delta,night,paint?1:0,hard,blur);if(hud)guide(performance.now())},view:()=>({paused,night,paint,blur,detail:display.title,first,frames}),scenario(place){run.reset(place);camJump=true},setLight(k){night=k;sunset=!k;camJump=true}}
 run.interaction.scan(run)
 $('progress').value=100;settings();guide(performance.now())
 requestAnimationFrame(()=>{
   $('cover').style.opacity=0;$('cover').style.pointerEvents='none'
   setTimeout(()=>$('cover').hidden=true,340)
   initial=last=performance.now();canvas.focus({preventScroll:true});requestAnimationFrame(draw)
 })
}
start().catch(e=>{
 console.error(e)
 $('loading').textContent=/fetch|network|load a texture|^Asset /i.test(e.message)?
    'The download was interrupted. Please try again.':'Use a browser with WebGL 2 for the open city.'
 $('progress').hidden=true;$('fallback').hidden=false
})
