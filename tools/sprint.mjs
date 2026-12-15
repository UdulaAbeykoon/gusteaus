import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='checks/'+(process.argv[2]||'sprint')
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const faults=[]
try{
 const page=await browser.newPage({viewport:{width:920,height:575}})
 page.on('pageerror',e=>faults.push(e.message))
 page.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,220))})
 await page.goto(pathToFileURL(resolve('Paris.html')).href+'?test&place=home&clean')
 await page.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 await page.evaluate(()=>{
    const {run:r}=paris
    paris.freeze(true)
    r.warp('home');r.clock=0;paris.still(1/60,true);r.jump()
    window.poseAt=(frame,angle,tilt)=>{
       while(r.clock*60+.5<frame){
          r.step(1/60,{z:1,vault:true})
          paris.still(1/60)
       }
       const {yaw,manual,pitch,zoom}=r
       r.yaw=angle;r.manual=2;r.pitch=tilt;r.zoom=.605
       paris.still(.001,true)
       Object.assign(r,{yaw,manual,pitch,zoom})
    }
 })
 for(const i of [13,19,32,57,69])for(const [label,angle,tilt] of [['side',1.57,.129],['front',2.415,.01],['back',.738,.22],['high',.971,.998]]){
    await page.evaluate(args=>poseAt(...args),[i,angle,tilt])
    await page.screenshot({path:dir+'/'+label+i+'.jpg',quality:96})
 }
 assert.deepEqual(faults,[])
}finally{await browser.close()}
