// Check that the planar pass actually sees the player and that the image
// lands beneath the corresponding real-world position on the worktop.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const out='checks/inox'
fs.mkdirSync(out,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:714,height:1253}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&trace')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 await p.evaluate(()=>{
    paris.freeze(true)
    const {run:r,engine:e}=paris
    r.warp('windowSide');r.clock=0
    const {cam,root}=e.subject(),scene=root.parent
    const face=root.getObjectByName('Groom Cheeks')
    face.onAfterRender=g=>{if(g.getRenderTarget()?.samples)window.linear=g}
    window.getSteel=hide=>{
       const mirror=scene.children.find(o=>o.isReflector&&o.visible&&o.material.uniforms.uvMode?.value.x===2)
       const image=mirror.getRenderTarget(),fur=root.getObjectByName('Coat'),draws=[]
       const old=fur.onAfterRender
       fur.onAfterRender=function(g,s,c,...args){draws.push([c.layers.mask,c===cam,g.getRenderTarget()===image,fur.layers.mask]);old.apply(this,[g,s,c,...args])}
       const {width:w,height:h}=image,values=new Uint16Array(w*h*4)
       if(hide)root.traverse(o=>{if(o.isMesh&&o.layers.mask===1){o.layers.set(1);o.userData.restore=true}})
       paris.still(1/60,true)
       const state=[cam.layers.mask,mirror.getReflectionCamera(cam).layers.mask,fur.layers.mask,draws];fur.onAfterRender=old
       linear.readRenderTargetPixels(image,0,0,w,h,values)
       if(hide)root.traverse(o=>{if(o.userData.restore){o.layers.set(0);delete o.userData.restore}})
       const canvas=document.createElement('canvas')
       canvas.width=w;canvas.height=h
       const ctx=canvas.getContext('2d'),raw=ctx.createImageData(w,h)
       const alpha={}
       let changed=0,invalid=0,l=w,t=h,b=0,r=0
       const f=k=>2**((k>>10)-15)*(1+(k&1023)/1024)
       for(let i=0;i<w*h;i++){
          const x=i%w,y=h-1-Math.floor(i/w)
          let a=0
          for(let k=0;k<3;k++){
             const j=i*4+k,num=values[j]
             if((num&31744)===31744)invalid++
             const value=f(num)
             if(hide)a=Math.max(a,Math.abs(value-f(window.prev[j])))
             raw.data[(y*w+x)*4+k]=255*Math.pow(value/(.8+value),.4545)
          }
          if(hide&&a>.01){const k=window.prev[i*4+3];alpha[k]=(alpha[k]||0)+1;changed++;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
          raw.data[(y*w+x)*4+3]=255
       }
       ctx.putImageData(raw,0,0)
       window.prev=values
       return {state,alpha:Object.entries(alpha).sort((a,b)=>b[1]-a[1]).slice(0,5),width:w,height:h,changed,invalid,l,r,t,b,data:canvas.toDataURL('image/png').split(',')[1]}
    }
    paris.still(1/60,true)
 })
 for(let f of [24,32,44,52]){
    await p.evaluate(f=>{const r=paris.run;while(r.clock*60+.5<f){r.step(1/60,{z:1});paris.still(1/60)}},f)
    for(const hide of [false,true]){
       const {data,...report}=await p.evaluate(hide=>window.getSteel(hide),hide)
       const file=out+'/r'+f+(hide?'-empty':'')
       fs.writeFileSync(file+'.png',Buffer.from(data,'base64'))
       await p.screenshot({path:file+'.jpg',quality:97})
       if(hide){console.log(f,JSON.stringify(report));assert.ok(report.changed>3200)}
       assert.equal(report.invalid,0)
    }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
