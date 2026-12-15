import * as T from 'three'
import {checksLens} from './bons.js'
import {cellar} from '../cuisine/cellar.js'
import {gutterTurn} from '../track.js'
import {mirror} from './miroir.js'
import {workshop} from './workshop.js'
import {draughtScreens} from './casement.js'
import {elevator} from './elevator.js'
import {facade} from './facade.js'
import {shell} from './shell.js'
import {salon} from './salon.js'
import {prep} from './prep.js'
import {base,pass,depth,east,west} from './layout.js'
export function restaurant(scene,materials,copper,scans){
 const exterior=workshop(scene,materials,'Gusteau’s')
 const kitchen=workshop(scene,materials,'Cuisine')
 const dining=workshop(scene,materials,'Salle à manger')
 const tick=shell(exterior,scans)
 const glass=mirror(exterior,scans)
 const dishAt=prep(kitchen,copper)
 salon(dining)
 const front=facade(scene,materials,scans)
 const car=elevator(scene,materials),panels=draughtScreens(scene,materials)
 const main=exterior.close(),cook=kitchen.close(),serve=dining.close()
 const tables=cellar(kitchen)
 const outside=scene.environment
 const probes={}
 // Photograph the actual lit set into separate HDR reflection probes at load.
 // Roughness uses the PMREM mip chain. Moving subjects also have planar reflections.
 function bake(renderer){
   const map=new T.WebGLCubeRenderTarget(256,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
   const eye=new T.CubeCamera(.047,58,map)
   const pmrem=new T.PMREMGenerator(renderer)
   for(const [name,x,y,z] of [['kitchen',.207,1.412,1.353],['sill',-5.972,1.219,-6.329],['pans',-3.156,1.541,-6.053],['dining',-17.923,1.632,.327]]){
      kitchen.group.visible=name!=='dining'
      dining.group.visible=name==='dining'
      eye.position.set(x,base+y,z)
      eye.update(renderer,scene)
      probes[name]=pmrem.fromCubemap(map.texture)
   }
   // The small pans face the pastry ledge across a cold window. Their
   // reflection comes from this recess, never the middle of the kitchen.
   materials.lowCopper.envMap=probes.sill.texture;materials.lowCopper.needsUpdate=true
   materials.spinning.envMap=probes.pans.texture;materials.spinning.needsUpdate=true
   // Capture the street and its warm shop windows in the curved copper.
   // The reflecting surfaces themselves stay out of the environment map.
   kitchen.group.visible=false;dining.group.visible=false
   const hidden=[],metals=new Set()
   scene.traverseVisible(o=>{
      if(!o.material?.userData?.localProbe)return
      hidden.push(o);metals.add(o.material);o.visible=false
   })
   const streetEye=new T.CubeCamera(.034,1041,map)
   for(const [name,y,z] of [['passage',20.787,42.385],['roofs',23.463,59.419]]){
      streetEye.position.set(gutterTurn(z),y,z)
      streetEye.update(renderer,scene)
      probes[name]=pmrem.fromCubemap(map.texture)
      for(const m of metals)if(m.userData.localProbe===name){
        m.envMap=probes[name].texture;m.needsUpdate=true
      }
   }
   for(const o of hidden)o.visible=true
   pmrem.dispose();map.dispose()
 }
 const focus=new T.Vector3()
 function update(p,room,t,night,cam,r){
   materials.time.value=t
   glass.update(night)
   car(r);panels(p,cam.position,r,night)
   const indoor=!!room
   const close=p.y>9.67&&p.y<31.7&&Math.abs(p.z)<26&&p.x>west-17&&p.x<east+17
   cam.getWorldDirection(focus)
   const dx=pass-cam.position.x,dz=-cam.position.z,dist=Math.hypot(dx,dz)
   const visible=Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect)+Math.atan2(1.711,dist)+.177
   const doorway=dist<3.1||Math.abs(focus.y)>.61||(focus.x*dx+focus.z*dz)>Math.cos(visible)*dist*Math.hypot(focus.x,focus.z)
   kitchen.group.visible=close&&(room!=='dining'||doorway)
   dining.group.visible=close&&(room!=='kitchen'||doorway)
   main(p,night);front(p,night)
   if(kitchen.group.visible){cook(p,1);tick(t);tables(r);if(r.interaction)kitchen.bites(r.interaction.bites)}
   if(dining.group.visible){
      serve(p,1)
      if(r.interaction)dining.tidying(r.interaction)
   }
   scene.environment=(indoor?probes[room]||probes.dining:null)?.texture||outside
   scene.environmentIntensity=indoor?(room==='kitchen'?.73:.872):.475
 }
 return {update,bake,glass,dishAt,pieces:kitchen.pieces,checks:checksLens(kitchen.checkRail),glaze:kitchen.glaze,get kitchenVisible(){return kitchen.group.visible},get diningVisible(){return dining.group.visible}}
}
