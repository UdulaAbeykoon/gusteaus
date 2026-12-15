import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {base} from '../src/paris/house/layout.js'
import {controls,valve} from '../src/paris/cuisine/flames.js'
const [id='dial-in',...args]=process.argv.slice(2)
const dense=args.includes('dense'),portrait=args.includes('portrait')
const chosen=args.includes('all')?controls:controls.filter(c=>[0,2,4,5,7,11].includes(c.i))
await play(id,async(p,shoot,dir)=>{
 const data=[]
 for(const site of chosen){
    const start=await p.evaluate(({base,site,valve})=>{
       const {run:r,engine:e}=paris
       const {x,z,v,i}=site
       const yaw=v>0?0:Math.PI
       r.reset({x,y:base,z:z+.367*v,yaw,pitch:-.23,facing:yaw})
       r.clock=0
       const heat=r.broth.heat
       for(let i=0;i<13;i++)paris.sample(1/60)
       paris.still(1/60,true)
       const {root,cam}=e.subject(),tmp=root.position.clone()
       const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
       window.contact=()=>{
          const b=heat.rings[i],c=r.interaction.current
          const a=(1.5-b.angle)*.468,co=Math.cos(a),si=Math.sin(a)
          const gap=(name,s)=>{
             let tip=1,handle=1,bar=1,post=1,rail=1,stove=1
             root.getObjectByName(name).traverse(o=>{
                if(!o.isMesh)return
                const pos=o.geometry.attributes.position
                for(let j=0;j<pos.count;j++){
                   tmp.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld)
                   const u=(tmp.x-x)*v,h=tmp.y-base-valve.y,w=(tmp.z-z)*v
                   const t=clamp((u*co+h*si)/valve.bar,-1,1)
                   const d=valve.bar*(s||((t<0)?-1:1))
                   tip=Math.min(tip,Math.hypot(u-d*co,h-d*si,w-valve.z)-valve.r)
                   bar=Math.min(bar,Math.hypot(u-t*valve.bar*co,h-t*valve.bar*si,w-valve.z)-.0075)
                   post=Math.min(post,Math.max(Math.hypot(u,h)-.023,w-.111))
                   handle=Math.min(handle,Math.max(Math.hypot(u,h)-.014,w-.129))
                   rail=Math.min(rail,Math.hypot(w-valve.rail,h+valve.y-valve.top+valve.radius)-valve.radius)
                   stove=Math.min(stove,w-.044)
                }
             })
             return [tip,bar,post,handle,rail,stove].map(a=>a*1000)
          }
          const measure=p=>tmp.set(...p).project(cam).toArray().slice(0,2)
          const knob=measure([x,base+valve.y,z+v*valve.z])
          const head=measure([r.pos.x,r.pos.y+.178,r.pos.z])
          const food=measure([site.X,base+(site.flat||site.shallow?1.01:site.j?1.155:1.30),site.Z])
          const n=c?.grip||0
          const active=n>.998
          const stretch=['L','R'].map(a=>root.getObjectByName('Front'+a).scale.y)
          return {i,n,t:c?.t,b:b.n,angle:b.angle,air:c?.air,flux:c?.flux,knob,head,food,stretch,
             paws:active?[gap('FrontPawL',-1),gap('FrontPawR',1)]:[],
             back:active?[gap('BackPawL'),gap('BackPawR')]:[],
             chin:active?[gap('Nose'),gap('Chin')]:[]}
       }
       return [r.interaction.prompt?.type,r.interaction.prompt?.extra?.site?.i]
    },{base,site,valve})
    assert.deepEqual(start,['oven',site.i])
    await p.keyboard.press('q')
    const rows=[]
    let last=0
    for(const k of [36,47,56,67,81,117,171,226,277,302,364]){
       if(k===56)await p.keyboard.down(site.cold?'d':'a')
       if(k===171)await p.keyboard.up(site.cold?'d':'a')
       if(k===226)await p.keyboard.down(site.cold?'a':'d')
       if(k===302)await p.keyboard.up(site.cold?'a':'d')
       rows.push(...await p.evaluate(({last,k,dense})=>{
          const list=[]
          for(let i=last;i<k;i++){
             paris.sample(1/60)
             if(i===k-1||dense){
                paris.still(1/60,!dense)
                list.push(contact())
             }
          }
          return list
       },{last,k,dense}))
       last=k
       if(args.includes('shots')&&[47,67,117,171,226,302,364].includes(k))await shoot('x'+site.i+'_'+k)
    }
    data.push(...rows)
    const pad=rows.flatMap(e=>e.paws.map(p=>p[0]))
    const feet=rows.flatMap(e=>e.back.map(p=>p[4]))
    const face=rows.flatMap(e=>e.chin.flat())
    const clear=rows.flatMap(e=>e.paws.flatMap(p=>p.slice(1)))
    const maxStretch=Math.max(...rows.flatMap(e=>e.stretch))
    const food=rows.filter(e=>e.flux>.969).flatMap(e=>e.food.map(Math.abs))
    const lens=rows.filter(e=>e.flux<.001&&e.n>.99).flatMap(e=>[...e.head,...e.knob].map(Math.abs))
    const numbers=[Math.min(...pad),Math.max(...pad),Math.min(...feet),Math.max(...feet),Math.min(...face),Math.min(...clear),maxStretch,Math.max(...food),Math.max(...lens)]
    console.log(site.i,numbers.map(v=>v.toFixed(3)).join(' '))
    fs.writeFileSync(dir+'/fit.json',JSON.stringify(data))
    if(args.includes('strict')){
       assert.ok(rows.every(r=>[...r.food,...r.knob,...r.head].every(Number.isFinite)))
       assert.ok(Math.min(...pad)>0&&Math.max(...pad)<.43)
       assert.ok(Math.min(...feet)>-.1&&Math.max(...feet)<.78)
       assert.ok(Math.min(...face)>0&&Math.min(...clear)>0)
       assert.ok(maxStretch<1.95&&Math.max(...food)<.69&&Math.max(...lens)<.76)
    }
 }
},{width:portrait?714:992,height:portrait?1253:620,safari:args.includes('webkit')})

