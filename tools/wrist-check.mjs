import {play} from './kitchen-live.mjs'
import {build} from 'esbuild'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [id='wrists',...flags]=process.argv.slice(2)
const frames=flags.find(a=>a.startsWith('shots='))?.slice(6).split(',').map(Number)||[]
await play(id,async(page,snap,dir)=>{
 const data=[]
 const [source]=(await build({entryPoints:['tools/shoulder-kernel.mjs'],format:'iife',globalName:'fit',bundle:true,write:false})).outputFiles
 await page.addScriptTag({content:source.text})
 await page.evaluate(()=>{
    const r=paris.run
    r.warp('kitchen');r.clock=0
    paris.still(1/60,true)
    let scene=paris.engine.crew.linguini.root
    while(scene.parent)scene=scene.parent
    const first=scene.getObjectByName('Préparation').getObjectByName('Rondelle 1')
    window.contact=fit.contact(first,first.getWorldScale(first.position.clone()).x)
    window.chopping=first
 })
 for(let k=0;k<=166;k++){
    if(k===1)await page.keyboard.press('Enter')
    const shot=frames.includes(k)
    const block=await page.evaluate(({k,shot,flags})=>{
       const {run:r,engine:e}=paris,actor=e.crew.linguini
       r.inspection=null
       if(k)r.step(1/60,{})
       if(!shot&&!flags.includes('live'))return []
       const wristViews=[]
       paris.still(1/60,true)
       for(const sign of [-1,1]){
          const limb=sign<0?actor.right:actor.left
          const mesh=limb.aligned.children.find(q=>q.visible)
          const v=actor.root.position.clone(),point=o=>o.getWorldPosition(v.clone())
          const at=point(limb.hand),w=point(limb.hand.parent)
          const along=at.clone().sub(w).normalize()
          const finger=v.set(0,1,0).transformDirection(limb.aligned.matrixWorld).clone()
          const normal=v.set(0,0,1).transformDirection(limb.aligned.matrixWorld).clone()
          const x=finger.clone().cross(normal)
          const angle=along.angleTo(finger)*180/Math.PI
          const dish=contact(mesh)*1000
          const len=mesh.geometry.attributes.position.count
          let deepest=0,offset=Array.from({length:12},()=>0)
          const bx=x.clone().cross(along).normalize(),by=along.clone().cross(bx)
          for(let i=0;i<len;i++){
             mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).sub(at)
             const u=v.dot(along)*1000
             if(u<deepest)deepest=u
             if(u>-32||u<-41)continue
             const X=1000*v.dot(bx),Y=1000*v.dot(by)
             const d=((Math.floor(Math.atan2(Y,X)*6/Math.PI+.5)+12)%12)
             offset[d]=Math.max(offset[d],Math.hypot(X,Y))
          }
          const view=flags.includes('side')?x.clone().multiplyScalar(-sign):flags.includes('front')?v.set(.221*sign,.13,1).clone():normal.clone()
          view.addScaledVector(finger,.39).normalize()
          const focus=at.clone().addScaledVector(finger,.011)
          const eye=focus.clone().addScaledVector(view,.38)
          wristViews.push({sign,k,name:mesh.name,dish,angle,deepest,offset,eye:eye.toArray(),at:focus.toArray()})
       }
       if(k>=5&&k<48&&flags.includes('all')){
          for(let i=1;i<=5;i++){
             r.cooking.selection=i
             paris.still(1/60,true)
             const distance=fit.contact(chopping,chopping.getWorldScale(chopping.position.clone()).x)
             for(const a of wristViews){
                const limb=a.sign<0?actor.right:actor.left
                const mesh=limb.aligned.children.find(q=>q.visible)
                const d=distance(mesh)*1000
                if(d<a.dish){a.selected=i;a.dish=d}
             }
          }
          r.cooking.selection=0
       }
       return wristViews
    },{k,shot,flags})
    data.push(...block)
    if(shot){
       for(const v of block){
          await page.evaluate(v=>{
             paris.run.inspection={eye:v.eye,at:v.at,field:33,hide:true}
             paris.still(1/60,true)
          },v)
          await snap((v.sign<0?'r':'l')+k)
       }
    }
 }
 fs.writeFileSync(dir+'/hands.json',JSON.stringify(data))
 for(const n of new Set(data.map(q=>q.name))){
    const a=data.filter(q=>q.name===n)
    const peak=a.reduce((l,b)=>l.angle>b.angle?l:b)
    const floor=Math.max(...a.map(q=>q.deepest))
    const clash=a.filter(v=>v.dish<=0).map(q=>q.k)
    console.log('board gap',Math.min(...a.map(v=>v.dish)),clash.length?clash[0]+'-'+clash.at(-1):'')
    const lo=Math.min(...a.flatMap(q=>q.offset)),hi=Math.max(...a.flatMap(q=>q.offset))
    console.log(n,peak.sign,peak.k,...[peak.angle,floor,lo,hi].map(d=>+d.toFixed(2)))
    if(flags.includes('strict'))assert.ok(floor< -56&&hi<64&&!clash.length)
 }
},{width:811,height:541})

