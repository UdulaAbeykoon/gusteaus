// Palm hold, exchange of squeaks and climb using the real DOM controls.
// Check both approach sides against the actual meshes in the running game.
import fs from 'node:fs'
import {play} from './kitchen-live.mjs'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const [id='visit',...args]=process.argv.slice(2)
await play(id,async(page,snap,dir)=>{
 const [source]=(await build({entryPoints:['tools/visit-kernel.mjs'],format:'iife',globalName:'hands',bundle:true,write:false})).outputFiles
 await page.addScriptTag({content:source.text})
 const data=[]
 const tests=args.includes('both')?[1,-1]:args.includes('other')?[-1]:[1]
 for(const side of tests){
    await page.evaluate(({args,side})=>{
       const {run:r,engine:e}=paris
       r.warp('kitchen')
       if(side<0){
          const {x,z}=r.chef
          r.reset({x:x-1.179,y:r.pos.y-.91,z:z-.539,yaw:1.832,pitch:-.49,facing:1.832},true)
       }
       r.clock=0
       paris.still(1/60,true)
       window.measure=hands.calibration(e)
    },{args,side})
    await page.keyboard.down('Enter')
    const moves={109:['down','w'],143:['up','w'],148:['down','a'],175:['up','a'],179:['press','e'],206:['down','d'],248:['up','d'],259:['down','s'],301:['up','s'],308:['up','Enter']}
    if(args.includes('sniff')){
       for(const k of Object.keys(moves))delete moves[k]
       Object.assign(moves,{103:['down','w'],193:['press','e'],225:['up','w'],243:['down','a'],274:['up','a'],284:['up','Enter']})
    }
    const marks=args.find(v=>v.startsWith('marks='))?.slice(6).split(',').map(Number)||[40,57,70,82,96,105,130,166,185,211,228,269,310,333,360,378,390,412,448]
    let start=1
    const frames=args.includes('dense')?Array.from({length:452},(_,i)=>i+1):marks
    const stops=[...new Set([...marks,...Object.keys(moves).map(Number),...Array.from({length:23},(_,i)=>20*i+13)])].sort((a,b)=>a-b)
    for(const end of stops){
       const rows=await page.evaluate(({start,end,frames,args,side})=>{
          const {run:r,engine:e}=paris
          const rec=[]
          for(let k=start;k<=end;k++){
             paris.sample(1/60)
             if(!frames.includes(k)&&!args.includes('live'))continue
             paris.still(1/60,!args.includes('live'))
             if(!frames.includes(k))continue
             if(!Object.values(e.rig()).flat().every(Number.isFinite))throw Error('Nonfinite joints at '+k)
             const row=measure(r,!args.includes('near')||args.includes('dense')&&k%3!==0&&r.chef.visit?.brush!==1)
             if(!args.includes('debug'))delete row.heel
             rec.push({side,k,...row})
          }
          return rec
       },{start,end,args,frames,side})
       data.push(...rows)
       if(args.includes('shots')&&marks.includes(end))await snap((side<0?'r':'l')+end)
       const c=moves[end]
       if(c)await page.keyboard[c[0]](c[1])
       start=end+1
    }
    fs.writeFileSync(dir+'/notes.json',JSON.stringify(data))
 }
 const group=data.filter(r=>r.hold>=.999&&r.support===1)
 for(const [key,f] of Object.entries({nose:q=>q.noseGap,cuff:q=>q.cuff,hand:q=>q.touch,cross:q=>q.cross,wrist:q=>-q.arm.angle,other:q=>-q.off.angle,margin:q=>Math.min(q.arm.margin,q.off.margin),foot:q=>Math.min(...q.feet),float:q=>-Math.max(...q.feet),face:q=>q.distance,coat:q=>q.coat})){
    const sorted=group.filter(o=>o.feet&&Number.isFinite(f(o))).sort((x,y)=>f(x)-f(y))
    if(sorted.length)console.log(key,f(sorted[0]),sorted[0].k,f(sorted.at(-1)),sorted.at(-1).k)
 }
 if(args.includes('strict')){
    assert.ok(group.length)
    const steps=data.filter(o=>o.mode==='lift')
    for(const o of steps){
       const at=' frame '+o.k+' side '+o.side
       if(o.age>=.647&&o.age<=1.31){
          assert.ok(o.feet?.every(t=>t>0&&t<1.03),'Feet '+o.feet+at)
          assert.ok(o.coat>0,'Belly '+o.coat+at)
       }
       if(o.distance!==undefined)assert.ok(o.distance>0,'Through face '+o.distance+at)
       if(o.hold===1&&o.support===1){
          assert.ok(o.cross>0&&o.cross<1.2,'Grip '+o.cross+at)
          assert.ok(o.cuff>-.8,'Cuff '+o.cuff+at)
          assert.ok(o.arm.angle<43&&o.off.angle<43,'Wrist angle'+at)
       }
       if(o.brush===1&&o.noseGap!==undefined){
          assert.ok(o.noseGap>0&&o.noseGap<.85,'Nose '+o.noseGap+at)
          assert.ok(o.cheek>4.4,'Cheek'+at)
       }
    }
    if(args.includes('sniff'))assert.ok(group.some(o=>o.brush===1&&o.noseGap>0))
    for(const side of tests)assert.equal(data.filter(o=>o.side===side).at(-1).mode,'cook')
    console.log('Checked',steps.length,'transfer frames')
 }
},{width:args.includes('shots')?1260:687,height:args.includes('shots')?824:440})

