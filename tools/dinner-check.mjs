// Full actor choreography. Geometric checks are in the chair frame, in metres.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {tables} from '../src/paris/house/layout.js'
const opts=process.argv.slice(2),dir=opts.includes('notice')?'checks/reactions':'checks/reception'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:1088,height:680}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,819))})
const report={}
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden||!document.getElementById('fallback').hidden,null,{timeout:55000})
 if(!await p.evaluate(()=>!!window.paris))throw Error(errors[0]||await p.locator('#fallback').textContent())
 const ids=await p.evaluate(()=>{paris.freeze(true);return paris.engine.guestPose().company.map(o=>o.id)})
 for(const id of ids){
   if(opts.length&&!opts.includes(id)&&!opts.includes('all'))continue
   const result=await p.evaluate(({id,tables,detail,notice})=>{
     const actor=paris.engine.guestPose().company.find(o=>o.id===id)
     const {root,seat,rig}=actor
     root.updateWorldMatrix(true,true)
     const vec=root.position.clone(),C=tables[seat.guest.table].r+.383
     const M=root.matrixWorld.clone().invert()
     const rms={},trace=[],witness={}
     let tick=0
     const min=(key,u)=>{if(!(key in rms)||u<rms[key]){rms[key]=u;witness[key]=tick}}
     const max=(key,u)=>{if(!(key in rms)||u>rms[key]){rms[key]=u;witness[key]=tick}}
     const mm=u=>Math.round(u*1e5)*.01
     const vertex=vec.clone(),matrix=M.clone()
     const stem=root.getObjectByName('Coupette')
     const elbow=[null,null]
     for(;tick<1152;tick++){
       const t=tick/60
       const a=notice?actor.sample(t+12,{
          x:seat.x-seat.dz*.553*Math.sin(2*t)-seat.dx*(.642+.32*Math.cos(4.361*t)),
          y:16.14+.811+.146*Math.sin(t),z:seat.z+seat.dx*.553*Math.sin(2*t)-seat.dz*(.642+.32*Math.cos(4.361*t))
       }):actor.update(t)
       const line={tick,clock:tick/60,pose:a}
       for(const [k,arm] of rig.arms.entries()){
          const side=k?'L':'R',{sample:s}=arm,margin=s.margin,p=arm.place,reach=rig.point(arm.n+'Hand')
          const bend=180*arm.bend/Math.PI
          const flex=180*Math.acos(Math.max(-1,Math.min(1,vec.copy(s.mid).sub(s.base).normalize().dot(s.mid.clone().sub(reach).normalize()))))/Math.PI
          min(side+'Arm',mm(margin))
          max(side+'Wrist',bend)
          min(side+'Flex',flex)
          if(elbow[k])max(side+'Snap',mm(s.mid.distanceTo(elbow[k])))
          elbow[k]=s.mid.clone()
          if(p)line[side]={place:p.toArray(),arm:s.base.toArray(),elbow:s.mid.toArray(),wrist:reach.toArray(),bend,flex,margin}
          if(detail&&tick%4===0){
             const o=arm.hand.children[0]
             matrix.multiplyMatrices(M,o.matrixWorld)
             const position=o.geometry.attributes.position
             for(let j=0;j<position.count;j+=3){
                vertex.fromBufferAttribute(position,j).applyMatrix4(matrix)
                const {x,y,z}=vertex
                min(side+'Low',mm(y))
                if(Math.hypot(x,C-z)<C-.383)min(side+'Plate',mm(y-.767))
                if(z>.389)min(side+'Linen',mm(Math.max(y-.767,Math.hypot(x,C-z)-(C-.383))))
             }
          }
       }
       if(stem){
          const foot=vec.set(0,-.066,0).applyMatrix4(stem.matrix)
          min('glass',mm(foot.y-.767-.034*Math.abs(stem.quaternion.x)*2))
          max('glassHigh',mm(foot.y))
       }
       if(actor.meta)for(const [key,val] of Object.entries(actor.meta))min(key,mm(val))
       if(tick%3===0)trace.push(line)
     }
     return {trace,rms,witness}
   },{id,tables,notice:opts.includes('notice'),detail:opts.includes('detail')})
   writeFileSync(dir+'/'+id+'.json',JSON.stringify(result))
   const row={}
   for(const [name,value] of Object.entries(result.rms)){
      row[name]=Math.round(value*100)/100
      assert.ok(Number.isFinite(value))
   }
   report[id]=row
   console.log(id,JSON.stringify(row))
 }
 assert.deepEqual(errors,[])
 writeFileSync(dir+'/report.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
