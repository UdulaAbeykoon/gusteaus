import {wrap} from './contact-mesh.mjs'
import {Matrix4} from 'three'
const matrix=new Matrix4()
function box(root,filter=()=>true){
 const parts=[]
 root.traverse(o=>{
   if(!o.isMesh||!filter(o)||o.name.startsWith('Groom '))return
   parts.push({actor:o,geometry:o.geometry})
 })
 return wrap(parts)
}
// The rotated crossbar, the two supports and the pastry decorations are
// not height fields. Test the skinned limbs against the drawn triangles.
export function probe(e,bodies){
 const {waiter}=e.guestPose()
 const {tray,lid,pastry}=waiter.setting
 const o=Object.fromEntries(bodies.map(b=>[b.name,box(b)]))
 const targets={silver:box(tray,a=>a.parent===tray),dessert:box(pastry),cover:box(lid),
    glove:box(waiter.rig.arms[0].hand.children[0])}
 return ()=>{
   const hits=[]
   for(const t of Object.values(targets))t.update()
   for(const [id,b] of Object.entries(o)){
      b.update()
      for(const [part,target] of Object.entries(targets)){
         if(part==='dessert'&&!pastry.visible||!b.box.intersectsBox(target.box))continue
         if(target.tree.intersectsGeometry(b.g,matrix)){
            const a={},q={}
            target.tree.closestPointToGeometry(b.g,matrix,a,q,.0000001,.001)
            hits.push([id,part,...a.point.toArray().map(x=>Math.round(x*10000)/10)])
         }
      }
   }
   return hits
 }
}
