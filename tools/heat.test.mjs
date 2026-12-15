import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {base} from '../src/paris/house/layout.js'
import {simmering} from '../src/paris/cuisine/stock.js'
import {controls,valve,ringAt} from '../src/paris/cuisine/flames.js'
import {ovens} from '../src/paris/cuisine/fixtures.js'
import {burners,griddles,casseroles,atStation} from '../src/paris/cuisine/stations.js'
import test from 'node:test'
import assert from 'node:assert/strict'

const events=[]
const map=createMap(),r=new Explorer(map,(type,data)=>events.push({type,data}))
const {interaction:h,cooking:c,chef:q,broth}=r
function tick(time,input={},hz=60){
 for(let j=0;j<Math.round(hz*time);j++)r.step(1/hz,input)
}
function stand(s,onTop=false){
 const yaw=s.v>0?0:Math.PI
 r.reset({x:s.x,y:base+(onTop?s.h:0),z:s.z+s.v*(onTop?-.114:.346),yaw,pitch:-.221,facing:yaw})
 tick(.19)
}
function checkPerch(b){
 assert.ok(Math.abs(r.pos.y-base-valve.top)<.00001)
 assert.ok(Math.abs(r.pos.z-b.z-valve.rail*b.v)<.00001)
 assert.equal(r.surface,'rail')
 assert.equal(r.ground,true)
 assert.equal(h.current.site,b)
 assert.equal(h.prompt.type,'heat')
 assert.equal(h.prompt.extra.button,'Down')
 assert.equal(q.near(r),false)
}
test('Twelve independent dials match the pot, griddle or braising pan above the door',()=>{
 assert.equal(controls.length,12)
 assert.equal(new Set(controls.map(b=>b.key)).size,12)
 assert.equal(new Set(controls.map(b=>b.oven)).size,12)
 const hot=[...burners,...griddles,...casseroles]
 for(const b of controls){
    assert.ok(ovens.some(o=>o.key===b.oven))
    const covered=simmering.filter(x=>x.cover)
    const item=[...hot,...covered].filter(s=>ringAt(s.x,s.z)===b)
    assert.equal(item.length,1)
    assert.equal(!!item[0].cover,b.cold)
    if(simmering.includes(item[0]))assert.equal(broth.pans[item[0].i].fire,broth.heat.rings[b.i])
 }
})
test('The same handle works from both sides. Changes affect only its own ring',()=>{
 for(const hz of [24,60,144])for(const s of controls){
    stand(s)
    const floor={...r.pos}
    assert.equal(h.prompt.type,'oven')
    assert.equal(h.prompt.extra.site,s)
    assert.ok(h.use(r,true))
    tick(.761,{},hz)
    checkPerch(s)
    const heat=broth.heat,b=heat.rings[s.i]
    tick(.133,{x:1},hz);tick(.431,{},hz)
    assert.equal(b.n,s.initial+1)
    assert.equal(b.angle,b.n)
    assert.ok(b.warmth>Number(!s.cold)&&b.warmth<b.power+.011)
    assert.ok(heat.rings.every(q=>q===b||!q.altered))
    assert.ok(h.use(r))
    tick(.83,{},hz)
    assert.equal(r.ground,true)
    assert.equal(r.surface,'range')
    assert.ok(Math.abs(r.pos.y-base-s.h)<.001)
    const other=h.prompt?.type==='dial'?h.prompt:h.prompt?.extra
    assert.equal(other?.site?.i,s.i)
    assert.ok(h.use(r,h.prompt.type!=='dial'))
    tick(.78,{},hz)
    checkPerch(s)
    tick(1.67,{x:-1},hz);tick(.261,{},hz)
    assert.equal(b.n,0)
    assert.equal(b.power,0)
    assert.ok(b.warmth>0)
    assert.ok(h.use(r,true))
    tick(.88,{},hz)
    assert.equal(h.current,null)
    assert.ok(Math.abs(floor.y-r.pos.y)<.003)
    assert.ok(r.ground)
    assert.equal(r.surface,'tile')
 }
})
test('A rolling door cannot be a perch. Jump and restaurant travel leave a usable controller',()=>{
 for(const s of controls){
    stand(s)
    assert.ok(h.use(r))
    tick(.79)
    assert.notEqual(h.prompt?.extra?.type,'dial')
    stand(s,true)
    const floor=h.prompt.type!=='dial'
    assert.ok(h.use(r,floor))
    tick(.86)
    r.jump();tick(.78)
    assert.equal(h.current,null)
    assert.equal(r.surface,'range')
    assert.ok(h.use(r,h.prompt.type!=='dial'))
    tick(.83)
    checkPerch(s)
    tick(.19,{x:1})
    r.warp('dining')
    tick(1)
    assert.equal(h.current,null)
    assert.equal(broth.heat.rings[s.i].n,s.initial+1)
    r.warp('kitchen')
    assert.equal(broth.heat.rings[s.i].n,s.initial)
    assert.equal(broth.heat.touched.size,0)
 }
})
test('The heat retained by each pan changes actual preparation times',()=>{
 for(const site of [burners[0],griddles[1],casseroles[0]]){
    const index=ringAt(site.x,site.z).i
    const time=[]
    for(const setting of [0,1,2,3]){
       r.warp('kitchen')
       assert.ok(q.board(r))
       broth.heat.turn(r,index,setting)
       tick(3.72)
       Object.assign(q,site.stand,{speed:0,spin:0,vx:0,vz:0})
       q.place(q);tick(.1)
       assert.equal(atStation(q),site)
       if(site.type==='braise')c.carry={type:'ingredients',types:[0,1,2]}
       assert.ok(c.open(r));tick(.56)
       let n=0
       while(n<17*60&&c.progress<1){
          tick(1/60,{use:true});n++
       }
       assert.equal(c.progress,1,site.type)
       if(site.type==='braise'&&c.state==='lay'){
          while(n<17*60&&(c.state==='lay'||c.progress<1)){tick(1/60,{use:true});n++}
       }
       assert.equal(c.fire.n,setting||2)
       time.push(n)
    }
    assert.ok(time[3]<time[2]&&time[2]<time[1],site.type+' '+time)
    assert.ok(time[0]<17*60)
 }
})

