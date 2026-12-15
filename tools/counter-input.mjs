import assert from 'node:assert/strict'
import fs from 'node:fs'
import {play} from './kitchen-live.mjs'
import {pointerPath} from './pointer-path.mjs'
import {base} from '../src/paris/house/layout.js'
import {fan} from '../src/paris/house/plating.js'
import {portions} from '../src/paris/cuisine/interaction.js'
import {burners,flavours} from '../src/paris/cuisine/stations.js'
const [id='onion',...args]=process.argv.slice(2)
const touch=args.includes('touch'),web=args.includes('webkit'),portrait=args.includes('portrait')
const hud=!args.includes('clean'),live=args.includes('live')
const [width,height]=touch?portrait?[390,844]:[844,390]:portrait?[632,1038]:[1320,825]
const table=portions.map(p=>{
 const f=fan()[p.index],y=p.dish.h+.0004+f.y(f.X,f.Z)*p.dish.s
 return {x:p.x,y,z:p.z,key:p.key,food:p.type}
})
await play(id,async(p,shoot,dir)=>{
 const {tap,down,move,up}=await pointerPath(p,touch,web)
 const history=[]
 async function frame(n=1,name){
    const f=await p.evaluate(({n,live})=>{
       const {run:r,engine:e}=paris,h=r.interaction
       for(let i=0;i<n;i++){
          paris.sample(1/60)
          if(live)paris.still(1/60)
       }
       if(!live||!n)paris.still(1/60,!live)
       const a=h.current
       return {key:a?.key,type:a?.type,c:a?.collect,bite:a?.title?.name,food:a?.food,carried:h.provision?.source,
          source:a?.sourceKey,view:r.yaw,inside:r.broth.inside?.i,
          label:document.querySelector('#orders').textContent,tag:h.prompt?.key,prompt:h.prompt?.label,
          pour:h.dynamics.puddles.length,active:h.dynamics.active,hit:r.ground,pos:{...r.pos},
          cam:e.subject().cam.position.toArray()}
    },{n,live})
    history.push({...f,name});fs.writeFileSync(dir+'/events.json',JSON.stringify(history))
    if(name)await shoot(name,hud)
    return f
 }
 const look=async(x,y,z,pitch=.68,yaw=0)=>{await p.evaluate(({x,y,z,pitch,yaw,base})=>{
    const r=paris.run
    r.warp('kitchen')
    if(x!==undefined)r.reset({x,y:base+y,z,pitch,yaw,facing:yaw},true)
    r.clock=0;r.manual=3
 },{x,y,z,pitch,yaw,base})}
 const at=async(...points)=>p.evaluate(({points,base})=>{
    const {engine:e}=paris
    return points.map(({x,y,z})=>{
       const pt=e.screen({x,y:y+base,z}),u=pt.x*innerWidth,v=pt.y*innerHeight
       return [u,v,document.elementFromPoint(u,v)?.id]
    })
 },{points,base})
 const aim=async(x,y,z)=>{
    const [v]=await at({x,y,z})
    assert.equal(v[2],'scene','off target '+JSON.stringify(v))
    return v.slice(0,2)
 }
 const press=async(v,seconds,shot)=>{
    await down(v)
    if(seconds>0)await frame(Math.round(60*seconds),shot)
    await up()
    return frame(2)
 }
 const place=async()=>{
    await look(.105,.936,3.557,.884,.017)
    await frame(22)
 }
 await p.keyboard.press('k')
 const start=await frame(12,'start')
 const main=table.slice(0,28)
 const natural=await at(...main)
 const v=natural[14].slice(0,2)
 if(natural[14][2]==='scene'){
    await down(v);await frame(4);await move([v[0]+94,v[1]-21]);await up()
    const after=await frame(1)
    assert.equal(after.type,undefined)
    assert.ok(Math.abs(after.view-start.view)>.06)
 }
 await place()
 const screen=await at(...main)
 fs.writeFileSync(dir+'/taps.json',JSON.stringify(screen))
 const atSlice=async(key,hold=false)=>{
    const j=Number(key.split('-')[1])
    const src=key.startsWith('main')?main[j]:table[28+j]
    const v=await aim(src.x,src.y,src.z)
    if(!touch){
       await move(v)
       const hover=await frame(1,'point'+j)
       if(hud)assert.ok(hover.label.toLowerCase().includes('clicktaste '+flavours[src.food].name.toLowerCase()),JSON.stringify(hover))
    }
    const b=hold?await press(v,.433,'lifting'):(await tap(v),await frame(3))
    assert.equal(b.key,key,JSON.stringify({v,key,b}))
    assert.equal(!!b.c,hold)
    return b
 }
 for(const j of [19,27,24]){
    await place()
    await atSlice('main-'+j)
    const b=await frame(52,'bite'+j)
    assert.equal(b.food,main[j].food)
 }
 await place()
 await atSlice('main-25',true)
 const carried=await frame(73,'carried')
 assert.equal(carried.carried,'main-25')
 await look(-1.266,.91,3.488,.413,.092)
 const pair=await frame(26,'pair')
 const neck=await aim(-1.326,1.146,3.259)
 const tip=await press(neck,.068,'choose')
 assert.equal(tip.type,'nudge',JSON.stringify(tip))
 assert.notEqual(tip.key,pair.tag)
 assert.equal(tip.key,'cruet:-13260,9100,32590')
 await frame(28,'push')
 const spill=await frame(58,'pour')
 assert.ok(spill.pour||spill.active)
 await look(-.175,.91,3.591,.746,-.811)
 await frame(18,'fruit')
 const nibble=await press(await aim(-.29,.9415,3.482),.497,'take')
 assert.equal(nibble.bite,'Lemon',JSON.stringify(nibble))
 assert.ok(nibble.source?.includes('lemon'))
 await frame(42,'lemon')
 const b=burners[0]
 await look(b.x,.918,b.z+.382,.61)
 await frame(17,'pot')
 await tap(await aim(b.x,b.y,b.z))
 const hop=await frame(9,'hop')
 assert.equal(hop.type,'pot',JSON.stringify(hop))
 const centre=await frame(54,'inside')
 assert.equal(centre.inside,b.i)
 const sip=await press(await aim(b.x-.113,b.y,b.z-.044),.49)
 assert.equal(sip.type,'taste',JSON.stringify(sip))
 assert.equal(sip.bite,'Carrot velouté')
 await frame(51,'sip')
 await frame(72)
 await tap(await aim(b.x-.113,b.y,b.z-.044))
 const splash=await frame(9,'splash')
 assert.equal(splash.type,'paddle',JSON.stringify(splash))
 console.log(width,height,'3 slices, carried',carried.carried,'tipped',tip.key,'tasted',nibble.bite,sip.bite)
},{width,height,safari:web,query:hud?'?test':'?test&clean',options:touch?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{}})
