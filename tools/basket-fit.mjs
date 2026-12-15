import fs from 'node:fs'
import assert from 'node:assert/strict'
import {play} from './kitchen-live.mjs'
const [id='willow',...args]=process.argv.slice(2)
const dense=args.includes('dense'),tall=args.includes('portrait')
await play(id,async(p,shoot,dir)=>{
 const rows=[]
 await p.evaluate(()=>{
   const {run:r,engine}=paris
   const {root,cam,basket}=engine.subject(),v=root.position.clone()
   const feet=['BackPawL','BackPawR'].map(k=>root.getObjectByName(k))
   let last=null
   window.footcheck=(action,frame,draw)=>{
      paris.sample(1/60)
      if(!draw)return
      paris.still(1/60,!last)
      const dist=last?last.distanceTo(cam.position):0
      last=cam.position.clone()
      if(!basket(r))return
      root.updateWorldMatrix(true,true)
      const {pad}=basket(r)
      const feetAt=feet.map(foot=>v.setFromMatrixPosition(foot.matrixWorld).toArray())
      const heel=feet.map(foot=>{
         let d=Infinity
         foot.traverse(o=>{
            if(!o.isMesh)return
            const pts=o.geometry.attributes.position
            for(let i=0;i<pts.count;i++){
               v.fromBufferAttribute(pts,i).applyMatrix4(o.matrixWorld)
               d=Math.min(d,v.y-pad(v.x,v.z))
            }
         })
         return d*1000
      })
      const count=[...r.interaction.dynamics.baskets.values()].flat().filter(o=>!o.stowed).length
      return {action,frame,count,heel,feetAt,dist,standing:r.stand,pos:[r.pos.x,r.pos.z],held:r.interaction.current?.type}
   }
   r.warp('kitchen');r.clock=0;paris.still(1/60,true)
 })
 const run=async(action,n,marks=[])=>{
    let last=0
    for(const end of [...marks.filter(i=>i<n),n]){
       const entries=await p.evaluate(({action,end,last,dense})=>{
          const out=[]
          for(let i=last+1;i<=end;i++){
             const q=window.footcheck(action,i,dense||i===end||i%4===0)
             if(q)out.push(q)
          }
          return out
       },{action,end,last,dense})
       rows.push(...entries)
       if(args.includes('shots')&&marks.includes(end))await shoot(action+end,true)
       last=end
    }
 }
 await p.keyboard.down('d');await run('go',64)
 await p.keyboard.up('d');await run('perch',55,[21,55])
 await p.keyboard.press('q');await run('taste',129,[42,76])
 for(let i=0;i<4;i++){
    await p.keyboard.press('e')
    await run('roll'+i,104,[13,27,43,97])
 }
 const watch=rows.filter(q=>q.action!=='go'&&q.action!=='perch'&&q.standing>.93)
 const val=watch.flatMap(q=>q.heel)
 const result={frames:rows.length,standing:watch.length,min:Math.min(...val),max:Math.max(...val),count:rows.at(-1).count,
    peak:Math.max(...watch.map(q=>q.dist)),worst:watch.sort((a,b)=>Math.max(...b.heel)-Math.max(...a.heel))[0]}
 fs.writeFileSync(dir+'/foot.json',JSON.stringify({result,rows}))
 console.log(JSON.stringify(result))
 if(args.includes('strict')){
    assert.ok(watch.length>44)
    assert.equal(result.count,4)
    assert.ok(result.min>=-.012&&result.max<.349)
    if(dense)assert.ok(result.peak<.161)
 }
},{query:'?test',safari:args.includes('webkit'),...tall?{width:605,height:1186}:{}})

