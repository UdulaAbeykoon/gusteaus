import {Vector3} from 'three'
// In model units. The pelvis rises in an arc over the folded hocks.
export const uprightPitch=1.419
export const pelvisY=stand=>.445+.327*stand+.082*Math.sin(Math.PI*stand)
function band(x,lo,hi){
 const u=Math.max(0,Math.min(1,(x-lo)/(hi-lo)))
 return u*u*(3-2*u)
}
// Same displacement as bendBody in groom.js, for collision probes.
export function deformRibs(point,waist,lean,haunch){
 const u=band(point.z,-.336,.54)
 point.x+=waist.x*(u-.327)*Math.sin(u*2.44)
 if(lean.x||lean.y){
    const rib=band(-point.z,-.128,.434),sternum=band(-point.y,-.093,.25)
    point.x-=lean.x*(.052-.009*u)+lean.y*(.009+.046*Math.pow(rib,1.28))
    point.y-=lean.y*(.049*sternum+.021)*rib
    point.x*=1+.083*lean.y*rib
    point.z+=.041*lean.x*sternum*(1-rib)
    point.z-=.067*lean.y*band(point.z,.11,.61)
 }
 point.y+=waist.y*Math.sin(3.14159*u)-waist.z*.046*point.y
 point.z+=(point.z-.19)*waist.z*.077
 point.x*=(1+u*waist.w)*(1+.44*u*waist.w)
 point.y*=1+u*waist.w
 if(haunch&&(haunch.x||haunch.y)){
    const s=point.x<0?-1:1
    const r=((point.x-.251*s)*5.68182)**2+((point.y+.031)*2.7933)**2+((point.z-.395)*2.68817)**2
    const w=(1-band(r,.02,1.275))*(s<0?haunch.x:haunch.y)
    point.x+=s*.018*w;point.y-=.061*w;point.z+=.071*w
 }
 return point
}

// Compress the longest guard hairs at the changing contact patch. Each
// supporting plane is expressed in trunk space, from all fours to standing.
// Compute this once when grooming, including a margin for breathing.
const ground=Array.from({length:21},(_,i)=>{
 const u=i/20,p=u*uprightPitch
 return {y:Math.cos(p),z:-Math.sin(p),h:pelvisY(u)-.014}
})
export function combAgainstGround(p,q){
 if(q.z<.06&&q.y>-.278)return
 let f=1
 for(const plane of ground){
   const {y,z,h}=plane
   const tip=y*q.y+z*q.z+h
   if(tip>=.009)continue
   const root=y*p.y+z*p.z+h
   if(root<=tip)continue
   // A narrow soft shoulder avoids a cut-glass edge at the silhouette.
   const contact=Math.max(0,tip+.009)
   const end=contact*contact/ .036
   f=Math.min(f,Math.max(0,(root-end)/(root-tip)))
 }
 if(f<1)q.lerp(p,1-f)
}

// The trough curves in two directions. A plane under the middle of the
// rib cage misses contacts at the nose or the wide part of the haunch.
// Find the minimum lift before placing the independently articulated limbs.
export function streamSupport(root,parts){
 const point=new Vector3()
 const sensors=[parts.Nose,parts.Coat,parts.Chin,parts.Cheeks].map(o=>{
    const a=o.geometry.attributes.position
    const ids=[]
    for(let i=0;i<a.count;i+=o===parts.Coat?9:o===parts.Chin?3:17){
       if(a.getY(i)<.081)ids.push(i)
    }
    return {o,a,ids}
 })
 return p=>{
    root.updateMatrixWorld(true)
    let lift=0
    for(const {o,a,ids} of sensors){
       const w=o.userData.waist
       const sole=o===parts.Nose?.00342:.00127
       for(const i of ids){
          point.fromBufferAttribute(a,i)
          if(w)deformRibs(point,w,o.userData.lean,o.userData.haunch)
          point.applyMatrix4(o.matrixWorld)
          const h=p.surfaceAt(point.x,point.z)
          if(Number.isFinite(h))lift=Math.max(lift,h+sole-point.y)
       }
    }
    root.position.y+=Math.min(p.soft?.054:.032,lift)
 }
}

