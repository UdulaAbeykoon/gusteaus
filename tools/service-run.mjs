import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import {pace,placeSetting} from '../src/paris/cuisine/orders.js'
import {passBell} from '../src/paris/cuisine/stations.js'
import fs from 'node:fs'
const [id='delivery',poses='wide,handle,side,diner',beats='0,2,4,5,8,13,21,25,27,28,30,33,43,48,51',...args]=process.argv.slice(2)
await play(id,async(p,shoot,dir)=>{
 const data=await p.evaluate(({pace,passBell,placeSetting,base})=>{
    const {run:r,engine:e}=paris
    const people=e.guestPose(),runner=people.runner
    r.warp('kitchen')
    r.clock=2.5
    const q=r.chef
    q.x=passBell.stand.x;q.z=passBell.stand.z;q.a=passBell.stand.a;q.place(q)
    const meal=r.cooking.last={title:'Tomate',types:[1],spice:1,type:'meal',at:r.clock}
    const orders=r.cooking.orders
    function place(n){
       if(n===0||n<orders.q||!orders.trip){
          orders.reset();orders.send(meal)
       }
       r.clock=meal.at+pace*n
       orders.advance(r.clock)
       return runner.advance(r)
    }
    window.deliveryShot=(n,label)=>{
       r.pos.x=n>=9&&n<47?-11:-5.985;r.pos.z=0
       const a=place(n)
       const {x,z,cup,yaw}=a
       const local=(s,h,u)=>[x+s*Math.cos(yaw)+u*Math.sin(yaw),base+h,z-s*Math.sin(yaw)+u*Math.cos(yaw)]
       const cupAt=local(cup.x,cup.y,cup.z)
       const room=(x,y,z)=>[x,base+y,z]
       const head=runner.acting.head.getWorldPosition(runner.root.position.clone()).toArray()
       const N=cupAt.map((x,i)=>x+(i===1?.055:0))
       const [eye,at,field]=({
          wide:[local(1.291,1.664,1.626),local(0,1.133,.22),43],
          head:[local(.324,1.632,.962),head.map((x,i)=>x+(i===1?.134:0)),36],
          handle:[local(cup.x+.324,cup.y+.238,cup.z+.511),N,38],
          front:[local(cup.x-.131,cup.y+.031,cup.z+.556),N,32],
          pass:[room(-6.41,1.461,2.876),room(-7.611,1.234,1.69),46],
          handoff:[room(-7.393,1.502,2.844),room(-7.418,1.243,1.647),47],
          take:[room(-7.907,1.225,2.078),room(-7.427,.993,1.748),49],
          left:[local(.836,1.231,.172),local(0,1.137,.266),57],
          side:[local(-1.71,.829,.212),local(0,.934,.182),65],
          close:[local(-.821,1.12,.402),local(0,1.117,.392),64],
          lane:[room(-12.597,.713,.004),room(-8.437,1.37,.044),33],
          turn:[room(-16.177,1.421,-.127),room(-14.126,1.162,.853),46],
          diner:[room(-15.391,1.649,.158),room(-13.96,1.126,1.453),44],
          watch:[room(-14.745,1.267,.957),room(-13.885,1.114,1.377),47],
          sip:[room(-14.614,1.36,1.761),room(-13.917,1.157,1.434),44],
          plate:[room(-14.426,1.179,1.371),room(-14.02,.871,1.62),39]
       })[label]
       r.inspection={eye,at,field,hide:true}
       paris.still(1/60,true)
       return {n,q:a.q,label,head,cupAt,eye,at,held:a.held,served:!!orders.served}
    }
    const results={}
    const extreme=(key,x,n,take=true)=>{
       if(!results[key]||(take?results[key].x<x:results[key].x>x))results[key]={x:+x.toFixed(6),n}
    }
    const {rig}=runner
    const arms=rig.arms
    let prev
    const feet=[]
    for(let i=0;i<=2080;i++){
       const n=i/40,frame=place(n)
       for(const limb of [...arms,...rig.legs]){
          const label=limb.n+(arms.includes(limb)?'Hand':'Foot')
          const dist=rig.point(label).distanceTo(limb.sample.target)
          extreme(label+'Error',dist,n)
          extreme(label+'Slack',limb.sample.margin,n,false)
       }
       const cup=frame.cup.clone().applyAxisAngle(runner.root.position.clone().set(0,1,0),frame.yaw).add(runner.root.position)
       if(prev&&frame.held)extreme('speed',prev.distanceTo(cup)*40/pace,n)
       if(Math.abs(n-4)<.013)extreme('pickup',cup.distanceTo(cup.clone().set(passBell.x,passBell.y,passBell.z)),n)
       if(Math.abs(n-28)<.013)extreme('drop',cup.distanceTo(cup.clone().set(placeSetting.x,placeSetting.y,placeSetting.z)),n)
       prev=frame.held?cup:null
       for(let j=0;j<2;j++){
          const f=frame.feet[j]
          if(feet[j]&&!f.air&&!feet[j].air&&Math.abs(f.pitch)<.002&&Math.abs(feet[j].pitch)<.002)
             extreme('planted',Math.hypot(f.x-feet[j].x,f.z-feet[j].z),n)
          feet[j]=f
       }
    }
    return results
 },{pace,passBell,placeSetting,base})
 console.log(data)
 const records=[]
 if(poses!=='none')for(const label of poses.split(',')){
    const qs=(label.split('=')[1]||beats).split(/[+:,]/)
    for(const s of qs){
       const mode=label.split('=')[0]
       const row=await p.evaluate(([q,m])=>deliveryShot(+q,m),[s,mode])
       records.push(row);await shoot(mode+s)
    }
 }
 fs.writeFileSync(dir+'/run.json',JSON.stringify({data,records}))
},{width:1360,height:850,safari:args.includes('webkit')})
