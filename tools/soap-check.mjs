import {play} from './kitchen-live.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {base} from '../src/paris/house/layout.js'
const [id='under-the-tap',...flags]=process.argv.slice(2)
const has=f=>flags.includes(f)
const touch=has('touch'),safari=has('webkit'),tall=has('portrait')
const [width,height]=touch?tall?[390,844]:[844,390]:tall?[714,1253]:[1280,800]
await play(id,async(page,shoot,dir)=>{
 const values=[],stills=[]
 const tap=async second=>touch?page.locator(second?'#sample':'#use').tap({timeout:5000}):page.keyboard.press(second?'q':'e')
 const press=async()=>{
    if(!touch)return page.keyboard.down('e')
    const box=await page.locator('#use').boundingBox()
    assert.ok(box)
    await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5)
    await page.mouse.down()
 }
 const release=()=>touch?page.mouse.up():page.keyboard.up('e')
 if(has('sound')){
    await page.keyboard.press('m')
    await page.waitForFunction(()=>paris.audio()?.stats()?.context==='running')
 }
 for(const i of has('all')?[0,1,2,3]:[0,3]){
    await page.evaluate(({base,i})=>{
       const {run:r}=paris
       const a=i%2?1:-1
       r.reset({x:i<2?1.397+a*.145:-2.658+a*.068,y:base+.939,z:i<2?-6.134:-6.193,yaw:0,facing:0,pitch:.174})
       r.clock=0
       for(let j=0;j<16;j++)paris.sample(1/60)
       paris.still(1/60,true)
    },{base,i})
    const tick=async(n,label)=>{
       const rows=await page.evaluate(({i,n,live,label,base})=>{
          const {run:r,engine:e}=paris,{cam,root}=e.subject()
          const results=[],matrix=root.matrix.clone(),point=root.position.clone()
          let top=root
          while(top.parent)top=top.parent
          const film=top.getObjectByName('Bulles de savon')?.children[0]
          for(let j=0;j<n;j++){
             paris.sample(1/60)
             if(!live&&j!==n-1)continue
             paris.still(1/60,!live)
             const {interaction:h}=r,c=h.current,s=h.suds
             const near=h.prompt
             const o={i,t:r.clock,name:label,type:c?.type||near?.type,extra:near?.extra?.button,blow:c?.blow,
                tap:!!h.fixtures.washing,burst:c?.burst,k:c?.bubble,detached:s.bubbles.filter(v=>v.k>.02&&!v.pop).length,
                cam:cam.position.toArray(),stretched:Math.max(root.getObjectByName('FrontL').scale.y,root.getObjectByName('FrontR').scale.y)}
             if(film?.parent.visible){
                let rad=.018
                for(let q=0;q<film.count;q++){
                   film.getMatrixAt(q,matrix)
                   const size=point.setFromMatrixColumn(matrix,0).length()
                   if(c?.bubble>.018){
                      if(Math.abs(size-c.bubble)>.000001)continue
                   }else if(size<=rad)continue
                   rad=size
                   const ball=point.setFromMatrixPosition(matrix).clone()
                   const screen=ball.clone().project(cam)
                   o.ball=[ball.x,ball.y,ball.z,rad]
                   o.uv=[.5+.5*screen.x,.5-.5*screen.y]
                   if(!c?.bubble)continue
                   let gap=1
                   root.getObjectByName('Nose').traverse(obj=>{
                      if(!obj.isMesh)return
                      const p=obj.geometry.attributes.position
                      for(let k=0;k<p.count;k++)gap=Math.min(gap,point.fromBufferAttribute(p,k).applyMatrix4(obj.matrixWorld).distanceTo(ball)-rad)
                   })
                   o.clearance=gap*1000
                }
             }
             const nose=root.getObjectByName('Nose').getWorldPosition(point).project(cam)
             o.rat=[.5+.5*nose.x,.5-.5*nose.y]
             results.push(o)
          }
          if(!Object.values(e.rig()).flat().every(Number.isFinite))throw Error('Nonfinite joint')
          return results
       },{i,n,label,live:has('live'),base})
       values.push(...rows)
       const row=rows.at(-1)
       if(label){
          stills.push(row)
          if(has('shots'))await shoot(i+'_'+label,true)
       }
       fs.writeFileSync(dir+'/data.json',JSON.stringify(values))
       return row
    }
    await tap(false);await tick(29,'turn')
    const ready=await tick(37,'ready')
    assert.equal(ready.extra,'Wash')
    await tap(true)
    assert.ok((await tick(35,'scrub')).tap)
    await tick(29,'bath')
    await press()
    const small=await tick(29,'start'),full=await tick(41,'film')
    assert.ok(small.k>=.019&&full.k>small.k+.041&&full.ball?.[3]>.075)
    await release()
    const go=await tick(11,'go')
    assert.ok(go.detached)
    await tick(42,'watch')
    await press()
    if(!touch)await page.keyboard.down('a')
    const pop=await tick(96,'burst')
    await release()
    if(!touch)await page.keyboard.up('a')
    assert.ok(pop.burst>.2)
    await tick(26)
    await tap(true)
    const d=await tick(33,'leave')
    assert.ok(!d.tap&&d.type!=='lather')
    const rows=values.filter(v=>v.i===i)
    const max=(fn,list=rows)=>Math.max(...list.map(fn))
    const gap=Math.min(...rows.filter(v=>isFinite(v.clearance)).map(v=>v.clearance))
    const held=rows.filter(o=>o.k>.037&&o.ball)
    const stretch=max(o=>o.stretched,held)
    const rat=max(o=>Math.max(...o.rat.map(v=>Math.abs(v-.5))))
    const lens=max((o,j)=>j?Math.hypot(...o.cam.map((v,h)=>v-rows[j-1].cam[h])):0)
    const drift=max(o=>Math.max(...o.uv.map(v=>Math.abs(v-.5))),held)
    const jump=max((o,j)=>j&&rows[j-1].ball&&o.ball&&rows[j-1].k>.047&&o.ball[3]>.045&&(o.k>.04||o.name==='go')?
       Math.hypot(...o.ball.map((v,h)=>v-rows[j-1].ball[h])):0)
    console.log(i,{gap,stretch,lens,rat,drift,jump})
    if(has('strict')){
       assert.ok(gap>0)
       assert.ok(rat<.446&&drift<.435)
       if(has('live'))assert.ok(lens<.119&&jump<.046)
    }
 }
 if(has('sound')){
    const {events,enabled,error}=await page.evaluate(()=>paris.audio().stats())
    assert.ok(events>=12&&enabled&&!error)
    console.log(events,'sound events')
 }
},{width,height,safari,query:'?test',options:touch?{isMobile:true,hasTouch:true,deviceScaleFactor:2}:{}})

