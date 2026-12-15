// Drive a complete service with Chrome's animation clock running. Take
// frame timestamps in page, never synchronously read back pixels mid-test.
import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [id='shift',...args]=process.argv.slice(2)
await play(id,async(p,shoot,dir)=>{
 const press=k=>p.keyboard.press(k),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
 const until=(fn,ms=9840)=>p.waitForFunction(fn,null,{timeout:ms})
 const leg=async(k,fn)=>{await down(k);await until(fn);await up(k)}
 const state=s=>p.waitForFunction(s=>paris.run.cooking.state===s,s,{timeout:9600})
 const rows=[]
 try{
    await press('k')
    await press('m')
    if(args.includes('music'))await press('i')
    await p.evaluate(()=>{
       paris.freeze(false)
       window.ticks=[]
       let prev=0
       function record(t){
          const {run:r,engine:e}=paris,{cooking:c,chef:h}=r
          const {calls,tris,res}=e.stats(),view=c.following?.view
          const action=view?'dinner '+view:c.active?c.state:h.mode!=='cook'?h.mode:h.cutaway>.51?'under hat':'walk'
          if(prev)ticks.push([+(t-prev).toFixed(2),action,calls,Math.round(tris/1000),...res,r.clock,h.x,h.z])
          prev=t
          requestAnimationFrame(record)
       }
       requestAnimationFrame(record)
    })
    await p.waitForTimeout(914)
    await down('Enter');await until(()=>paris.run.chef.visit?.hold)
    await down('w');await p.waitForTimeout(689)
    await up('w');await up('Enter');await until(()=>paris.run.chef.inControl)
    await press('q');await until(()=>paris.run.chef.cutaway>.956)
    await p.waitForTimeout(683)
    await press('e');await state('select');await press('d')
    await until(()=>paris.run.cooking.selection===1)
    await leg('e',()=>!!paris.run.cooking.carry)
    await state('free')
    await down('w');await leg('a',()=>paris.run.chef.x<=-1.327)
    await until(()=>paris.run.chef.z<.74);await up('w')
    await p.waitForTimeout(329)
    await down('e')
    await state('pour');await state('stir');await until(()=>paris.run.cooking.progress===1)
    await up('e')
    await p.waitForTimeout(280);await press('d');await press('x')
    await state('sample');await state('stir')
    await press('e');await state('ladle');await state('free')
    await leg('s',()=>paris.run.chef.z>1.294)
    await leg('a',()=>paris.run.chef.x<=-6.62)
    await p.waitForTimeout(261)
    await leg('s',()=>paris.run.chef.z>1.839)
    await p.waitForTimeout(271)
    await press('e');await state('serve');await until(()=>paris.run.cooking.canFollow)
    await press('e')
    await until(()=>!!paris.run.cooking.following)
    await until(()=>!paris.run.cooking.following,33200)
    const got=await p.evaluate(()=>{
       const a=paris.run.cooking
       return {title:a.last.title,spice:a.last.spice,times:a.count,served:a.orders.atSeat('judge')?.served===a.last}
    })
    console.log(got)
    assert.deepEqual(got,{title:'Tomato velouté',spice:1,times:1,served:true})
 }finally{
    const out=await p.evaluate(()=>{
       const {run:r}=paris
       const c=r.cooking
       return {frames:window.ticks,state:c.state,holding:c.carry?.title,mode:r.chef.mode,station:c.active?.name,pos:[r.chef.x,r.chef.z],
           view:paris.view(),audio:paris.audio()?.stats()}
    })
    if(out.frames?.length){
       rows.push(...out.frames)
       fs.writeFileSync(dir+'/time.json',JSON.stringify(out))
       delete out.frames
       const summary={}
       for(const name of ['all',...new Set(rows.map(o=>o[1]))]){
          const set=name==='all'?rows:rows.filter(o=>o[1]===name),n=set.length
          const percentile=(i,f)=>set.map(o=>o[i]).sort((a,b)=>a-b)[Math.floor(n*f)]
          summary[name]={n,fps:+(n*1e3/set.reduce((s,a)=>s+a[0],0)).toFixed(1),
             p50:percentile(0,.5),p95:percentile(0,.95),max:percentile(0,.9999),
             w:percentile(4,.1),calls:percentile(2,.5),K:percentile(3,.5)}
       }
       console.table(summary)
       console.log('Last state',out.mode,out.state,out.pos,'sips',out.audio?.sips)
       fs.writeFileSync(dir+'/speed.json',JSON.stringify(summary,null,2))
    }
    await shoot('end',true)
 }
},{width:1440,height:900,safari:args.includes('webkit'),query:'?test',options:{deviceScaleFactor:args.includes('wide')?2:1}})
