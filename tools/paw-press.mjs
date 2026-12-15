// Compare the animated pad surface to the label and glass at the shove.
import {profile} from '../src/paris/cuisine/mill.js'
import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [id='paw-press',...flags]=process.argv.slice(2)
const shots=flags.includes('shots'),strict=flags.includes('strict')
const mills=flags.includes('mill')
const poses=mills?[[-.94,.91,3.984,0],[-.835,.91,3.582,Math.PI],[-.973,.91,3.154,0]]:[[-.961,.91,3.39,-1.31],[.646,.91,3.034,1.299],[-1.027,.91,3.299,-1.38]]
await play(id,async(p,shoot,dir)=>{
 await p.evaluate(profile=>{window.grinderProfile=profile},profile)
 const rows=[]
 for(let i=0;i<poses.length;i++){
    await p.evaluate(({pos,base})=>{
       const {run:r}=paris
       const [x,y,z,a]=pos
       r.reset({x,y:y+base,z,yaw:a,facing:a,pitch:.213})
       for(let j=0;j<15;j++)paris.sample(1/60)
       paris.still(1/60,true)
    },{pos:poses[i],base})
    await p.keyboard.press('e')
    for(let k=0;k<39;k+=3){
       const data=await p.evaluate(({i,k,base})=>{
          const {run:r,engine:e}=paris
          const {root}=e.subject()
          const readings=[]
          const c=r.interaction.current
          if(!c?.push)throw Error('No two-hand contact on bottle '+i)
          const {item}=c,spec=item.spec
          const v=root.position.clone()
          for(let j=1;j<=3;j++){
             paris.sample(1/60)
             paris.still(1/60,false)
             if(k+j>29||k+j<9)continue
             const reach=name=>{
                let gap=1,n=0,at
                const world=root.getObjectByName(name)
                world.traverse(o=>{
                   if(!o.isMesh)return
                   const {position:a}=o.geometry.attributes
                   for(let j=0;j<a.count;j++){
                      v.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld)
                      const mill=item.spec.kind==='pepper',h=(v.y-base-spec.y)/(mill?spec.args[3]:item.h)
                      if(h<0||!mill&&h>.81)continue
                      const radius=item.r*(h<.166||h>.49?1.002-.015*h:1.019)
                      const r=Math.hypot(v.x-spec.x,v.z-spec.z)
                      let d=r-radius
                      if(mill){
                         const H=spec.args[3],rho=r/(.224*H)
                         let dist=Infinity,inside=false
                         for(let k=1;k<grinderProfile.length;k++){
                            const [u,v]=grinderProfile[k-1],[x,y]=grinderProfile[k]
                            const dx=(x-u)*.224,dy=y-v
                            const px=(rho-u)*.224,py=h-v
                            const a=Math.min(1,Math.max(0,(px*dx+py*dy)/(dx*dx+dy*dy)))
                            dist=Math.min(dist,(dx*a-px)**2+(dy*a-py)**2)
                            if(v<=h&&h<y&&px<dx*py/dy)inside=true
                         }
                         d=Math.sqrt(dist)*H*(inside?-1:1)
                      }
                      if(d<gap){gap=d;at=[v.x,v.y-base,v.z]}
                      if(d<.0008)n++
                   }
                })
                return {gap:gap*1000,n,at}
             }
             readings.push({i,k:k+j,left:reach('FrontPawL'),right:reach('FrontPawR'),nose:reach('Nose'),chin:reach('Chin')})
          }
          return readings
       },{i,k,base})
       rows.push(...data)
       if(shots&&k>9)await shoot(i+'_'+(k+3))
    }
    const touch=rows.filter(o=>o.i===i&&o.k>=19)
    const summary={}
    for(const side of ['left','right','nose','chin']){
       const frames=side==='nose'||side==='chin'?rows.filter(o=>o.i===i):touch
       summary[side]=[Math.min(...frames.map(o=>o[side].gap)),Math.max(...frames.map(o=>o[side].gap))].map(n=>+n.toFixed(3))
    }
    fs.writeFileSync(dir+'/contact.json',JSON.stringify(rows))
    console.log(i,summary)
    if(strict){
       for(const paw of ['left','right']){
          assert.ok(summary[paw][0]>-.144&&summary[paw][1]<.54,paw+' off label')
       }
       assert.ok(summary.nose[0]>0&&summary.chin[0]>0,'Muzzle collided with glass')
    }
 }
},{width:shots?1472:795,height:shots?920:501})

