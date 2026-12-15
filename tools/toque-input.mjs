import assert from 'node:assert/strict'
import {play} from './kitchen-live.mjs'
import {pointerPath} from './pointer-path.mjs'
import fs from 'node:fs'
const [id='chapeau',...args]=process.argv.slice(2)
const touch=args.includes('touch'),portrait=args.includes('portrait'),web=args.includes('webkit'),hud=!args.includes('clean'),live=args.includes('live')
const [width,height]=touch?portrait?[390,844]:[844,390]:portrait?[639,1031]:[1320,825]
await play(id,async(p,shoot,dir)=>{
 const {tap,down,move,up}=await pointerPath(p,touch,web)
 const keys=p.keyboard,history=[]
 const log=async(n=1,name)=>{
    const row=await p.evaluate(({n,live})=>{
       const {run:r,engine:e}=paris,q=r.chef
       for(let i=0;i<n;i++){
          paris.sample(1/60)
          if(live)paris.still(1/60)
       }
       if(!live||!n)paris.still(1/60,!live)
       const point=v=>{
          const p=e.screen(v)
          return [p.x*innerWidth,p.y*innerHeight]
       }
       const h=e.crew.hands,cap=e.crew.linguini.face.hat.root
       const on=(x,y,z)=>point(cap.localToWorld(h.bonnet.clone().set(x,y,z)))
       return {hat:point(h.bonnet),band:on(0,239,1),left:on(-47,327,-2),right:on(47,312,0),
          high:on(1,404,0),face:point(h.pupils),mounted:q.mounted,mode:q.mode,tilt:q.cutaway,look:q.look,
          palm:q.visit?.hold,near:q.near(r),time:r.clock,yaw:r.yaw,
          note:document.querySelector('#orders').textContent,ui:document.querySelector('#scene').className}
    },{n,live})
    history.push({...row,name});fs.writeFileSync(dir+'/points.json',JSON.stringify(history))
    if(name)await shoot(name,hud)
    return row
 }
 const atHome=async name=>{
    await keys.press('k')
    const a=await log(19,name)
    assert.ok(a.near)
    return a
 }
 const inView=p=>p[0]>0&&p[0]<width&&p[1]>0&&p[1]<height
 const start=await atHome('home')
 assert.ok(inView(start.hat))
 await tap(start.face)
 assert.equal((await log(18)).mode,'rat')
 let now=await log(4)
 await down(now.hat);await log(4)
 await move([now.hat[0]+114,now.hat[1]+31]);await up()
 const orbit=await log(10,'orbit')
 assert.equal(orbit.mode,'rat')
 assert.ok(Math.abs(orbit.yaw-now.yaw)>.23,JSON.stringify(orbit))
 const top=await atHome('before')
 await tap(top.band)
 const rise=await log(46,'rise')
 assert.equal(rise.mode,'lift',JSON.stringify(rise))
 const out=await log(137,'out')
 assert.equal(out.mode,'cook')
 await tap(out.hat)
 const inside=await log(44,'inside')
 assert.equal(inside.tilt,1,JSON.stringify(inside))
 await tap(inside.high)
 const wide=await log(47,'again')
 assert.equal(wide.tilt,0,JSON.stringify(wide))
 await down(wide.hat)
 const hold=await log(69,'peek')
 assert.equal(hold.look,1,JSON.stringify(hold))
 await up()
 const resume=await log(62,'resume')
 assert.equal(resume.look,0)
 assert.equal(resume.tilt,0)
 await keys.press('Enter');await log(129,'back')
 let greet=await atHome()
 await down(greet.hat)
 const palm=await log(138,'palm')
 assert.ok(palm.palm,JSON.stringify(palm))
 await keys.down('w');await log(71,'touch');await keys.up('w')
 await up()
 await log(54,'leave')
 const second=await log(124,'again2')
 assert.equal(second.mode,'cook',JSON.stringify(second))
 await keys.press('e')
 const use=await log(54,'board')
 assert.equal(use.mode,'cook')
 assert.equal(await p.evaluate(()=>paris.run.cooking.state),'select')
 console.log(width,height,start.hat.map(Math.round),out.hat.map(Math.round),inside.high.map(Math.round),hold.look,palm.palm,second.mode)
},{width,height,safari:web,query:hud?'?test':'?test&clean',options:touch?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{}})
