import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const portrait=!process.argv.includes('wide')
const page=await browser.newPage({viewport:portrait?{width:714,height:1253}:{width:1440,height:900}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
const dir='checks/cart'+(portrait?'-p':'')+'/'
fs.mkdirSync(dir,{recursive:true})
try{
 await page.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await page.waitForFunction(()=>!!window.paris&&document.getElementById('cover').hidden)
 await page.evaluate(()=>paris.freeze(true))
 await page.keyboard.press('1')
 await page.evaluate(()=>{
   const r=paris.run;r.clock=0;r.step(1/60,{});paris.still(1/60,true)
 })
 const profile=[]
 for(const n of [0,2,4,6,7,8,9,10,11,12,14,16,18,20,23,26,29,32,35,37,39,41,45,50,55,60,70,80,90,107,124,145]){
   const sample=await page.evaluate(n=>{
      const {run:r,engine,still}=paris
      while(r.clock<(n+.5)/60){
        const i=Math.round(r.clock*60)
        if(i===1)r.jump()
        r.step(1/60,{z:i<=22?1:0,vault:i<=22,sniff:i>=40})
        still(1/60)
      }
      const subject=engine.measure(),stats=engine.stats()
      return {frame:n,x:r.pos.x,y:r.pos.y,z:r.pos.z,surface:r.surface,ground:r.ground,cam:stats.cam,d:stats.distance,taste:r.taste,subject}
   },n)
   profile.push(sample)
   await page.screenshot({path:dir+'c'+n+'.jpg',quality:95})
 }
 fs.writeFileSync(dir+'jump.json',JSON.stringify(profile,null,2))
 const land=profile.find(p=>p.frame>0&&p.ground)
 console.log(profile.filter(r=>r.frame<22).map(p=>p.frame+' '+p.d.toFixed(3)+'m '+p.subject.area.toFixed(2)+'% @ '+[p.subject.x,p.subject.y].map(x=>x.toFixed(3)).join(',')).join('\n'))
 console.log('Landing',land.frame,land.surface,land.x,land.z,'taste',profile.at(-1).taste)
 assert.equal(land.surface,'counter')
 assert.ok(land.frame<29&&profile.at(-1).taste>.98)
 if(portrait){
    const mid=profile.find(s=>s.frame===12)
    assert.ok(!mid.ground&&Math.abs(mid.subject.area-4.411)<.21)
    assert.ok(Math.hypot(mid.subject.x-.415,mid.subject.y-.245)<.018)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
