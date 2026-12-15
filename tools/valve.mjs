// Probe moving skin against both ends of the turning porcelain handle.
import {play} from './kitchen-live.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {base} from '../src/paris/house/layout.js'
import {tapSweep,tapRest} from '../src/paris/cuisine/basin.js'
const [id='tap-close',...flags]=process.argv.slice(2)
const strict=flags.includes('strict'),shots=flags.includes('shots')
await play(id,async(p,shoot,dir)=>{
 const data=[]
 for(let i=0;i<4;i++){
    const pose=await p.evaluate(({i,base})=>{
       const {run:r}=paris
       const scale=i<2?1:.47
       const x=i<2?1.397:-2.658
       const s=i%2?1:-1
       r.reset({x:x+s*.144*scale,y:base+.939,z:i<2?-6.15:-6.194,facing:0,yaw:0,pitch:.18})
       r.clock=0
       for(let j=0;j<16;j++)paris.sample(1/60)
       paris.still(1/60,true)
       const site=r.interaction.prompt
       if(site?.type!=='tap'||+(site.hot)!==i%2)throw Error('Missing valve')
       return {scale,x:site.x,z:site.z,s}
    },{base,i})
    for(const turn of [0,1]){
       await p.keyboard.press('e')
       const rows=[]
       for(let k=0;k<54;k+=6){
          const sample=await p.evaluate(({i,k,pose,base,tapRest,tapSweep,turn,shots})=>{
             const {run:r,engine:e}=paris
             const {root}=e.subject()
             const {x,z,scale:g,s}=pose
             const out=[],v=root.position.clone()
             for(let j=1;j<=6;j++){
                const n=k+j
                const y=.9415+.129*g
                r.inspection=shots?{eye:[x+s*.252,base+y+.077,z+.203],at:[x,base+y+.031,z+.052],field:34,hide:false}:null
                paris.sample(1/60);paris.still(1/60,false)
                if(n>40||n<9)continue
                const c=r.interaction.current
                if(!c?.tap)throw Error('Lost tap contact on '+i+' at '+n)
                const angle=tapRest+tapSweep*c.tap.part.f
                const u=s*.057*g*Math.cos(angle),w=.057*g*Math.sin(angle)
                const X=x+u,Z=z+w,R=.009+.0062*g
                const reach=name=>{
                   let tip=1,post=1,far=1,arm=1,spout=1
                   root.getObjectByName(name).traverse(o=>{
                      if(!o.isMesh)return
                      const pos=o.geometry.attributes.position
                      for(let q=0;q<pos.count;q++){
                         v.fromBufferAttribute(pos,q).applyMatrix4(o.matrixWorld)
                         const dx=v.x-x,dy=v.y-base-y,dz=v.z-z
                         tip=Math.min(tip,Math.hypot(dx-u,dy,dz-w)-R)
                         post=Math.min(post,Math.max(Math.hypot(dx,dz)-.021*g,Math.abs(dy-.004*g)-.017*g))
                         far=Math.min(far,Math.hypot(dx+u,dy,dz+w)-R)
                         const h=Math.max(-1,Math.min(1,(dx*u+dz*w)/(u*u+w*w)))
                         arm=Math.min(arm,Math.hypot(dx-u*h,dy,dz-w*h)-.0091*g)
                         spout=Math.min(spout,Math.max(Math.hypot(v.x-c.sink.x,v.z-c.sink.spout)-.02*g,Math.abs(v.y-base-.9415-.375*g)-.013*g))
                      }
                   })
                   return [tip,post,far,arm,spout].map(v=>v*1e3)
                }
                const stretch=['L','R'].map(a=>root.getObjectByName('Front'+a).scale.y)
                out.push({n,i,turn,stretch,left:reach('FrontPawL'),right:reach('FrontPawR'),nose:reach('Nose'),chin:reach('Chin')})
             }
             return out
          },{pose,i,turn,k,base,tapRest,tapSweep,shots})
          rows.push(...sample)
          if(shots&&turn===0&&k>=6)await shoot(i+'_'+(k+6))
       }
       data.push(...rows)
       const touch=rows.filter(o=>o.n>=20&&o.n<=39)
       const pad=touch.flatMap(o=>[o.left[0],o.right[0]])
       const head=rows.flatMap(o=>[...o.nose,...o.chin])
       const clear=rows.flatMap(o=>[...o.left.slice(1),...o.right.slice(1)])
       const stretch=rows.flatMap(o=>o.stretch)
       const round=n=>Number(n.toFixed(3))
       console.log(i,turn,[Math.min(...pad),Math.max(...pad),Math.min(...clear),Math.min(...head),Math.max(...stretch)].map(round))
       fs.writeFileSync(dir+'/valves.json',JSON.stringify(data))
       if(strict){
          assert.ok(Math.min(...pad)>-.19&&Math.max(...pad)<.41,'Grip')
          assert.ok(Math.min(...clear)>0&&Math.min(...head)>0,'Crossed the brass')
          assert.ok(Math.max(...stretch)<1.91,'Arm at full extension')
       }
    }
 }
},{width:shots?1296:854,height:shots?810:537})

