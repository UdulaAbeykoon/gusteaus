import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const dir='checks/display/'
fs.mkdirSync(dir,{recursive:true})
try{
 const errors=[],report={}
 for(const mobile of [false,true]){
   const width=mobile?375:1440,height=mobile?812:900
   const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1})
   const select=id=>mobile?p.tap('#'+id):p.click('#'+id)
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
   p.on('pageerror',m=>errors.push(m.message))
   await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test')
   await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:46000})
   await select('pause')
   const state=()=>p.evaluate(()=>({size:paris.engine.stats().res,...paris.view(),w:document.getElementById('menu').clientWidth,
     full:document.getElementById('menu').scrollWidth,focus:document.activeElement.id}))
   const start=await state()
   for(const mode of ['Fine','Fast','Auto']){
     await select('graphics');await select('blur')
     await p.waitForTimeout(97)
     const s=await state()
     assert.equal(s.paused,true);assert.equal(s.detail,mode)
     assert.equal(s.blur,mode==='Fast')
     assert.ok(s.full<=s.w+1)
     if(mode==='Fine')assert.ok(s.size[0]>=start.size[0]*1.39)
     if(mode==='Fast')assert.ok(s.size[0]<=start.size[0]*.71)
     if(mode==='Auto')assert.deepEqual(s.size,start.size)
     report[(mobile?'phone':'screen')+'-'+mode]=s.size
     if(mode==='Fine')await p.screenshot({path:dir+(mobile?'phone':'screen')+'.jpg',quality:92})
   }
   if(!mobile){
     await p.focus('#resume')
     await p.keyboard.press('ArrowUp')
     assert.equal((await state()).focus,'bateau')
     await p.keyboard.press('ArrowRight')
     await p.keyboard.press('ArrowDown')
     assert.equal((await state()).focus,'resume')
   }
   await select('resume');await p.waitForTimeout(170)
   assert.equal((await state()).paused,false)
   await p.close()
 }
 console.log(report)
 fs.writeFileSync(dir+'resolutions.json',JSON.stringify(report,null,2))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
