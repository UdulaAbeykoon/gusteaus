import * as T from 'three'
import {wrap,closest} from './contact-mesh.mjs'
import {probe} from './course-proof.mjs'
import {base} from '../src/paris/house/layout.js'
import {footPhase} from '../src/hero/gait.js'
import {warmer,maple,trivet} from '../src/paris/house/mise.js'
const items=[]
const fmt=value=>+(1000*value).toFixed(3)
const two=v=>v.toArray().map(f=>+f.toFixed(5))
window.startProp=(kind,x,y,z)=>{
   const label=kind+' '+x.toFixed(3)
   const obj={kind,name:label,x,y,z,parts:[]}
   items.push(obj);window.recording=obj
}
function seated(a,b){
   if(a.kind==='shelf'&&b.kind==='wainscot')return true
   if(a.kind==='shelf'&&(b.kind==='plate'||b.kind==='pan')&&Math.abs(a.y-b.y)<.0005)return true
   if(a.kind==='pan'&&b.kind==='pan'&&a.x===b.x&&a.z===b.z)return true
   if(a.kind==='sink'&&b.kind==='tap'&&a.x===b.x)return true
   if(a.kind==='plate'&&b.kind==='butter'&&Math.abs(a.x-b.x)<.01)return true
   if(a.kind==='plate'&&b.kind==='crescent'&&Math.abs(a.x-b.x)<.01)return true
   return (a.kind==='maple'||a.kind==='trivet')&&b.y>=warmer.h+.026
}
window.layoutCheck=()=>{
   let triangles=0
   for(const a of items){
      if(!a.parts.length)throw Error('Missing '+a.name)
      Object.assign(a,wrap(a.parts));triangles+=a.triangles
   }
   const checks=[]
   for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
      const a=items[i],b=items[j],contact=closest(a,b,32)
      if(!contact)continue
      const supported=seated(a,b)||seated(b,a)
      checks.push({names:a.name+' / '+b.name,...contact,supported,bad:!supported&&contact.mm<.13})
   }
   const sizes=items.map(a=>({name:a.name,origin:[a.x,a.y,a.z],min:two(a.box.min),max:two(a.box.max),
     suspended:['hanging','wainscot','shelf'].includes(a.kind),gap:fmt(a.box.min.y-a.y-(a.y===warmer.h?.0005:0))}))
   return {sizes,triangles,checks}
}
// Measure the support at each vertex in the finished game, independent
// of the lookup function the walk cycle used to place its wrists.
let probeDish
function stepGaps(r,rat,parts,bay=false){
   const a=rat.g.attributes.position.array
   const byLimb={}
   for(const {begin,actor,geometry} of parts){
      let owner=actor.parent
      while(owner.parent&&!owner.name.includes('Paw')&&owner.name!=='Pip')owner=owner.parent
      const parent=owner.name
      const key=parent.includes('Paw')?parent:actor.name==='Continuous tail'?'tail':'chest'
      const row=byLimb[key]??={mm:1e5}
      let gap=row.mm*.001
      for(let j=begin*3,end=j+geometry.attributes.position.count*3;j<end;j+=3){
        const py=a[j+1]
        if(py>gap+(bay?1.015:.9711))continue
        const px=a[j],pz=a[j+2]
        let h=bay?probeDish(px,pz,py-gap):warmer.h+.0005
        if(!bay)for(const b of [maple,trivet])if(Math.abs(px-b.x)<=b.w*.5&&Math.abs(pz-b.z)<=b.d*.5)h=warmer.h+b.h
        if(py-h<gap){
           gap=py-h;row.mm=fmt(gap);row.xyz=[fmt(px),fmt(py),fmt(pz)];row.mesh=actor.name
           row.floor=fmt(h)
        }
      }
      if(key.includes('Paw'))row.down=footPhase(r.pace,r.stride,key.startsWith('Front'),key.endsWith('R')?1:-1,true).contact
   }
   return byLimb
}
window.walkCheck=([hz,mode,rest,bay])=>{
   const {run:r,engine:e}=paris
   const trolley=mode==='trolley',study=trolley||mode==='scent'
   r.warp(trolley?'serviceCart':'windowSide');r.clock=0
   if(trolley)r.step(1/hz,{})
   paris.still(1/hz,true)
   const {root}=e.subject(),parts=[]
   if(bay)probeDish??=probe(root)
   root.traverseVisible(o=>{
      if(!o.isMesh||o.geometry.isInstancedBufferGeometry||o.name.startsWith('Groom')||o.material.name==='Whisker'||o.isInstancedMesh)return
      if(o.geometry.attributes.position)parts.push({geometry:o.geometry,actor:o})
   })
   const tail=[]
   const rat=wrap(parts),rows=[],clearance=[],minima=new Map()
   const props=items.filter(o=>!['maple','trivet','sink'].includes(o.kind))
   let frames=0,taste=0
   for(let i=1;i<=hz*(study?(trolley?2.84:2.38):rest?36:9)&&r.pos.x<(bay?-5.28:rest?5.987:-2.633);i++){
      if(trolley&&i===1)r.jump()
      const leap=trolley&&i<=Math.round(22*hz/60)
      const action=study?{z:+leap,vault:leap,sniff:!trolley||i>=Math.round(40*hz/60)}:{z:1,sprint:mode==='sprint',walk:mode==='slow'}
      r.step(1/hz,action);paris.still(1/hz)
      taste=Math.max(taste,r.taste||0)
      if(!bay&&r.pos.x<(rest?-2.697:-5.632))continue
      frames++
      if(bay){
        const points=e.tail().map(a=>new T.Vector3().fromArray(a)),root=points[0].clone()
        const qs=points.map(a=>a.sub(root))
        const diffs=qs.slice(1).map((a,i)=>a.clone().sub(qs[i]))
        const bend=Math.max(...diffs.slice(1).map((a,i)=>a.angleTo(diffs[i])))*180/Math.PI
        const error=Math.max(...diffs.map(a=>Math.abs(a.length()-.198625/26)))
        tail.push({i,bend:+bend.toFixed(2),error,points:qs.map(two)})
      }
      rat.update()
      if(bay?r.ground&&r.pos.z< -5.812:r.pos.x> -5.205)clearance.push({i,ground:r.ground,speed:r.speed,step:[r.pos.x,r.pos.y,r.pos.z].map(f=>+f.toFixed(5)),stand:r.stand,pace:r.pace,bend:r.bend,gaps:stepGaps(r,rat,parts,bay)})
      for(const item of props){
         const c=closest(item,rat,27)
         if(!c)continue
         const near={i,step:[r.pos.x,r.pos.y-base,r.pos.z],name:item.name,...c,mesh:rat.partAt(c.face).actor.name}
         rows.push(near)
         if(!minima.has(item)||minima.get(item).mm>c.mm)minima.set(item,near)
      }
   }
   return {mode,taste,tail,end:r.pos.x,frames,clearance,triangles:rat.triangles,parts:parts.map(p=>p.actor.name),close:Array.from(minima.values()).sort((a,b)=>a.mm-b.mm),rows}
}
