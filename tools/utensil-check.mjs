// Exercise the same kinematic rig that drives the player's utensil ride.
import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {base} from '../src/paris/house/layout.js'
const [id='spoon-reach',kind='ladle',...opts]=process.argv.slice(2)
await play(id,async(p,shoot,dir)=>{
 const results=await p.evaluate(({base,kind,jump})=>{
    const {run:r,engine:e}=paris
    const spoon=kind==='ladle'
    const {root}=e.subject()
    let scene=root
    while(scene.parent)scene=scene.parent
    const obj=name=>scene.getObjectByName(name)
    const cup=obj(spoon?'Consommé':'Rouleau')
    const V=()=>root.position.clone()
    const point=V(),probe=V()
    const records=[]
    const roles=spoon?[4,5]:[2,3]
    const short=[['x',1],['x',-1],['z',1],['z',-1]]
    const controls=[{},...short.map(([k,d])=>({[k]:d})),{x:1,z:1},{x:-1,z:1},{x:-1,z:-1},{x:1,z:-1}]
    for(const [n,input] of controls.entries()){
       r.clock=n*2.117
       const tick=(k,input)=>{for(let j=0;j<k;j++)r.step(1/60,input)}
       const act=(extra=false)=>r.interaction.use(r,extra)
       if(spoon){
          r.reset({x:-1.374,y:base+1.244,z:-6.323,yaw:1.569,pitch:.258,facing:2.76})
          tick(47);act();tick(47);act()
       }else{
          r.reset({x:1.292,y:base+.91,z:3.212,yaw:.171,pitch:.091,facing:0})
          tick(45);act(true)
       }
       if(!r.interaction.balance)throw Error('No ride at '+r.interaction.prompt?.label)
       for(let frame=0;frame<342;frame++){
          if(frame===(jump?250:212))jump?r.jump():act()
          tick(1,input)
          const ride=r.interaction.balance
          if(!ride)break
          const list=e.staffPose(r.clock,undefined,r.pos,r.chef,r.cooking,r.broth,r.interaction.fixtures,[],ride)
          const margins=roles.map(j=>list[j].margin*1000),errors=roles.map(j=>list[j].error*1000)
          const v=cup.getWorldPosition(point)
          const occupied=!ride.release&&ride.age>(spoon?.85:.64)
          const pos=probe.copy(r.pos)
          const row={n,frame,margins,errors,occupied,x:v.x,y:v.y-base,z:v.z,dx:(pos.x-v.x)*1000,dy:(pos.y-v.y)*1000,dz:(pos.z-v.z)*1000}
          records.push(row)
       }
    }
    return records
 },{base,kind,jump:opts.includes('jump')})
 fs.writeFileSync(dir+'/constraints.json',JSON.stringify(results))
 const stats=()=>({worst:{errors:0},min:{margins:1e3}})
 const checks=[stats(),stats()]
 for(const q of results)for(let j=0;j<2;j++){
    const errors=q.errors[j],margins=q.margins[j],{n,frame}=q
    if(errors>checks[j].worst.errors)checks[j].worst={n,frame,errors}
    if(margins<checks[j].min.margins)checks[j].min={n,frame,margins}
 }
 console.log(results.length,'poses',checks)
 const seats=results.filter(q=>q.occupied)
 for(const axis of ['dx','dy','dz']){
    const all=seats.map(q=>q[axis])
    console.log(axis,Math.min(...all),Math.max(...all))
 }
 assert.ok(results.length>2000)
 if(kind==='ladle')assert.ok(seats.every(q=>Math.hypot(q.dx,q.dz)<.2&&Math.abs(q.dy+6)<1))
 assert.ok(checks.every(j=>j.worst.errors<.01))
},{query:'?test&clean',width:873,height:548,safari:opts.includes('webkit')})
