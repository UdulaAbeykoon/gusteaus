// Offline QA. Tag components before batching, and use their final positions
// in this build for a triangle-level clearance test. Production has no labels
// or BVH dependency. The camera and the player exercise the normal controls.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const rest=process.argv.includes('rest')
const bay=process.argv.includes('bay')
const dir=bay?(process.argv.includes('trial')?'checks/counter/bay-test':'checks/counter/bay'):rest?'checks/counter/east':'checks/counter/fit'
mkdirSync(dir,{recursive:true})
const out=dir+'/index.html'
const plugin={name:'collect-components',setup(b){
 b.onLoad({filter:/[\\/](kit|prep|plonge|planche|batterie|shell)\.js$/},({path})=>{
    let code=readFileSync(path,'utf8')
    function replace(a,v){
       if(!code.includes(a))throw Error('Unrecognized build layout in '+path+' near '+a)
       code=code.replace(a,()=>v)
    }
    if(path.endsWith('/kit.js')){
       replace('m.toArray(g.matrices',`if((scene.name==='Cuisine'||scene.name==='Gusteau’s')&&globalThis.recording&&(!mat.transparent||mat.depthWrite&&mat.opacity>.86))
          globalThis.recording.parts.push({geometry:geom,matrix:m.clone(),color})
       m.toArray(g.matrices`)
    }
    if(bay&&path.endsWith('/shell.js')){
       replace('if(casement)transom(k,x-r,Z)',`if(casement){globalThis.startProp('wainscot',x-r,.939,Z)
          transom(k,x-r,Z)
       }`)
       replace('if(!open)orb(h.brass',`globalThis.recording=null
   if(!open)orb(h.brass`)
    }
    if(!bay&&path.endsWith('/batterie.js')){
       replace(' edge(0x262135,x,y+.015,z',` globalThis.startProp('warmer',x,y+.001,z)
 edge(0x262135,x,y+.015,z`)
       replace(' sparkle(x,y+.045,z',` globalThis.recording=null
 sparkle(x,y+.045,z`)
    }
    if(!bay&&path.endsWith('/plonge.js')){
       replace('box(0x222228,x,H-.049,z',`globalThis.startProp('sink',x,H-.053,z)
    box(0x222228,x,H-.049,z`)
       replace('const stride=spout-T',`globalThis.startProp('tap',x,H,z)
    const stride=spout-T`)
       replace('       }\n    }\n }\n}',`       }
    }
    globalThis.recording=null
 }
}`)
    }
    if(path.endsWith('/prep.js')){
       replace('largeCounterProps(p)\n butcherBlock(k)',`
       largeCounterProps(new Proxy(p,{get(o,key){
           return (...args)=>{
              const [x,y,z]=args
              const keep=${bay?'x> -7.42&&x< -5.198':'x> -5.68&&x< 6.482'}&&z< -5.68&&y>.883&&y<1.194
              if(keep)globalThis.startProp(key,x,y,z)
              const value=o[key](...args)
              if(keep)globalThis.recording=null
              return value
           }
       }}))
       butcherBlock(k)
       globalThis.recording=null`)
    }
    if(bay&&path.endsWith('/prep.js')){
       replace('const tint=a<0?',`globalThis.startProp('hanging',x,y,z)
   const tint=a<0?`)
       replace('orb(0xb87f4b,...at(.0118*sign,r*.886,-d*.114),.0025,.0025,.0021,m.gold,q)\n   }',
          `orb(0xb87f4b,...at(.0118*sign,r*.886,-d*.114),.0025,.0025,.0021,m.gold,q)
   }
   globalThis.recording=null`)
       replace('edge(0xead2ad,-5.28',`globalThis.startProp('shelf',-5.28,ledge,-6.552)
 edge(0xead2ad,-5.28`)
       replace('const bronze=0xae673b',`globalThis.recording=null
 const bronze=0xae673b`)
    }
    if(!bay&&path.endsWith('/planche.js')){
       replace('edge(0x99532f,trivet',`globalThis.startProp('trivet',trivet.x,warmer.h,trivet.z)
 edge(0x99532f,trivet`)
       replace('shade(x,warmer.h,z,w*1.437',`globalThis.startProp('maple',x,warmer.h,z)
 shade(x,warmer.h,z,w*1.437`)
       replace('shade(X-.077,y,Z',`globalThis.startProp('chives',X,y,Z)
 shade(X-.077,y,Z`)
       replace('for(let j=0;j<124;j++){',`globalThis.recording=null
 for(let j=0;j<124;j++){`)
       replace('put(disc,0xfb8022',`globalThis.startProp('carrot',u,y,v)
    put(disc,0xfb8022`)
       replace('ring(0xc38742',`globalThis.recording=null
 ring(0xc38742`)
    }
    return {contents:code,loader:'js'}
 })
}}
const bundle=await build({stdin:{contents:"import './tools/counter-kernel.mjs';import './src/paris/game.js'",resolveDir:resolve('.')},plugins:[plugin],format:'iife',bundle:true,write:false,minify:true,target:'es2021',loader:{'.mp3':'binary','.vol':'binary','.glb':'binary','.jpg':'dataurl','.webp':'dataurl','.png':'dataurl'}})
const html=readFileSync('src/paris/game.html','utf8').replace('/*STYLES*/',()=>readFileSync('src/paris/game.css','utf8')).replace('/*GAME*/',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
writeFileSync(out,html)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const page=await browser.newPage({viewport:{width:714,height:1253}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,249))})
try{
 await page.goto(pathToFileURL(resolve(out)).href+'?test&clean&place=windowSide')
 await page.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden||!document.getElementById('fallback').hidden,null,{timeout:59000})
 if(!await page.evaluate(()=>!!window.paris))throw Error(errors[0]||await page.locator('#fallback').textContent())
 await page.evaluate(()=>paris.freeze(true))
 const fixed=await page.evaluate(()=>window.layoutCheck())
 writeFileSync(dir+'/support.json',JSON.stringify(fixed,null,1))
 const bad=fixed.checks.filter(o=>o.bad)
 console.log(fixed.sizes.length+' props · '+fixed.triangles+' triangles · '+fixed.checks.length+' neighbours')
 console.log('gaps in mm',fixed.sizes.filter(s=>!s.suspended&&Math.abs(s.gap)>.75).map(a=>a.name+'='+a.gap))
 console.log('contact',bad.map(row=>row.names+'@'+row.hit.join(',')))
 assert.ok(fixed.sizes.length>=(bay?22:40))
 if(!process.argv.includes('review')){
    assert.ok(!fixed.sizes.some(s=>!s.suspended&&Math.abs(s.gap)>.75),'a prop has left its seat')
    assert.ok(!fixed.checks.some(a=>a.supported&&a.mm>.36),'a prop floats above its support')
 }
 const sample=process.argv.filter(x=>/^\d+$/.test(x)).map(Number)
 const dynamic=[]
 const choices=bay?['walk','sprint','slow','trolley','scent']:['walk','sprint','slow']
 const modes=choices.filter(m=>process.argv.includes(m))
 if(!modes.length)modes.push(...(bay?choices:['walk']))
 if(!process.argv.includes('static'))for(const mode of modes)for(const hz of sample.length?sample:[60]){
    const data=await page.evaluate(set=>window.walkCheck(set),[hz,mode,rest,bay])
    writeFileSync(dir+'/'+mode+'-'+hz+'.json',JSON.stringify(data,null,1))
    console.log(mode,hz+'Hz',data.frames+' poses',data.triangles,'rat triangles',
        data.close.slice(0,9).map(c=>c.name+' '+c.mm+'mm '+c.mesh+' @'+c.i))
    if(bay){
       if(!process.argv.includes('review')){
          assert.ok(data.rows.every(p=>p.mm>.3),'collision between player and shelf objects')
          for(const row of data.clearance)for(const [label,q] of Object.entries(row.gaps)){
             assert.ok(q.mm>=0,mode+' '+hz+' Hz frame '+row.i+' '+q.mesh+' overlaps service by '+(-q.mm)+' mm')
             if(q.down&&row.stand<.14&&row.pace>.15&&label.includes('Paw'))assert.ok(q.mm<.25,mode+' loaded foot '+label+' floats at '+row.i)
          }
          if(mode==='trolley'||mode==='scent')assert.ok(data.taste>.915,'sniff failed')
          else assert.ok(data.end>=-5.28,'exit to the counter interrupted')
       }
       continue
    }
    const limbs=data.clearance.flatMap(row=>Object.entries(row.gaps).map(([key,g])=>({...g,key,i:row.i})))
    const low=limbs.toSorted((a,b)=>a.mm-b.mm)[0], high=limbs.filter(a=>a.down).sort((a,b)=>b.mm-a.mm)[0]
    data.low=low.mm;data.float=high.mm
    console.log('air',data.clearance.filter(q=>!q.ground).length,'support',low.mm,'mm min',low.mesh,'@'+low.i,high.mm,'mm max stance',high.mesh,'@'+high.i)
    dynamic.push(data)
 }
 if(!process.argv.includes('review'))for(const data of dynamic){
    assert.ok(data.end>=(rest?5.98:-2.634)&&data.clearance.every(q=>q.ground),'path interrupted along the window counter')
    assert.ok(!data.close.some(c=>c.mm<6),'less than 6 mm of prop clearance in motion')
    assert.ok(data.low>=0,'toe below work surface')
    assert.ok(data.float<.25,'loaded pad more than a quarter millimetre off the work surface')
 }
 assert.deepEqual(errors,[])
 if(!process.argv.includes('review'))assert.equal(bad.length,0)
}finally{if(errors.length)console.log(errors.slice(0,3));await browser.close()}
