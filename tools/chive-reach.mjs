// Exercise the same wrist and chive frames used by the live tug.
import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {base} from '../src/paris/house/layout.js'
const [id='chive-hands',...opts]=process.argv.slice(2)
await play(id,async(p,shoot,dir)=>{
 const results=await p.evaluate(({base})=>{
    const {run:r,engine:e}=paris
    const {root}=e.subject()
    let scene=root
    while(scene.parent)scene=scene.parent
    const chef=scene.getObjectByName('Skinner')
    const finger=scene.getObjectByName('Commis').getObjectByName('repos')
    const point=root.position.clone()
    const records=[]
    const controls=[{}, {x:1},{x:-1},{z:-1},{z:1},{x:1,z:1},{x:-1,z:1},{x:-1,z:-1},{x:1,z:-1}]
    for(const [n,input] of controls.entries()){
       r.clock=n*3.713
       const tick=(k,input)=>{for(let j=0;j<k;j++)r.step(1/60,input)}
       const act=(extra=false)=>r.interaction.use(r,extra)
       r.warp('windowSide');tick(69,{z:1});tick(23)
       if(!act()||r.interaction.balance?.kind!=='chives')throw Error('No chives at '+r.interaction.prompt?.label)
       for(let frame=0;frame<348;frame++){
          if(n===7&&frame===189)act(true)
          if(n===8&&frame===126)r.jump()
          tick(1,{...input,z:frame<139?0:input.z,use:frame>=109})
          const ride=r.interaction.balance
          if(!ride)break
          const list=e.staffPose(r.clock,undefined,r.pos,r.chef,r.cooking,r.broth,r.interaction.fixtures,[],ride,r.interaction.reprimand)
          const margins=[6,7].map(j=>list[j].margin*1000),errors=[6,7].map(j=>list[j].error*1000)
          const occupied=!ride.release&&ride.age>.805
          const {hand}=ride.motion
          // The sculpt's grip line is 2.46mm forward and 7.18mm out
          // from the shared anchor. Undo the individual GLB transform.
          const palm=finger.parent.localToWorld(point.set(0,.058+.00246/1.119,.033+.00718/1.119))
          const gap=palm.distanceTo(hand)*1000
          const headPoint=(x,y,z)=>chef.localToWorld(root.position.clone().set(x,y,z)).toArray()
          records.push({n,frame,margins,errors,occupied,gap,x:hand.x,y:hand.y-base,z:hand.z,
             player:[r.pos.x,r.pos.y+.142,r.pos.z],temple:headPoint(-79,107,48),eyes:headPoint(0,104,107),chin:headPoint(0,5,97),ear:headPoint(-104,86,6),nose:headPoint(0,78,133),opposite:headPoint(90,106,51),age:ride.age,w:ride.won,k:ride.across})
       }
    }
    return records
 },{base})
 fs.writeFileSync(dir+'/constraints.json',JSON.stringify(results))
 const checks=[0,1].map(j=>{
    const low=results.reduce((r,q)=>r.margins[j]<q.margins[j]?r:q)
    const high=results.reduce((r,q)=>r.errors[j]>q.errors[j]?r:q)
    return {j,margin:low.margins[j],error:high.errors[j],n:high.n,frame:high.frame}
 })
 const occupied=results.filter(q=>q.occupied)
 const worst=occupied.reduce((r,q)=>r.gap>q.gap?r:q)
 console.log(results.length,'poses',checks,'max gap',worst)
 assert.ok(results.length>2000)
 assert.ok(checks.every(j=>j.error<.01))
 assert.ok(worst.gap<.01)
},{query:'?test&clean',width:846,height:543,safari:opts.includes('webkit')})
