// Exercise the hand-over, lip contact and freedom to walk away from
// every place setting. Use the live cooking tests for the complete walk.
import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import {covers} from '../src/paris/cuisine/tableside.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [id='cover',...args]=process.argv.slice(2)
const tall=args.includes('portrait'),live=args.includes('live'),hud=args.includes('hud'),strict=args.includes('strict')
const names=args.find(s=>s.startsWith('only='))?.slice(5).split(',')
const courses=[
 {types:[1,0],spice:2,title:'Potage du jour'},
 {types:[],spice:0,title:'Crêpe Suzette',flavour:0,course:'crepe',catch:'clean'},
 {types:[2,3,1],spice:0,title:'Ratatouille',course:'confit',fan:Array.from({length:28},(_,i)=>[1,2,3][i%3])},
 {types:[6],spice:1,title:'Velouté de champignons'}
]
const marks=[0,10,21,31,43,57,70,83,91,98,102,108,116,129,143,163,196,225,252,276,302,336,352,382,395,420,452,483,508,532,559,593,627,648,667,677,686,696,706]
const stills=args.find(x=>x.startsWith('stills='))?.slice(7).split(',').map(Number)||marks
await play(id,async(page,shoot,dir)=>{
 const list=[]
 await page.evaluate(({base,live})=>{
    const {engine:e,run:r}=paris
    const c=r.cooking,q=r.chef
    const track=e.guestPose()
    let patron,lip,skin,V,M,frame
    window.seat=(site,order,inside)=>{
       r.warp('kitchen');r.clock=0;r.inspection=null
       q.board(r)
       for(let i=0;i<162;i++)r.step(1/60,{})
       Object.assign(q,site.stand)
       q.a-=.87
       q.place(q)
       r.pos.x=q.x;r.pos.z=q.z
       c.carry={...order,type:'meal'}
       if(inside)q.toggleInside(r)
       for(let i=0;i<46;i++)r.step(1/60,{})
       const {acting,rig}=patron=track.company.find(g=>g.id===site.guest)
       lip=acting.head.getObjectByName('Bouche');skin=acting.head.getObjectByName('Visage')
       V=rig.spoon.position.clone();M=rig.spoon.matrixWorld.clone()
       frame=0
       paris.still(1/60,true)
    }
    const gap=mesh=>{
       M.copy(patron.rig.spoon.matrixWorld).invert().multiply(mesh.matrixWorld)
       let d=1
       for(let j=0;j<mesh.geometry.attributes.position.count;j++){
          mesh.getVertexPosition(j,V).applyMatrix4(M)
          const {x,y,z}=V
          if(y>.024||y<-.04||Math.abs(z)>.054||Math.abs(x)>.049)continue
          const radius=Math.hypot(x/(.0176*(1+.046*z/.0277)),z/.0277)
          const h=Math.hypot(radius,Math.max(0,-y-.00053)/.01041)
          d=Math.min(d,y>0?Math.hypot(Math.max(0,radius-1)*.0176,y):h<1?(h-1)*.01041:(h-1)*.0176)
       }
       return d*1000
    }
    window.gaze=(n,init)=>{
       const rows=[]
       if(init)frame=-1
       while(frame<n){
          frame++
          if(frame)paris.sample(1/60)
          if(!live&&frame!==n)continue
          paris.still(1/60,!live)
          const {cam}=e.subject(),crew=e.crew,rig=patron.rig
          const a=patron.sample(r.clock)
          const eye=cam.position.toArray(),turn=cam.quaternion.toArray()
          const actor=crew.linguini
          const lips=lip.getWorldPosition(V).project(cam).toArray()
          const bowl=track.runner.china.get(patron.id)
          const dish=bowl?.bowl.visible?bowl:crew.tools.platter
          const focus=dish.bowl.getWorldPosition(V).project(cam).toArray()
          const front=actor.face.root.localToWorld(V.set(0,128,97)).project(cam).toArray()
          const sip=a.sip>.875
          rows.push({id:patron.id,i:frame,state:c.state,age:c.age,t:r.clock,arrival:c.orders.atSeat(patron.id)?.arrival,holding:!!c.carry,
             focus,eye,turn,guest:lips,chef:front,spoon:rig.spoon.getWorldPosition(V).project(cam).toArray(),
             title:document.getElementById('orders').textContent,wrists:[actor.left,actor.right].map(h=>h.state.error),
             grip:rig.arms.map(h=>rig.point(h.n+'Hand').distanceTo(h.sample.target)),lip:sip?gap(lip):null,jaw:sip?gap(skin):null,
             bite:a.sip,course:a.course?.title,count:c.count})
       }
       return rows
    }
 },{base,live})
 for(const [j,site] of covers.entries()){
    if(names&&!names.includes(site.guest))continue
    const k=args.find(s=>s.startsWith('course='))?.slice(7)
    await page.evaluate(({site,meal,inside})=>seat(site,meal,inside),{site,meal:courses[k??j],inside:args.includes('inside')})
    await page.keyboard.press('e')
    const rows=[]
    for(const n of marks){
       rows.push(...await page.evaluate(n=>gaze(n,n===0),n))
       if(stills.includes(n))await shoot(site.guest+n,hud)
    }
    const low=(k,t=0)=>Math.min(...rows.filter(f=>f[k]!=null&&f.bite>=t).map(f=>f[k]))
    const high=k=>Math.max(...rows.flatMap(f=>f[k]))
    const diff=rows.map(({eye},i)=>i?Math.hypot(...eye.map((v,j)=>v-rows[i-1].eye[j])):0)
    console.log(site.name,rows.at(-1).count,'served',rows.at(-1).course,'wrist',high('wrists'),'guest',high('grip'),'lips',low('lip',.99),'jaw',low('jaw',.99),'eye',Math.max(...diff),'f',rows[diff.indexOf(Math.max(...diff))].i)
    list.push(...rows)
    fs.writeFileSync(dir+'/frames.json',JSON.stringify(list))
    if(strict){
       assert.equal(rows.at(-1).count,1)
       assert.equal(rows.at(-1).state,'free')
       assert.ok(rows.every(f=>f.eye.every(Number.isFinite)&&f.turn.every(Number.isFinite)))
       if(live)assert.ok(Math.max(...diff)<.241,site.name+' camera jump '+Math.max(...diff))
       assert.ok(high('wrists')<.004)
       assert.ok(low('lip',.99)<1.9&&low('lip',.99)>-.094)
       assert.ok(low('jaw',.99)>-.07)
    }
 }
},{...(tall?{width:714,height:1253}:{}),safari:args.includes('webkit'),query:hud?'?test':'?test&clean'})
