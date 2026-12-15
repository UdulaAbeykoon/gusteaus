// Independent clearance measurements against the same cross-section as the
// render surface. Visit every vertex of the deforming paw, including nails.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const hz=process.argv.slice(2).map(Number).filter(x=>x>0)
if(!hz.length)hz.push(60)
const [bundle]=(await build({entryPoints:['src/paris/track.js'],format:'iife',globalName:'roofCheck',bundle:true,write:false})).outputFiles
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:714,height:1253}}),errors=[]
p.on('pageerror',e=>errors.push(e.message))
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&place=home')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 await p.addScriptTag({content:bundle.text})
 const data=await p.evaluate(hz=>{
    const {sheetAt,spanZ,spanY,hangingIce,trackAt,rails}=roofCheck
    const X=trackAt(rails[1],spanZ).x,Y=spanY-.077
    // Bound the taper, flutes, lateral deflection and smaller growths by
    // a cone with an oversize tip. Use a second bound for the lens corners.
    const gapToPipe=v=>{
       const z=v.z-spanZ
       if(Math.abs(z)>.39)return 1
       let gap=Math.hypot(z,v.y-spanY)-.169
       for(const [dx,h,r,dz] of hangingIce){
          const q=Math.min(1,Math.max(0,(Y-v.y)/h))
          const reach=r*(1.33*(1-q)+.334)
          const edge=Math.hypot(v.x-X-dx,z-dz)-reach
          gap=Math.min(gap,Math.max(edge,Y-h-v.y,v.y-Y))
       }
       return gap
    }
    const {run:r,engine:e}=paris,root=e.subject().root,u=root.position.clone()
    const bodies=['PinnaL','PinnaR','FrontPawL','FrontPawR','BackPawL','BackPawR','Nose','Chin','Coat','Cheeks','BackArmL','BackArmR','FrontArmL','FrontArmR','BackSleeveL','BackSleeveR','Continuous tail'].map(n=>root.getObjectByName(n))
    const results=[]
    paris.freeze(true)
    for(const rate of hz){
      const dt=1/rate
      r.warp('home');r.clock=0;paris.still(dt,true);r.jump()
      while(r.clock<6.58){
        r.step(dt,{z:1,vault:true})
        if(r.clock<2.8)continue
        paris.still(dt)
        if(!r.ground||!r.sliding||r.rail?.zone!=='grand')continue
        const rail=r.rail,at={rate,i:Math.round(r.clock*rate),z:+r.pos.z.toFixed(3)}
        const cam=e.subject().cam
        let under=1
        at.lens=Math.floor(1e6*(gapToPipe(cam.position)-cam.near*1.72))*.001
        for(const body of bodies){
          let gap=5
          body.traverseVisible(o=>{
             if(!o.isMesh||o.name.startsWith('Groom '))return
             const a=o.geometry.attributes.position
             for(let i=0;i<a.count;i++){
                u.fromBufferAttribute(a,i)
                if(o.userData.deform)o.userData.deform(u)
                u.applyMatrix4(o.matrixWorld)
                if(Math.abs(u.z-spanZ)<.4)under=Math.min(under,gapToPipe(u))
                const level=sheetAt(rail,u.x,u.z)
                if(level!==null&&u.y-level<gap)gap=u.y-level
             }
          })
          at[body.name]=Math.round(1e6*gap)*.001
        }
        at.icicles=Math.floor(1e6*under)*.001
        results.push(at)
      }
    }
    return results
 },hz)
 fs.mkdirSync('checks',{recursive:true})
 fs.writeFileSync('checks/slide-clearance.json',JSON.stringify(data))
 assert.deepEqual(errors,[])
 assert.ok(data.length>hz.reduce((a,b)=>a+b,0)*1.8)
 for(const name of Object.keys(data[0]).slice(3)){
    const seq=data.toSorted((a,b)=>a[name]-b[name]),worst=seq[0]
    assert.ok(worst[name]>0&&Number.isFinite(worst[name]),name+' clips the chute at '+worst.rate+' Hz frame '+worst.i)
    console.log(name,'worst',worst[name].toFixed(2),'mm at',worst.rate,worst.i,'z',worst.z,'sample count',seq.length)
 }
}finally{await browser.close()}
