// Read the linear HDR surface after MSAA resolve to catch tiny, invalid
// specular highlights which may otherwise appear as dark pixels after tone mapping.
import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {DataUtils} from 'three'
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const w=1440,h=900
const dir='checks/highlights'
fs.mkdirSync(dir,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:w,height:h}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text().slice(0,391))})
 await page.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await page.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 await page.evaluate(()=>{
    paris.freeze(true)
    const face=paris.engine.subject().root.getObjectByName('Groom Cheeks')
    face.onAfterRender=g=>{
       const target=g.getRenderTarget()
       if(target?.samples>0){
          window.linear=g
          window.hdr=target
       }
    }
 })
 const report={}
 for(const [mode,yaw,time] of [['front',Math.PI,.57],['profile',1.62,2],['three',2.496,1.2],['smile',2.639,5.519],
        ['window',null,1.767],['home',null,0],['track',null,4.79],['rope',null,6.31]]){
    const result=await page.evaluate(({yaw,mode,time})=>{
      const {run:r,still}=paris
      r.warp(yaw?'kitchen':mode==='window'?'windowSide':'home');r.clock=0
      if(mode==='track'||mode==='rope')r.jump()
      if(yaw){
         for(let i=0;i<Math.round(time*120);i++)r.step(1/120,{sniff:mode==='smile'})
         r.yaw=.044;r.facing=yaw+.044;r.manual=3
         r.zoom=({front:.683,profile:.651,three:.691,smile:.484})[mode]
         r.pitch=({front:.036,profile:.056,three:.094,smile:.097})[mode]
      }else for(let i=0;i<Math.round(time*60);i++)r.step(1/60,mode==='window'?{sniff:true}:{z:1,vault:true})
      still(1/60,true)
      const {width:w,height:h}=hdr
      const pixels=new Uint16Array(w*h*4)
      linear.readRenderTargetPixels(hdr,0,0,w,h,pixels)
      let invalid=0,negative=0,exposed=0,max=0,min=65535,fibres=0
      const coords=[]
      for(let i=0;i<pixels.length;i+=4){
         const rgb=pixels[i]|pixels[i+1]|pixels[i+2]
         if(rgb>=0x7c00){
            if([0,1,2].some(k=>(pixels[i+k]&0x7c00)===0x7c00)){
               invalid++
               if(coords.length<8)coords.push([(i/4)%w,h-1-Math.floor(i/4/w),...pixels.slice(i,i+4)])
            }
            if([0,1,2].some(k=>pixels[i+k]>0x8000))negative++
         }
         if(Math.abs(pixels[i+3]-0x31f3)<3||Math.abs(pixels[i+3]-0x2d3f)<3){
            fibres++
            const v=pixels[i+1]
            if(v>0x3c00)exposed++
            if(v<0x7c00){min=Math.min(min,v);max=Math.max(max,v)}
         }
      }
      return {invalid,negative,exposed,min,max,fibres,coords}
    },{yaw,time,mode})
    for(const k of ['max','min'])result[k]=+DataUtils.fromHalfFloat(result[k]).toFixed(5)
    report[mode]=result
    console.log(mode,result.invalid,result.negative,result.exposed,result.fibres,result.min,result.max,JSON.stringify(result.coords.slice(0,2)))
    await page.screenshot({path:dir+'/'+mode+'.png'})
 }
 fs.writeFileSync(dir+'/report.json',JSON.stringify(report,null,2)+'\n')
 assert.deepEqual(errors,[])
 assert.equal(Object.values(report).reduce((n,q)=>n+q.invalid,0),0)
}finally{await browser.close()}
