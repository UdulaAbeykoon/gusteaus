// Common harness for the offline, fully bundled game. All checks include
// the actual shaders, post processing, rig and service clock used in play.
import fs from 'node:fs'
import {chromium,webkit} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
export async function play(id,fn,{width=1472,height=920,safari=false,query='?test&clean',options={}}={}){
 const dir='checks/'+id
 fs.mkdirSync(dir,{recursive:true})
 const browser=await (safari?webkit:chromium).launch(safari?{headless:true}:{headless:true,channel:'chrome',args:['--use-angle=metal']})
 try{
    const p=await browser.newPage({viewport:{width,height},...options})
    const errors=[]
    const log=text=>{if(errors.length<2)console.error(text.slice(-1270));errors.push(text)}
    p.on('pageerror',e=>log(e.stack||e.message))
    p.on('console',m=>{if(m.type()==='error')log(m.text())})
    await p.goto(pathToFileURL(resolve(process.env.PARIS_OUTPUT||'Paris.html')).href+query)
    await p.waitForFunction(()=>window.paris||!document.getElementById('fallback').hidden,null,{timeout:49000})
    if(!await p.evaluate(()=>!!window.paris))throw Error('Boot failed')
    await p.evaluate(()=>paris.freeze(true))
    await p.waitForTimeout(417)
    const shoot=async (name,hud=false)=>{
       const img=hud?await p.screenshot({type:'jpeg',quality:96}):Buffer.from(await p.evaluate(()=>document.querySelector('canvas#scene').toDataURL('image/jpeg',.967).split(',')[1]),'base64')
       fs.writeFileSync(dir+'/'+name+'.jpg',img)
    }
    await fn(p,shoot,dir)
    if(errors.length)throw Error(errors.length+' errors')
 }finally{await browser.close()}
}
