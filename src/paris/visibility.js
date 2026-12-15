import * as T from 'three'
import {pass} from './house/layout.js'
import {apertures} from './apertures.js'
// One instanced draw often spans an entire neighbourhood. Cull groups of
// neighbouring transforms together, then compact the surviving rows in place.
// The light frustum and reflection camera share the same instance lists.
const matrix=new T.Matrix4(),eye=new T.Vector3(),circle=new T.Sphere()
// Reflection cameras are right-handed. Reflecting the world instead of the
// camera negates the horizontal projection offset. The other four side planes
// and the near/far clips are taken directly from the real camera.
function viewPair(cam){
 const direct=new T.Frustum(),reflection=new T.Frustum()
 const m=new T.Matrix4(),normal=new T.Vector3()
 function update(mirror){
    direct.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    if(!mirror)return
    m.copy(cam.projectionMatrix)
    m.elements[8]*=-1
    if(mirror.userData?.mirrorCrop)m.premultiply(mirror.userData.mirrorCrop)
    reflection.setFromProjectionMatrix(m.multiply(cam.matrixWorldInverse))
    normal.set(0,0,1).applyQuaternion(mirror.quaternion)
    const offset=normal.dot(mirror.position)
    for(const plane of reflection.planes){
       plane.constant+=2*offset*normal.dot(plane.normal)
       plane.normal.reflect(normal)
    }
    // An oblique near plane through the polished surface rejects what
    // lies under the table or below the tiles.
    reflection.planes[5].set(normal,-offset+.032)
 }
 return {direct,reflection,update}
}
// Within large material batches, the same china, baskets and copperware
// can occur at opposite ends of a worktop. Keep the original row order
// and skip only the shapes that cannot reach the lens, mirror or shadow.
function compact(b,origin,colors,n,set){
 if(b.rows){
    for(const row of b.rows)if(row.passes){
       origin.set(row.mat,n*16);colors.set(row.color,n*3);n++
       if(row.passes&1)set.draw=n
       if(row.passes&2)set.reflected=n
       if(row.passes&4)set.near=n
    }
 }else{
    origin.set(b.mats,n*16);colors.set(b.rgb,n*3);n+=b.size
 }
 return n
}
export function visibility(scene,cam,moon){
 const singles=[],datasets=[],views=viewPair(cam),windows=apertures()
 cam.layers.enable(1)
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
   if(!o.geometry||!o.parent)return
   const whole=o=>{
      if(o.userData.marquise||o.isInstancedMesh&&!o.count||!o.frustumCulled||o.geometry.isInstancedBufferGeometry||o.isSkinnedMesh||o.material?.isShaderMaterial)return
      const target=o.isInstancedMesh?o:o.geometry
      if(!target.boundingSphere)target.computeBoundingSphere()
      if(!(target.boundingSphere?.radius>0))return
      singles.push({o,sphere:target.boundingSphere.clone().applyMatrix4(o.matrixWorld),mask:o.layers.mask})
   }
   if(!o.isInstancedMesh||o.parent.name==='Tour Eiffel'||!o.userData.architecture||!o.instanceColor){
      if(['Paris','Quais','Boulevards','Saint-Martin','Tour Eiffel','Sacré-Cœur'].includes(o.parent.name))whole(o)
      return
   }
   const group=o.parent.name,park=group==='Jardins',residential=group==='Boulevards',city=group==='Paris'||group==='Quais'||group==='Saint-Martin'||group==='Platanes'||residential||park,outside=group==='Façade'
   const geometry=o.geometry
   // Submit the opaque shell before the surrounding city. Fragments
   // hidden behind marble, tiles and plaster can fail the early depth test.
   if(!o.material.transparent&&(group==='Cuisine'||group==='Salle à manger'))o.renderOrder=-7
   if(!geometry.boundingSphere)geometry.computeBoundingSphere()
   const origin=o.instanceMatrix.array,colors=o.instanceColor.array
   const cast=o.castShadow
   const cost=geometry.index?.count||geometry.attributes.position.count
   const short=o.count<5
   // A single tiny fastener is cheaper to draw than to check on the CPU.
   // Use per-instance tests only for detailed, opaque kitchen meshes.
   const fine=group==='Cuisine'&&!o.material.transparent&&o.count>1&&cost>3860&&o.count*cost>19000
   if((short&&!fine)||o.count*cost<763){
      if(city||outside)o.castShadow=false
      if(city||outside||group==='Sacré-Cœur')whole(o)
      return
   }
   const car=!!o.geometry.userData.voiture,plant=o.geometry.userData.plant
   const bucket=new Map(),span=city?(car?9:plant?14:residential?35:24):outside?5.37:1.23
   let maxRadius=0
   for(let i=0;i<o.count;i++){
      matrix.fromArray(origin,i*16).premultiply(o.matrixWorld)
      circle.copy(geometry.boundingSphere).applyMatrix4(matrix)
      const {x,y,z}=circle.center,r=circle.radius
      maxRadius=Math.max(maxRadius,r)
      // Bound the nearby rooftops more tightly. From the restaurant
      // only small pieces of this neighbourhood show through the glass.
      const local=city&&!o.material.isMeshBasicMaterial&&Math.abs(x+7)<43&&Math.abs(z)<49
      const delta=local?4.83:span
      const id=short?0:(local?1073741824:0)+Math.floor(x/delta)+Math.floor(z/delta)*1024+Math.floor(y/delta)*1048576
      if(!bucket.has(id))bucket.set(id,{indices:[],bounds:new T.Sphere(circle.center.clone(),r),r:0})
      const b=bucket.get(id);b.bounds.union(circle);b.indices.push(i);b.r=Math.max(b.r,r)
   }
   const items=[],moving=o.userData.props?new Map():null
   for(const b of bucket.values()){
      const {x,y,z}=b.bounds.center
      const mats=new Float32Array(b.indices.length*16),rgb=new Float32Array(b.indices.length*3)
      const rows=fine?[]:null
      for(const [i,j] of b.indices.entries()){
         mats.set(origin.subarray(j*16,j*16+16),i*16)
         rgb.set(colors.subarray(j*3,j*3+3),i*3)
         if(moving&&o.userData.props.has(j))moving.set(j,{index:i,bucket:items.length})
         if(rows){
            matrix.fromArray(origin,j*16).premultiply(o.matrixWorld)
            const sphere=geometry.boundingSphere.clone().applyMatrix4(matrix)
            rows.push({sphere,passes:1,mat:mats.subarray(i*16,i*16+16),color:rgb.subarray(i*3,i*3+3)})
         }
      }
      items.push({rows,x,y,z,r:b.bounds.radius,max:b.r,size:b.indices.length,mats,rgb,bounds:b.bounds,active:true,shadow:false,reflected:false})
   }
   o.instanceMatrix.setUsage(T.DynamicDrawUsage)
   o.instanceColor.setUsage(T.DynamicDrawUsage)
   if(!short&&((city||outside)&&maxRadius<.871||maxRadius<.178||group==='Salle à manger'&&maxRadius<.326))o.layers.set(1)
   // Keep shadow casters in the first rows. The colour and depth passes
   // then share one buffer upload, even while the light follows the rat.
   const set={o,origin,colors,items,cast,short,city,outside,group,car,residential,park,plant,near:0,fine,draw:o.count,reflected:o.count,total:o.count,layer:o.layers.mask}
   if(moving){
      // The GPU rows are compacted for each pass. Retain stable source
      // indices so a falling prop cannot overwrite an unrelated instance.
      o.userData.movePart=(id,next)=>{
         const {index,bucket}=moving.get(id),b=items[bucket]
         next.toArray(b.mats,16*index)
         matrix.multiplyMatrices(o.matrixWorld,next)
         circle.copy(geometry.boundingSphere).applyMatrix4(matrix)
         if(b.rows)b.rows[index].sphere.copy(circle)
         b.bounds.union(circle)
         b.x=b.bounds.center.x;b.y=b.bounds.center.y;b.z=b.bounds.center.z;b.r=b.bounds.radius
         set.dirty=true
      }
   }
   datasets.push(set)
   if(fine||set.layer&1){
     o.onBeforeRender=(_renderer,_scene,camera)=>{
        if(cam!==camera)o.count=set.reflected
        else if(fine)o.count=Math.min(o.count,set.draw)
     }
     o.onAfterRender=()=>{o.count=set.total}
   }
   if(cast){
     o.onBeforeShadow=()=>{o.count=set.near}
     o.onAfterShadow=()=>{o.count=set.total}
   }
 })
 const dir=new T.Vector3()
 return (p,room,probe=false,mirror=null,twoMirrors=false)=>{
   if(probe)eye.copy(p);else cam.getWorldPosition(eye)
   cam.getWorldDirection(dir)
   const horizontal=Math.hypot(dir.x,dir.z),dx=dir.x/(horizontal||1),dz=dir.z/(horizontal||1)
   const theta=Math.min(1.557,Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect/Math.max(.062,horizontal))+.146+Math.abs(dir.y)*.233)
   const sin=Math.sin(theta),cos=Math.cos(theta)
   const lookingUp=horizontal<.627
   const culling=!probe&&!twoMirrors
   if(culling)views.update(mirror)
   const doors=culling&&windows.prepare(room,views,eye,mirror)
   for(const {o,sphere,mask} of singles){
      o.layers.mask=mask
      if(!doors||!o.visible||!o.parent.visible)continue
      const dist=eye.distanceTo(sphere.center)
      circle.copy(sphere);circle.radius+=.07+.005*dist
      if(dist<circle.radius+1.494)continue
      const reflected=mirror&&(mask&1)&&views.reflection.intersectsSphere(circle)&&windows.reflected(circle)&&windows.onSurface(circle)
      if(reflected)continue
      o.layers.mask=views.direct.intersectsSphere(circle)&&windows.through(circle)?2:0
   }
   moon.updateMatrixWorld()
   moon.target.updateMatrixWorld()
   moon.shadow.updateMatrices(moon)
   const shadow=moon.shadow.getFrustum()
   for(const set of datasets){
      const {o,items,origin,colors,city,outside,cast,car}=set
      if(!o.visible||!o.parent.visible)continue
      let changed=set.dirty||false,nearLight=false
      set.dirty=false
      // From the kitchen, the dining room is visible only through the
      // service doors. Preserve the whole door surround and anything
      // that can cross the threshold, including moving furniture.
      const salon=doors&&room==='kitchen'&&eye.x>pass+.73&&set.group==='Salle à manger'
      const casts=cast&&!probe&&(!room||(!city&&!outside))
      const reflect=!!(set.layer&1)&&(!culling||!!mirror)
      for(const b of items){
         const x=b.x-eye.x,z=b.z-eye.z,y=b.y-eye.y,r=b.r
         const d2=x*x+z*z+y*y
         const inShadow=cast&&(set.short||d2<(r+(room?1.93:4.609))**2)
         if(inShadow)nearLight=true
         const horizon=probe||lookingUp||Math.abs(dx*z-dz*x)*cos-(dx*x+dz*z)*sin<=r+.162
         let active=set.short||inShadow||horizon
         if(active&&probe&&city&&d2>(r+(car?28:91))**2)active=false
         if(active&&(city||outside)){
            if(set.plant&&set.group==='Platanes'){
              const mode=d2<(r+32)**2?'planeClose':d2<(r+95)**2?'planeMid':'planeFar'
              if(mode!==set.plant||d2>(r+487)**2)active=false
            }else if(set.plant){
              const near=d2<(r+58)**2
              if(set.plant==='close'?!near:near||d2>(r+537)**2)active=false
            }else if(d2>(r+(car?54:set.residential?128:set.park?148:city?284:311))**2)active=false
            if(room&&b.y+r<14.38&&Math.abs(p.z)<6.418)active=false
            if(!inShadow&&d2>(r+b.max*(room?167:251)+2.18)**2)active=false
         }
         if(active&&!probe&&!set.short&&!inShadow&&!city&&!outside&&d2>(r+b.max*353+1.14)**2)active=false
         const lit=casts&&active&&shadow.intersectsSphere(b.bounds)
         let reflected=active&&reflect
         if(active&&culling&&!lit){
           // Wide enough for the full temporal jitter pattern and wind.
           circle.copy(b.bounds);circle.radius+=.029+.006*Math.sqrt(d2)
           const through=doors&&(city||outside||set.group==='Sacré-Cœur')&&!inShadow
           const across=salon&&b.x+circle.radius<pass-.184
           if(reflected)reflected=views.reflection.intersectsSphere(circle)&&(!through||windows.reflected(circle))&&(!doors||windows.onSurface(circle))&&(!across||windows.imageDoor(circle))
           active=reflected||views.direct.intersectsSphere(circle)&&(!through||windows.through(circle))&&(!across||windows.door(circle))
         }
         if(b.rows&&active){
           const pad=.029+.006*Math.sqrt(d2)
           const keep=!culling||room!=='kitchen'
           for(const row of b.rows){
              circle.copy(row.sphere);circle.radius+=pad
              const passes=(keep||views.direct.intersectsSphere(circle)?1:0)|
                 (reflected&&(keep||views.reflection.intersectsSphere(circle))?2:0)|
                 (lit&&(keep||shadow.intersectsSphere(circle))?4:0)
              if(passes!==row.passes){row.passes=passes;changed=true}
           }
         }
         if(active!==b.active||lit!==b.shadow||reflected!==b.reflected){
           changed=true;b.active=active;b.shadow=lit;b.reflected=reflected
         }
      }
      if(!changed){o.castShadow=nearLight&&set.near>0;continue}
      let n=0
      // Each pass needs only the prefix ending at its last contributing
      // row. A mirror-only model can remain behind the last visible one.
      set.near=set.reflected=set.draw=0
      if(casts)for(const b of items)if(b.shadow){
        n=compact(b,origin,colors,n,set)
      }
      if(!set.fine)set.near=n
      o.castShadow=nearLight&&set.near>0
      if(reflect)for(const b of items)if(b.reflected&&!b.shadow){
        n=compact(b,origin,colors,n,set)
      }
      if(!set.fine)set.reflected=n
      o.layers.mask=!set.reflected&&set.layer===1?2:set.layer
      for(const b of items)if(b.active&&!b.shadow&&!b.reflected){
        n=compact(b,origin,colors,n,set)
      }
      o.count=set.total=n
      if(!n){o.layers.mask=0;continue}
      o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,n*16);o.instanceMatrix.needsUpdate=true
      o.instanceColor.clearUpdateRanges();o.instanceColor.addUpdateRange(0,n*3);o.instanceColor.needsUpdate=true
   }
 }
}
