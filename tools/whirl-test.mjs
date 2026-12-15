// Cook three batches in one go from the spawn point. Measure the
// positions of the drawn slices against the simulation through two turns,
// a change in direction and a pause, without moving the camera by hand.
import assert from 'node:assert/strict'
import {play} from './kitchen-live.mjs'
import {burners,slices,topBatches} from '../src/paris/cuisine/stations.js'
const [id='whirl',...args]=process.argv.slice(2)
const hud=args.includes('hud'),live=args.includes('live'),portrait=args.includes('portrait')
const stove=burners[args.includes('back')?2:1]
await play(id,async(p,shoot,dir)=>{
 const key=p.keyboard
 async function step(n,label=''){
    const report=await p.evaluate(({n,live,stove,label})=>{
       const {run:r,engine:e}=paris,c=r.cooking
       for(let j=0;j<n;j++){
          paris.sample(1/60)
          if(live)paris.still(1/60)
       }
       if(!n||!live)paris.still(1/60,!live)
       const q=r.broth.pans[stove.i]
       const report={state:c.state,types:c.carry?.types,site:c.active?.i,progress:c.progress,selection:c.selection,speed:q.speed,clock:r.clock,label}
       if(q.flow&&c.current?.types?.length===3){
          let scene=e.subject().root
          while(scene.parent)scene=scene.parent
          const bodies=[]
          scene.traverse(m=>{
             const u=m.parent?.position
             if(m.name==='Légume frais'&&u?.x===stove.x&&u?.z===stove.z&&m.visible)bodies.push(m)
          })
          const radii=[],distances=[],errors=[]
          bodies.forEach((m,i)=>{
             const {x,z}=m.position,b=q.flow.cuts[i]
             errors.push(Math.hypot(x-b.x,z-b.z))
             radii.push(Math.hypot(x,z)+.92*b.size)
             if(q.paddle?.weight===1)distances.push(Math.hypot(x-q.paddle.x,z-q.paddle.z)-b.size)
          })
          Object.assign(report,{count:bodies.length,radius:Math.max(...radii),drift:Math.max(...errors),gap:Math.min(...distances),tip:q.paddle&&[q.paddle.x,q.paddle.z],pts:bodies.map(b=>[b.position.x,b.position.z])})
       }
       return report
    },{n,live,stove,label})
    if(label)await shoot(label,hud)
    return report
 }
 await key.press('k');await step(7);await key.press('Enter');await step(182)
 const ingredients=[]
 for(let i=0;i<topBatches;i++){
    await key.press('e')
    const selection=await step(44)
    assert.equal(selection.state,'select')
    ingredients.push(selection.selection)
    await key.down('e')
    await step(214)
    await key.up('e')
    const next=await step(46,'cut'+i)
    assert.deepEqual(next.types,ingredients)
 }
 if(stove.i===1){
    await key.down('a');await key.down('w')
    await step(57);await key.up('a')
    await step(25);await key.up('w')
 }else await p.evaluate(s=>{
    const q=paris.run.chef
    Object.assign(q,s.stand);q.place(q)
 },stove)
 await step(20);await key.press('e')
 const pour=await step(78,'pour')
 assert.equal(pour.site,stove.i)
 const batches=await step(62,'warm')
 assert.equal(batches.state,'stir')
 const records=[batches]
 for(const [direction,name,frames] of [['w','turn',14],['s','back',21],['','slow',23]]){
    if(direction)await key.down(direction)
    for(let i=0;i<frames;i++)records.push(await step(6,i%4===0?name+i:''))
    if(direction)await key.up(direction)
 }
 assert.ok(records.some(m=>m.speed>3)&&records.some(m=>m.speed< -3))
 assert.ok(records.every(m=>m.count===topBatches*slices&&m.radius<stove.radius))
 assert.ok(records.every(m=>m.drift<1e-7))
 const between=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1])
 const still=records.slice(-5)
 const moved=still[0].pts.map((p,i)=>between(p,still.at(-1).pts[i]))
 assert.ok(Math.max(...moved)>.002)
 const end=records.at(-1)
 assert.ok(Math.abs(end.speed)<.13)
 assert.equal(end.progress,1)
 await key.press('e')
 const bowl=await step(239,'bowl')
 assert.deepEqual(bowl.types,ingredients)
 console.log(JSON.stringify({batches:ingredients,frames:records.length,stove:stove.i,visible:end.count,maxDrift:Math.max(...records.map(m=>m.drift)),nearest:Math.min(...records.map(m=>m.gap)),diameter:stove.radius*2,coast:Math.max(...moved)}))
},{...portrait?{width:414,height:844}:{width:1492,height:928},safari:args.includes('webkit'),query:hud?'?test':'?test&clean'})

