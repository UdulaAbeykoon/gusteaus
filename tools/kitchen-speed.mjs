// Compare the same short, continuously drawn kitchen scenes with automatic
// resolution changes and display refresh removed. Synchronise by reading
// one pixel before and after a *group* of frames, never inside the group.
// This measures throughput. For interactive fps use shift-time.mjs.
import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [id='throughput',...args]=process.argv.slice(2)
const parts=args.includes('parts'),short=args.includes('short'),size=short?25:52
const scale=Number(args.find(s=>s.startsWith('scale='))?.split('=')[1]||.85)
await play(id,async(p,shot,dir)=>{
 const table={}
 await p.evaluate(scale=>{
    const {engine:e,run:r}=paris
    r.warp('kitchen');r.clock=0
    const {cam,root}=e.subject()
    e.quality(scale)
    let scene=root
    while(scene.parent)scene=scene.parent
    const ob=scene.onBeforeRender
    let before,after,renderer
    scene.onBeforeRender=function(...a){
       renderer=a[0]
       if(a[2]===cam)before=performance.now()
       return ob.apply(this,a)
    }
    const oa=scene.onAfterRender
    scene.onAfterRender=function(...a){
       if(a[2]===cam)after=performance.now()
       return oa.apply(this,a)
    }
    paris.still(1/60,true)
    const pixel=new Uint8Array(4),gl=renderer.getContext()
    const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    const list=[]
    scene.traverse(o=>{
       if(o.name==='Groom Coat'||o.name==='Groom Cheeks')list.push(o)
    })
    const base=renderer.render
    let filter='all'
    renderer.render=function(s,c){
       if(filter==='no mirror'&&s===scene&&c!==cam)return
       return base.call(this,s,c)
    }
    window.series=({frames,mode})=>{
       filter=mode
       for(const o of list)o.visible=mode!=='no fibres'
       renderer.shadowMap.autoUpdate=mode!=='fixed shadow'
       const dt=1/60
       let setup=0,render=0,finish=0,start=0
       for(let i=-12;i<frames;i++){
          if(!i){sync();start=performance.now()}
          const x=performance.now()
          paris.sample(dt);paris.still(dt)
          if(i<0)continue
          setup+=before-x
          render+=after-before
          finish+=performance.now()-after
       }
       sync()
       const elapsed=performance.now()-start
       const per=t=>+(t/frames).toFixed(2)
       const {tris,calls,res}=e.stats()
       filter='all'
       renderer.shadowMap.autoUpdate=true
       for(const o of list)o.visible=true
       return {ms:per(elapsed),setup:per(setup),render:per(render),finish:per(finish),K:Math.round(tris/1000),calls,w:res[0],state:r.cooking.state}
    }
 },scale)
 const key=p.keyboard
 const step=n=>p.evaluate(n=>{
    for(let i=0;i<n;i++)paris.sample(1/60)
    paris.still(1/60,true)
 },n)
 const measure=async(name,variant=false)=>{
    for(const mode of parts&&variant?['all','no fibres','fixed shadow','no mirror','check']:['all']){
       const row=await p.evaluate(a=>series(a),{frames:size,mode})
       const k=name+(mode==='all'?'':' '+mode)
       table[k]=row
       console.log(k,row.ms,row.K)
       fs.writeFileSync(dir+'/speed.json',JSON.stringify(table,null,2))
    }
 }
 await measure('counter',true)
 await key.press('Enter');await step(191)
 await key.press('q');await step(45)
 assert.ok(await p.evaluate(()=>paris.run.chef.cutaway>.99))
 await measure('lining',true)
 await key.press('e');await step(46);await measure('board')
 await key.down('e');await step(224);await key.up('e')
 await key.down('a');await key.down('w');await step(57);await key.up('a')
 await step(25);await key.up('w');await step(24)
 await measure('stove',true)
 await key.down('e');await step(119)
 assert.equal(await p.evaluate(()=>paris.run.cooking.state),'stir')
 await measure('stir')
 await key.up('e')
 console.table(table)
},{width:1440,height:900})
