// Evaluate in the rendered game so the real head bones, flexible tail,
// one-handed inputs and moving shot are in the same measurements.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import {simmering} from '../src/paris/cuisine/stock.js'
const [id='dive',...args]=process.argv.slice(2)
const portrait=args.includes('portrait')
await play(id,async(p,shoot,dir)=>{
 const records=[]
 for(const s of [simmering[0],...(args.includes('both')?[simmering[4]]:[])]){
    await p.evaluate(({s,base})=>{
       const {run:r}=paris
       r.reset({x:s.x,y:base+s.y+.1,z:s.z,yaw:.22,pitch:.21,facing:2.378})
       r.clock=.34;r.ground=false
       for(let j=0;j<55;j++)paris.sample(1/60)
       paris.still(1/60,true)
    },{s,base})
    await p.keyboard.press('x')
    for(let j=0;j<480;j+=30){
       const list=await p.evaluate(({s,base,j,args})=>{
          const {run:r,engine:e}=paris
          const v=e.subject().root.position.clone(),a=v.clone(),b=v.clone()
          const {root,cam}=e.subject()
          const locate=pt=>v.copy(pt).project(cam).toArray().slice(0,2)
          const head=root.getObjectByName('Head'),snout=root.getObjectByName('Snout')
          const wrists=[root.getObjectByName('FrontPawL'),root.getObjectByName('FrontPawR')]
          const pos=o=>locate(o.getWorldPosition(a))
          const relative=p=>[Math.hypot(p.x-s.x,p.z-s.z),p.y-(base+s.y)]
          const out=[]
          for(let n=j;n<j+30;n++){
             const k=(n-189)/32*1.571
             const move=n<189||n>412?0:1
             if(n===87||n===315)r.interaction.use(r,true)
             if(n===184||n===246||n===403)r.interaction.use(r)
             if(n===418){if(args.includes('jump'))r.jump();else r.broth.asked=true}
             if(n>=236&&n<393){r.yaw+=.046;r.pitch=.503+.491*Math.sin(n*.067)}
             r.step(1/60,{x:move*Math.sin(k),z:move*Math.cos(k)})
             paris.still(1/60)
             const d=r.broth.dive,t=d?.nibble
             const touch=[]
             if(d?.snack&&t>.521&&t<.865)for(const [i,w] of wrists.entries()){
                const grip=d.snack.grip.grips[i]
                const q=w.localToWorld(a.set(0,-.05745,-.01912))
                touch.push(q.distanceTo(grip.goal)*1000)
             }
             const shaft=e.tail().map(x=>relative(a.fromArray(x)))
             const shell=Math.max(...shaft.map(t=>t[0]))
             const low=Math.min(...shaft.map(t=>t[1]))
             const nose=pos(snout)
             const gap=relative(snout.getWorldPosition(b))
             const lens=relative(cam.position)
             const mark=[head,...wrists,snout,root,root.getObjectByName('BackPawL'),root.getObjectByName('BackPawR')].map(o=>relative(o.getWorldPosition(b)))
             out.push({s:s.i,n,p:d?.p,level:d?.level,active:d?.p===1,nose,head:pos(head),body:pos(root),touch,tail:shell,low,
                lens,snout:gap,hidden:gap[1]*lens[1]<0,radius:Math.max(...mark.map(a=>a[0])),
                minY:Math.min(...mark.map(a=>a[1])),eye:cam.position.toArray(),aim:cam.quaternion.toArray(),fov:cam.fov})
          }
          return out
       },{s,base,j,args})
       records.push(...list)
       if(args.includes('shots'))await shoot('c'+s.i+'-'+(j+29))
    }
 }
 fs.writeFileSync(dir+'/marks.json',JSON.stringify(records))
 const deep=records.filter(x=>x.active)
 const report={}
 for(const [key,metric] of Object.entries({
    head:v=>Math.max(...v.head.map(Math.abs)),nose:v=>Math.max(...v.nose.map(Math.abs)),
    body:v=>Math.max(...v.body.map(Math.abs)),tail:v=>v.tail,low:v=>-v.low,
    radius:v=>v.radius,dive:v=>-v.minY,paw:v=>Math.max(0,...v.touch)
 })){
    const v=deep.reduce((a,b)=>metric(a)>metric(b)?a:b)
    report[key]=[v.n,+metric(v).toFixed(5)]
 }
 console.log(JSON.stringify({...report,covered:records.filter(v=>v.p&&v.hidden).length,held:deep.filter(v=>v.touch.length).length}))
 const total=args.includes('both')?2:1
 assert.ok(deep.length>290*total)
 assert.ok(deep.filter(v=>v.touch.length).length>=38*total,'two catches')
 assert.ok(records.filter(v=>v.p&&v.hidden).length<=4*total,'lens crosses surface with snout')
 assert.ok(deep.every(v=>v.head.every(a=>Math.abs(a)<.85)&&v.nose.every(a=>Math.abs(a)<.88)),'eyes and nose in frame')
 assert.ok(deep.every(v=>v.tail<.217&&v.radius<.21&&v.minY>-.3&&v.low>-.3),'stay in the pot')
 assert.ok(deep.every(v=>v.touch.every(a=>a<.25)),'wrists touch the slice')
 assert.ok(records.every(v=>Number.isFinite(v.radius+v.low+v.tail+v.head[0]+v.nose[1])))
},{...portrait?{width:412,height:833}:{width:1163,height:673},safari:args.includes('webkit')})

