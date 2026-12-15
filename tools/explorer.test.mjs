import test from 'node:test'
import assert from 'node:assert/strict'
import {Explorer,cameraLimit,inside,height,radius,step} from '../src/paris/movement.js'
import {createMap,home,summit,river,edge,kitchen,dining,roofY,district} from '../src/paris/map.js'
import {snowDepth} from '../src/paris/drifts.js'
import {sheetAt,trackAt,rails,clothHeight} from '../src/paris/track.js'
import {lift,liftState} from '../src/paris/house/lift.js'
import {base,benches,work,serving,tables,stoves,seats,windowSide} from '../src/paris/house/layout.js'
import {byGlass} from '../src/paris/house/mise.js'
import {headroom,followArm} from '../src/paris/camera.js'
import {Vector3} from 'three'

const map=createMap(),eps=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' should be close to '+b)
function spawn(start=kitchen){
 const events=[],r=new Explorer(map,(type,data)=>events.push({type,data}))
 r.reset(start)
 return {r,events}
}
function runFor(r,seconds,cmd={},hz=60){
 for(let i=0;i<Math.round(seconds*hz);i++)r.step(1/hz,typeof cmd==='function'?cmd(r,i/hz):cmd)
}
test('The street grid, supports, anchors and attachments agree',()=>{
 const b=createMap()
 assert.deepEqual(b.anchors,map.anchors)
 assert.ok(map.blocks.length>=490&&map.anchors.length>2000)
 for(const item of map.colliders){
   assert.ok(map.near(item.x,item.z).includes(item))
   assert.ok(item.top>item.y0&&item.r>item.l&&item.s>item.n)
 }
 for(const s of map.strings)assert.ok(s.low.y<s.a.y&&s.low.y<s.c.y)
 assert.ok(map.near(kitchen.x,kitchen.z).length<77)
})
test('No timer or pickup state. The first playable frame is on the 91 cm kitchen bench',()=>{
 const {r,events}=spawn()
 assert.equal(r.room,'kitchen')
 runFor(r,15)
 assert.equal(r.surface,'prep')
 assert.equal(r.ground,true)
 assert.equal(r.pos.y,kitchen.y)
 eps(r.pos.y-base,.91)
 assert.deepEqual(events,[])
 assert.equal(r.time,undefined)
 assert.equal(r.found,undefined)
 assert.equal(map.herbs,undefined)
 assert.equal(district(0,kitchen.z,kitchen.y),'La Cuisine')
})
test('Metric dimensions leave two usable aisles and headroom for the low gait',()=>{
 assert.ok(2*radius<.12&&height<.15&&step<.04)
 assert.ok(stoves[1].x-stoves[0].x-stoves[1].w>1.5)
 assert.ok(benches.every(b=>b.h>.875&&b.h<.962))
 assert.ok(work.w>4&&work.d>1.28&&serving.s*3.076>.27)
 assert.equal(tables.flatMap(seats).length,52)
 const position={x:0,y:base,z:work.z}
 const clearance=headroom(map,position,0,-1)
 assert.ok(clearance>height&&clearance<.192)
})
test('The camera respects a wall and passes under an overhead opening',()=>{
 const b={l:0,r:5,n:0,s:5,top:8,y0:4}
 assert.equal(cameraLimit([b],{x:2,y:1,z:1},0,0,1,8),8)
 const d=cameraLimit([b],{x:2,y:6,z:-3},0,0,1,8)
 assert.ok(d<3&&d>2.75)
 const round={...b,x:2.5,z:2.5,round:2.5}
 assert.ok(cameraLimit([round],{x:.15,y:5,z:-3},0,0,1,7)>4.2)
})
test('Manual orbit fits below the shelf at shallow and steep pitch',()=>{
 const camera={position:new Vector3()},arm=followArm(map)
 const {r}=spawn({x:.47,y:base,z:3.413,yaw:0,pitch:0})
 const target=new Vector3(.47,base+.076,3.413)
 r.manual=1
 for(let n=0;n<20;n++){
   r.yaw=Math.PI*n/10
   for(const angle of [-.691,-.193,.03,.688,1.311]){
     const d=arm(camera,target,r,angle,.559,.1595,1/60,true)
     assert.ok(d>.245)
     assert.ok(camera.position.y>base+.031&&camera.position.y<base+.14)
   }
 }
})
test('Warp resets control state, suspended swing, rotation and elevation',()=>{
 const {r,events}=spawn()
 for(const [name,s] of Object.entries({tower:summit,kitchen,dining,home})){
   r.jump();r.pitch=1.07;r.zoom=.55;r.warp(name)
   runFor(r,.13)
   assert.equal(r.rope,null);assert.equal(r.ride,null)
   eps(r.pos.y,s.y);eps(r.yaw,s.yaw);eps(r.zoom,1)
   assert.ok(r.ground)
 }
 assert.equal(events.filter(e=>e.type==='warp').length,4)
})
test('Walk, run, diagonal, sprint and camera-relative movement',()=>{
 const speeds=[]
 for(const cmd of [{},{z:1,walk:true},{z:1},{x:1,z:1},{z:1,sprint:true}]){
   const {r}=spawn(home);runFor(r,.441,cmd);speeds.push(r.speed)
 }
 assert.equal(speeds[0],0);assert.ok(speeds[1]<speeds[2]&&speeds[4]>speeds[3])
 eps(speeds[2],speeds[3])
 const {r}=spawn(home);r.yaw=Math.PI/2;runFor(r,.41,{z:1})
 assert.ok(r.pos.x>1.22);eps(r.pos.z,home.z)
 const lines=[]
 for(let hz of [30,60,120]){
    const {r}=spawn()
    runFor(r,1.2,{z:1},hz);lines.push(r.pos)
 }
 for(const p of lines){eps(p.z,lines[0].z,.003);eps(p.y,base)}
})
test('Jump arcs differ with the ceiling height. Buffering and coyote time are retained',()=>{
 const {r,events}=spawn()
 r.jump();runFor(r,.375);assert.ok(r.pos.y>kitchen.y+.92)
 runFor(r,.258);r.jump();runFor(r,.158)
 assert.equal(events.filter(e=>e.type==='jump').length,2)
 assert.ok(r.vel.y>3)
 runFor(r,1.5);assert.equal(r.ground,true)
 r.reset(home);r.jump();runFor(r,.364);assert.ok(r.pos.y>home.y+1.372)
 // Step off the open edge east of the covered passage.
 r.reset({...home,x:5.763,z:72.073});runFor(r,.115,{z:1})
 assert.ok(!r.ground);r.jump();runFor(r,.025,{z:1});assert.ok(r.vel.y>7)
})
test('Idle and smell transition to four feet, including while holding sniff',()=>{
 const {r}=spawn()
 runFor(r,.46,{sniff:true})
 assert.ok(r.sniff>.971&&r.stand>.98)
 runFor(r,.341,{sniff:true,z:1})
 assert.ok(r.sniff<.01&&r.stand<.01)
 runFor(r,1.89);assert.ok(r.stand>.996)
})
test('The path between the ranges reaches the open swing doors and the dining aisle',()=>{
 const {r}=spawn()
 runFor(r,1.7,{z:1});eps(r.pos.y,base)
 assert.ok(r.pos.z>.718&&r.pos.z<1)
 runFor(r,5.7,{x:-1});assert.equal(r.room,'dining')
 runFor(r,1.47,{x:1});assert.equal(r.room,'kitchen')
 r.reset(dining);runFor(r,9.3,{z:1})
 eps(r.pos.y,base);eps(r.pos.z,0);assert.ok(r.pos.x< -24.63)
})
test('Low tunnel, high counters and solid props share the modeled sizes',()=>{
 const {r}=spawn({x:0,y:base,z:4.666,yaw:0,pitch:0})
 runFor(r,2.4,{z:1})
 assert.equal(r.surface,'tile');assert.ok(r.pos.z<1.15)
 r.reset(kitchen)
 const hits=new Set()
 runFor(r,1.722,o=>{if(o.ground)hits.add(o.surface);return {x:1}})
 for(const k of ['fruit','prep','utensil','plate'])assert.ok(hits.has(k),k)
 for(const kind of ['copper','bottle','glass','vase','board','mill','chair','tap'])assert.ok(map.colliders.some(b=>b.kind===kind))
})
test('Both the southern awning and the northern casement can be reached on foot',()=>{
 const {r}=spawn()
 runFor(r,2.92,{z:-1});assert.equal(r.surface,'canvas');assert.ok(!r.room)
 runFor(r,1.79,{z:1});assert.equal(r.room,'kitchen')
 r.reset({x:4.62,y:base,z:-5.32,yaw:0,pitch:0})
 runFor(r,1.96,{z:1});assert.ok(!r.room&&r.pos.z< -7.75)
})
test('The two lift doors interlock and the floor carries its passenger both ways',()=>{
 for(const hz of [30,60,100]){
   const {r,events}=spawn(dining)
   let low=false,street=false,up=false,room=false
   runFor(r,18.91,(o,t)=>{
     const state=liftState(o)
     if(o.ride){
        eps(state.y,o.pos.y,.00001)
        assert.ok(!(state.upper&&state.lower))
        if(Math.abs(state.speed)>.01)assert.ok(state.lower+state.upper===0)
        if(o.ride.up)up=true
        else low=true
     }
     if(!o.room&&o.pos.z>9)street=true
     if(up&&o.room==='dining')room=true
     return room?{}:{x:street?1:-1}
   },hz)
   assert.ok(low&&street&&up&&room)
   assert.deepEqual(events.filter(e=>e.type==='bell').map(e=>e.data),[false,true])
   eps(r.pos.y,lift.high)
 }
})
test('Walls allow climbing, kicking away and cresting a roof',()=>{
 const start={x:0,y:0,z:88.918,yaw:0,pitch:0}
 const {r}=spawn(start)
 runFor(r,.713,{z:1})
 assert.ok(r.walling&&r.pos.y>2.2)
 assert.ok(!inside(r.pos.x,r.pos.z,map.block(0,4)))
 r.jump();r.step(1/60,{z:1})
 assert.ok(!r.walling&&r.vel.y>7.7&&r.vel.z>3.7)
 r.reset(start)
 runFor(r,3.31,{z:1,sprint:true})
 assert.ok(r.pos.y>=23&&r.ground)
})
test('A swing reels in, steers and preserves forward momentum on release',()=>{
 const {r,events}=spawn(home)
 runFor(r,.111,{z:1,swing:true})
 assert.ok(r.rope&&map.anchors.includes(r.rope.a))
 const id=r.rope.a.id,initial=r.rope.start
 runFor(r,.406,{x:.31,z:1,swing:true})
 assert.equal(r.rope.a.id,id);assert.ok(r.rope.length<initial)
 assert.ok(r.speed>10&&r.pos.x>.18)
 r.step(.01,{z:1});assert.ok(!r.rope&&r.vel.y>0&&r.vel.z< -8)
 assert.ok(events.some(e=>e.type==='release'))
})
test('Diving cancels the rope and accelerates down from the observation deck',()=>{
 const {r}=spawn(summit)
 r.jump();runFor(r,.79,{z:1})
 runFor(r,.565,{z:1,dive:true})
 assert.ok(!r.rope&&r.diving&&r.vel.y< -30&&r.pos.y<summit.y-5)
 // The third floor is now 276 m above street level.
 assert.ok(r.pos.y>240)
 runFor(r,7.59);assert.ok(r.ground&&!r.diving&&r.pos.y<1)
})
test('A safe return from the river or the city boundary uses the last solid surface',()=>{
 for(const [x,z,kind] of [[10,river,'water'],[edge+14,51,'limit']]){
   const {r,events}=spawn(home)
   runFor(r,.75,{z:1});const safe={...r.safe}
   Object.assign(r.pos,{x,y:0,z});r.vel.y=-4;r.step(.204)
   assert.ok(events.some(e=>e.type===kind))
   eps(r.pos.x,safe.x);eps(r.pos.z,safe.z);eps(r.pos.y,safe.y)
 }
})
test('Sloping roofs and curved gutters have matching contact heights',()=>{
 const cap=map.blocks.find(b=>b.cap)
 eps(roofY(cap,cap.x,cap.z),cap.top+cap.cap.rise)
 eps(roofY(cap,cap.r,cap.z),cap.top)
 for(const o of rails){
   for(let j=0;j<=50;j++){
     const z=o.z1+(o.z0-o.z1)*j/50
     const {x,y,width,radius,broad}=trackAt(o,z)
     eps(sheetAt(o,x,z),o.kind==='canvas'?clothHeight(o,x,z)+snowDepth('awning',x,z):y,.00001)
     if(o.kind==='chute'&&!broad)assert.ok(sheetAt(o,x+.82*width,z)>y+.313*radius)
     if(broad===1){
       assert.ok(sheetAt(o,x-.87*width,z)>y+.019*width)
       assert.ok(sheetAt(o,x+.71*width,z)<y+.047*width)
     }
     assert.equal(sheetAt(o,x+width+.11,z),null)
   }
 }
})
test('Two rooftop jumps can flow into the drainpipe, swing, awning and kitchen',()=>{
 for(const hz of [30,60,90,120]){
   const {r,events}=spawn(home)
   let loop=[]
   runFor(r,7.82,o=>{
     const z=o.pos.z
     if((z<73.81&&z>73.216||z<59.61&&z>59.136)&&o.ground)o.jump()
     const item=o.rope?.across?'crossing':o.ground?o.surface:''
     if(item&&item!==loop.at(-1))loop.push(item)
     return {z:1,sprint:true,swing:z<37&&z>21.6}
   },hz)
   const result=loop.filter(k=>['chute','crossing','canvas','tile'].includes(k))
   assert.deepEqual([...new Set(result)],['chute','crossing','canvas','tile'])
   assert.equal(events.filter(e=>e.type==='jump').length,2)
   assert.equal(events.filter(e=>e.type==='catch').length,1)
   assert.ok(r.room==='kitchen'&&r.pos.z<5.66)
 }
})
test('The lift lens stays finite and the actor is in frame at every height',()=>{
 const cam={position:new Vector3()},target=new Vector3(),arm=followArm(map)
 for(const [pos,cmd] of [[dining,{x:-1}],[{x:lift.x,z:9.426,y:0,yaw:0,pitch:.03},{z:1}]]){
    const {r}=spawn(pos)
    let frames=0
    for(let i=0;i<467;i++){
       r.step(1/60,cmd)
       if(!r.ride)continue
       const p=r.pos
       target.set(p.x,p.y+.109+.044*r.stand,p.z)
       const d=arm(cam,target,r,r.pitch,.619,Infinity,1/60,false)
       assert.ok(Number.isFinite(d)&&d>.177,'arm = '+d)
       assert.ok(cam.position.y>p.y+.03)
       assert.ok(Math.abs(cam.position.x-lift.x)<.731)
       assert.ok(Math.abs(cam.position.z-lift.z)<.817)
       frames++
    }
    assert.ok(frames>183)
 }
})

test('The nose leads into the dish, recovers and releases smoothly on input',()=>{
 const {r}=spawn()
 runFor(r,.23,{sniff:true})
 assert.ok(r.bend>0&&r.taste<.01&&r.savour<.01)
 runFor(r,.52,{sniff:true})
 assert.ok(r.bend>.974&&r.taste<.01&&r.savour<.01)
 runFor(r,1.149,{sniff:true})
 assert.ok(r.bend<.024&&r.taste>.985&&r.savour<.01)
 runFor(r,.31,{sniff:true,x:1})
 assert.ok(r.taste<.01&&r.bend<.01&&r.sniff<.01&&r.savour<.01)
 r.reset({...kitchen,facing:.03})
 runFor(r,.78,{sniff:true})
 assert.ok(r.savour>.94&&r.bend<.01)
 runFor(r,2.3,{sniff:true});assert.ok(r.savour<.02)
 r.reset(home);runFor(r,.72,{sniff:true});assert.ok(r.savour>.94&&r.bend<.01)
})

test('The window tray can be inspected and the full counter remains traversable',()=>{
 for(const hz of [24,60,120]){
    const {r}=spawn(windowSide)
    runFor(r,.72,{sniff:true},hz)
    assert.ok(r.bend>.974&&r.atWindow>.964)
    eps(r.pos.x,windowSide.x)
    eps(r.pos.z,windowSide.z)
    runFor(r,.99,{sniff:true},hz)
    assert.ok(r.taste>.97&&r.atWindow>.99)
    runFor(r,.61,{z:1},hz)
    assert.ok(!r.atWindow&&r.taste<.01)
    runFor(r,6.79,{z:1},hz)
    assert.ok(r.pos.x>5.5&&r.ground&&!r.walling,'position is '+JSON.stringify(r.pos))
    eps(r.pos.z,windowSide.z)
    r.reset(windowSide)
    r.manual=3
    runFor(r,.8,{sniff:true},hz)
    assert.equal(r.atWindow,0)
    assert.ok(r.bend>.95)
 }
})

test('A climbing paw transfers to projecting sills and crosses the curved cap',()=>{
 const roof=map.block(0,4),{r}=spawn(home)
 for(const rate of [30,48,60,90,120,144,240])for(const f of [-1,1])for(let j=-20;j<=20;j++){
    // At the north elevation the gallery occupies the middle bay.
    const centre=f<0?roof.w*.307:0
    r.reset({x:centre+j/19,y:0,z:roof.z+f*(roof.d*.5+.918),yaw:f===1?0:Math.PI,pitch:0})
    let landed=false
    for(let i=0;i<6*rate;i++){
       r.step(1/rate,{z:1,sprint:true})
       if(r.pos.y>=22.98&&r.ground){landed=true;break}
    }
    assert.ok(landed,'Approach '+j+' on elevation '+f+' at '+rate+' Hz')
 }
})
test('A landing alone stays on the steel and manual orbit keeps the sniff in place',()=>{
 for(const hz of [24,60,144]){
   const {r}=spawn()
   r.warp('serviceCart')
   runFor(r,.111,{},hz)
   r.jump()
   runFor(r,.34,{z:1,vault:true},hz)
   runFor(r,1.06,{},hz)
   const {x,z}=r.pos
   assert.equal(r.surface,'counter')
   r.manual=2.76
   runFor(r,1.86,{sniff:true},hz)
   assert.equal(r.surface,'counter')
   eps(x,r.pos.x);eps(z,r.pos.z)
   assert.ok(r.taste>.97&&r.atWindow===0)
 }
})
test('Smelling the plate has a short blink followed by an open-eyed reaction',()=>{
 for(const hz of [24,60,144]){
   const {r}=spawn(windowSide)
   runFor(r,1.29,{sniff:true},hz)
   assert.ok(r.inhale<.015&&r.surprise===0)
   runFor(r,.397,{sniff:true},hz)
   assert.ok(r.inhale>.908&&r.surprise<.024)
   runFor(r,.512,{sniff:true},hz)
   assert.ok(r.surprise>.971&&r.inhale<.013)
   runFor(r,.371,{z:1},hz)
   assert.ok(r.surprise<.001&&r.inhale<.001)
 }
})
test('The short service hop lands on the counter, then a sniff brings the rat onto the rim',()=>{
 for(const hz of [24,30,45,48,60,72,90,120,144]){
   for(const duration of [.285,.32,.344,.366667,.4]){
      const {r}=spawn()
      r.warp('serviceCart')
      runFor(r,.18,{},hz)
      assert.equal(r.surface,'plate')
      const start=r.pos.y
      r.jump()
      let peak=start,landed=null
      for(let i=0;i<hz*2.5;i++){
         const hold=i<Math.round(hz*duration)
         r.step(1/hz,{z:hold?1:0,vault:hold,sniff:i/hz>=.51})
         peak=Math.max(peak,r.pos.y)
         if(!landed&&r.ground){
            landed=(i+1)/hz
            assert.equal(r.surface,'counter')
         }
      }
      assert.ok(landed>.368&&landed<=.414+1/hz)
      assert.ok(peak-start>.269&&peak-start<.304)
      assert.ok(r.ground&&!r.fromCart&&r.atWindow===1&&r.taste>.98)
      assert.equal(r.surface,'plate')
      assert.ok(r.supportBlock.narrowRim)
      eps(Math.hypot(r.pos.x-byGlass.x,r.pos.z-byGlass.z),.17,.00039)
      assert.ok(Math.abs(r.pos.z-windowSide.z)<.062)
   }
 }
})
test('Sprinting, side jumps and backing away from the trolley keep the long arc',()=>{
 for(const cmd of [{z:1,sprint:true},{z:-1},{x:1},{x:-1},{}]){
    const {r}=spawn()
    r.warp('serviceCart')
    runFor(r,.12)
    const y=r.pos.y
    r.jump();runFor(r,.22,cmd)
    assert.ok(r.pos.y-y>.757&&!r.fromCart&&!r.ground)
 }
})
