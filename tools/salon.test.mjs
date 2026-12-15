import test from 'node:test'
import assert from 'node:assert/strict'
import {base,tables,seats,placeAt,columns,west,pass,depth} from '../src/paris/house/layout.js'
import {lift} from '../src/paris/house/lift.js'
import {tableside} from '../src/paris/house/reservations.js'
import {gesture} from '../src/paris/house/conversation.js'
import {createMap} from '../src/paris/map.js'
import {Explorer} from '../src/paris/movement.js'
import {headroom} from '../src/paris/camera.js'

const map=createMap(),chairs=tables.flatMap(seats),used=chairs.filter(c=>c.guest)
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
test('All 52 chairs clear the stonework, tables, other chairs and the lift',()=>{
 assert.equal(chairs.length,52)
 assert.equal(used.length,22)
 for(const [index,c] of chairs.entries()){
    assert.ok(c.x>west+.262&&c.x<pass-.262&&Math.abs(c.z)<depth-.262)
    for(const b of chairs.slice(index+1))assert.ok(d(b,c)>.524,'chair '+index)
    for(const k of columns)assert.ok(d(k,c)>.267+.262,'column '+index)
    for(const t of tables)assert.ok(d(t,c)>t.r+.262,'table '+index)
    const dx=Math.max(0,Math.abs(c.x-lift.x)-lift.hx),dz=Math.max(0,Math.abs(c.z-lift.z)-lift.hz)
    assert.ok(Math.hypot(dx,dz)>.262,'lift '+index)
 }
})
test('Meals and props match each reservation at the rotated chair',()=>{
 for(const c of used){
    const {id,table,meal,pair,model}=c.guest
    assert.equal(tableside[pair].table,table)
    assert.equal(tableside[tableside[pair].pair].id,id)
    const [x,z]=placeAt(c,c,0,-.576)
    const kinds=map.near(x,z).filter(b=>Math.hypot(x-b.x,z-b.z)<.001).map(b=>b.kind)
    assert.ok(kinds.includes('plate'))
    assert.ok(!kinds.includes('napkin'))
    const service=!!c.guest.order||meal==='menu'&&model==='man'
    assert.equal(kinds.includes('soup'),meal==='soup'||service)
    assert.equal(!!map.house.settings[id],service)
    if(service)assert.ok(map.house.settings[id].top<base+.776)
    assert.equal(kinds.includes('pastry'),meal==='dessert')
    const contact=map.house.guests[id]
    assert.equal(contact.c.j,c.j)
    assert.equal(contact.arms.length,2)
    assert.equal(!!contact.glass,meal==='dessert')
    assert.equal(!!contact.spoon,model==='teacher'||service)
    assert.equal(!!contact.menu,model==='business-woman')
 }
})
test('The floor under an occupied chair is open for the rat at each gait and frame rate',()=>{
 const r=new Explorer(map)
 for(const c of used)for(const hz of [24,30,60,90,120,144])for(const mode of ['walk','run','sprint']){
    const [x,z]=placeAt(c,c,0,.36)
    r.reset({x,z,y:base,yaw:-c.a,facing:-c.a,pitch:.03})
    const cmd={z:1,walk:mode==='walk',sprint:mode==='sprint'}
    const label=c.guest.id+' '+hz+' '+mode
    let into=0
    for(let j=0;j<3*hz&&into<.555;j++){
       r.step(1/hz,cmd)
       into=(c.x-r.pos.x)*c.dx+(c.z-r.pos.z)*c.dz
       assert.equal(r.pos.y,base,label)
       assert.equal(r.walling,false,label)
    }
    assert.ok(into>.548,label)
    const side=(c.x-r.pos.x)*c.dz-(c.z-r.pos.z)*c.dx
    assert.ok(Math.abs(side)<.003,label+' '+side)
    const under=headroom(map,r.pos,-c.dx,-c.dz)
    assert.ok(under>=.2&&under<.247,label)
 }
})
test('The toast, menu and spoon are separate actions and speech stops on contact',()=>{
 for(const g of tableside){
   let toast=0,sip=0,menu=0,blink=0
   for(let i=0;i<1152;i++){
      const a=gesture(i/60,g)
      toast=Math.max(toast,a.raise);sip=Math.max(sip,a.sip);menu=Math.max(menu,a.study);blink=Math.max(blink,a.blink)
      assert.ok(a.talk>=0&&a.talk<=1)
      if(a.sip===1)assert.ok(Math.abs(a.talk-.779*a.sipClose)<1e-6)
      assert.ok(Object.values(a).every(Number.isFinite))
   }
   assert.equal(toast,+(g.meal==='dessert'))
   assert.equal(sip,+(g.model==='teacher'))
   assert.equal(menu,+(g.meal==='menu'))
   assert.equal(blink,1)
 }
})
