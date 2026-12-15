import {play} from './kitchen-live.mjs'
import {controls,valve} from '../src/paris/cuisine/flames.js'
import {base} from '../src/paris/house/layout.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [id='hot',...flags]=process.argv.slice(2)
const has=k=>flags.includes(k),touch=has('touch'),safari=has('webkit'),tall=has('portrait')
const [width,height]=touch?tall?[390,844]:[844,390]:tall?[714,1253]:[1280,800]
await play(id,async(p,shoot,dir)=>{
 const data=[]
 const use=second=>touch?p.locator(second?'#sample':'#use').tap({timeout:3600}):p.keyboard.press(second?'q':'e')
 const tick=async(n,shot='')=>{
    const sample=await p.evaluate(({n,live,valve,base})=>{
       const r=paris.run,e=paris.engine
       for(let i=0;i<n;i++){
          paris.sample(1/60)
          if(live&&i<n-1)paris.still(1/60,false)
       }
       paris.still(1/60,!live)
       const c=r.interaction.current,s=window.hob
       const b=r.broth.heat.rings[s.i]
       const projection=(d,u,y)=>{
          const q=e.screen({x:s.x+s.v*u,y:base+valve.y+y,z:s.z+s.v*d})
          return [q.x*innerWidth,q.y*innerHeight]
       }
       const hands=[],marks=[]
       for(let i=0;i<4;i++){
          const a=(1.5-i)*.468
          marks.push(projection(.0733,-.0513*Math.sin(a),.0513*Math.cos(a)))
          hands.push(projection(valve.z,.032*Math.cos(a),.032*Math.sin(a)))
       }
       const center=projection(valve.z,0,0)
       const read=name=>document.getElementById(name)
       const hit=marks.map(([x,y])=>document.elementFromPoint(x,y)?.id)
       return {i:s.i,n:b.n,angle:b.angle,flame:b.power,warmth:b.warmth,flux:c?.flux,held:c?.holding,action:c?.type,marks,hands,center,hit,
          support:r.surface,heading:r.yaw,touch:!read('touch').hidden,use:read('use').innerText,alt:read('sample').innerText,guide:read('orders').textContent}
    },{base,valve,n,live:has('live')})
    data.push({...sample,shot})
    fs.writeFileSync(dir+'/heat.json',JSON.stringify(data))
    if(shot&&has('shots'))await shoot(sample.i+shot,true)
    return sample
 }
 const mark=async(a,k)=>touch?p.touchscreen.tap(...a.marks[k]):p.mouse.click(...a.marks[k])
 for(const s of controls.filter(s=>has('all')||[1,4,8,11].includes(s.i))){
    await p.evaluate(({s,base})=>{
       window.hob=s
       const yaw=s.v>0?0:Math.PI
       const r=paris.run
       r.reset({x:s.x,y:base,z:s.z+s.v*.35,facing:yaw,yaw,pitch:-.17})
       r.clock=0
    },{s,base})
    const intro=await tick(11,'oven')
    assert.equal(intro.touch,touch)
    await use(true)
    const a=await tick(56,'rail')
    assert.equal(a.action,'dial')
    assert.ok(a.hit.every(s=>s==='scene'))
    await mark(a,3)
    const b=await tick(24,'high')
    assert.equal(b.n,3,'tap the high setting at '+s.i)
    await tick(67,'on')
    const c=await tick(120)
    assert.ok(c.flux<.041)
    await mark(c,0)
    const d=await tick(24,'zero')
    assert.equal(d.n,0,'tap the zero setting at '+s.i)
    assert.ok(d.flame<.001&&d.warmth>.424)
    await tick(77,'off')
    const f=await tick(112)
    await p.mouse.move(...f.hands[0])
    await p.mouse.down()
    await p.mouse.move(...f.hands[2],{steps:8})
    const g=await tick(53,'drag')
    assert.ok(g.held,'lost grip at '+s.i)
    assert.ok(g.flux<.001)
    assert.equal(g.n,2,'turn the handle at '+s.i)
    await p.mouse.up()
    assert.equal(g.heading,a.heading)
    await use(false)
    const ledge=await tick(52,'ledge')
    assert.equal(ledge.support,'range')
    const extra=touch?ledge.alt==='Heat':ledge.guide.includes('QTurn')
    await use(extra)
    const rail=await tick(59,'back')
    assert.equal(rail.action,'dial')
    if(touch){
       const bounds=await p.locator('#stick').boundingBox()
       await p.mouse.move(bounds.x+bounds.width*.5,bounds.y+bounds.height*.5)
       await p.mouse.down()
       await p.mouse.move(bounds.x+bounds.width*.163,bounds.y+bounds.height*.5,{steps:5})
    }else await p.keyboard.down('a')
    const low=await tick(16,'low')
    if(touch)await p.mouse.up()
    else await p.keyboard.up('a')
    assert.equal(low.n,1)
    await use(true)
    const end=await tick(74,'down')
    assert.equal(end.action,undefined)
    assert.equal(end.support,'tile')
    assert.equal(end.n,1)
    console.log('ring',s.i,Math.round(g.warmth*100)+'%',end.support)
 }
},{width,height,safari,query:'?test',options:touch?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}})

