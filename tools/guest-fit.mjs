import fs from 'node:fs'
import {play} from './kitchen-live.mjs'
import {base,dining} from '../src/paris/house/layout.js'
const [id='salon',people='0123456',angles='neck,face,side,back,wide',time='1.4',...args]=process.argv.slice(2)
const group=people.includes(',')?people.split(','):people.split('')
await play(id,async(p,shoot,dir)=>{
 const data={}
 for(const stamp of time.split(',')){
  await p.evaluate(({stamp,dining})=>{
     const {run:r,engine:e}=paris
     r.reset(dining);r.clock=+stamp
     for(const g of e.guestPose().company)g.sample(r.clock)
     paris.still(1/60,true)
  },{stamp,dining})
  for(const order of group){
    const index=+order
    for(const label of angles.split(',')){
       const name=label+order+(time.includes(',')?'-'+stamp:'')
       data[name]=await p.evaluate(({index,label,base,dining,stamp})=>{
          const {run:r,engine:e}=paris
          const d=e.guestPose(),g=index===6?d.waiter:d.company[index>=7?index-1:index]
          const group=g.acting?.head||g.rig.nodes.Head
          const pt=g.root.position.clone()
          group.getWorldPosition(pt)
          const a=g.root.rotation.y
          const eye=g.root.position.clone(),at=eye.clone()
          const [yaw,reach,offset,sight,field,move=0]=({
             face:[.029,.703,.106,.116,30],
             three:[.684,.696,.119,.116,30],
             blink:[-.541,.897,.126,.099,31],
             neck:[.25,.531,.042,-.019,26,.008],
             low:[.361,.732,-.297,-.019,32],
             side:[1.436,.642,.016,-.018,39],
             back:[-2.799,.584,.002,-.057,39],
             full:[.541,2.984,-.51,-.653,43],
             wide:[.443,.958,.017,-.116,43],
             left:[-1.269,1.171,-.094,-.186,42],
             shirt:[-.19,.812,-.231,-.234,43],
             tilt:[-.841,.761,.345,.062,34]
          })[label]
          const direction=a+yaw
          at.copy(pt);at.y+=sight;at.x+=move*Math.sin(a);at.z+=move*Math.cos(a)
          eye.set(pt.x+reach*Math.sin(direction),pt.y+offset,pt.z+reach*Math.cos(direction))
          r.inspection={eye:eye.toArray(),at:at.toArray(),field}
          paris.still(1/60,true)
          return {time:r.clock,name:g.id,angle:a,eye:eye.toArray(),pos:at.toArray(),frame:g.frame?.q}
       },{index,label,stamp,base,dining})
       await shoot(name)
    }
  }
 }
 fs.writeFileSync(dir+'/notes.json',JSON.stringify(data))
},{width:977,height:876,safari:args.includes('webkit')})

