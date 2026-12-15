import {chromium,webkit} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {stops,pageFor} from '../src/paris/atlas/plan.js'
const wk=process.argv.includes('webkit'),quick=process.argv.includes('quick')
const dir='checks/atlas'+(wk?'-wk':'')+'/'
fs.mkdirSync(dir,{recursive:true})
const browser=await(wk?webkit.launch({headless:true}):chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']}))
let errors=[],report={}
try{
 for(const mobile of [false,true]){
   const sizes=mobile?[[390,844],[320,568],[844,390]]:[[1440,900],[1280,720],[900,680],[980,1080]]
   const [w,h]=sizes[0]
   const p=await browser.newPage({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1})
   p.setDefaultTimeout(4200)
   const select=s=>mobile?p.tap(s):p.click(s)
   p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
   await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test',{timeout:45000})
   await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:57000})
   const state=()=>p.evaluate(()=>{
      const $=id=>document.getElementById(id)
      const menu=$('menu'),sheet=$('plate'),page=+$('atlas').dataset.leaf
      const boxes=[...document.querySelectorAll('#locations button')].map(n=>{const r=n.getBoundingClientRect();return [n.dataset.place,r.left,r.top,r.right,r.bottom]})
      let overlap=[]
      for(const [i,q] of boxes.entries())for(const r of boxes.slice(i+1)){
         if(q[1]<r[3]-1&&q[2]<r[4]-1&&q[3]>r[1]+1&&q[4]>r[2]+1)overlap.push(q[0]+' & '+r[0])
      }
      return {page,labels:boxes.map(b=>b[0]),overlap,overflow:menu.scrollWidth-menu.clientWidth,scroll:$('settings').scrollHeight-$('settings').clientHeight,
      window:[sheet.clientWidth,sheet.clientHeight],paused:paris.view().paused,place:$('here').textContent,focus:document.activeElement.id}
   })
   const shot=async id=>{
     await p.waitForTimeout(wk?180:90)
     const s=report[id]=await state()
     await p.screenshot({path:dir+id+'.jpg',quality:94,scale:'css'})
     console.log(id,s.window,s.scroll,s.overlap,s.overflow)
     if(s.overlap.length||s.overflow>1)errors.push(id+' labels')
   }
   await select('#pause')
   for(const [width,height] of sizes){
     await p.setViewportSize({width,height})
     await p.waitForTimeout(98)
     await p.evaluate(()=>document.getElementById('menu').scrollTop=0)
     for(const page of [0,1,2]){
       if(page!==(await state()).page){
          if(!mobile&&page===(1+(await state()).page)%3)await p.keyboard.press('KeyE')
          else await select('[data-leaf="'+page+'"]')
       }
       await shot(width+'-'+page)
       assert.equal((await state()).page,page)
     }
   }
   if(!quick){
     await p.setViewportSize({width:w,height:h})
     const check=async id=>{
       const n=pageFor(id)
       await select('[data-leaf="'+n+'"]')
       const a='[data-place="'+id+'"]'
       if(!await p.isVisible(a))return false
       await select(a)
       assert.equal((await state()).paused,false)
       const q=await p.evaluate(()=>paris.run.pos)
       assert.ok(Math.hypot(q.x-stops[id][0].x,q.z-stops[id][0].z)<.19,id+' travel')
       await select('#pause')
       return true
     }
     for(const id of ['bistro','salon','trolley','copper','canal','street','awning','rooftop','seine','bateau','butte','belvedere','esplanade','summit']){
       assert.ok(await check(id),id+' reachable')
     }
     if(!mobile){
       await p.keyboard.press('KeyQ');assert.equal((await state()).page,0)
       await p.keyboard.press('Escape')
       await p.keyboard.press('KeyK')
       await p.keyboard.down('KeyA');await p.waitForTimeout(1790);await p.keyboard.up('KeyA')
       await p.keyboard.press('Escape');await shot('trail')
       await p.keyboard.press('ArrowUp');assert.equal((await state()).focus,'bateau')
       assert.equal((await state()).page,2)
       await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowDown')
       assert.equal((await state()).focus,'resume')
     }
   }
   await p.close()
 }
 fs.writeFileSync(dir+'report.json',JSON.stringify(report,null,2))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
