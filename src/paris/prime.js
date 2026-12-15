import {WebGLRenderTarget,HalfFloatType} from 'three'

// Issue the environment shaders early. On drivers with parallel
// linking the GPU can work while the CPU assembles the actors and guests.
export function primeProbes(renderer,scene,cam){
 if(!renderer.extensions.has('KHR_parallel_shader_compile'))return
 const previous=renderer.getRenderTarget()
 const target=new WebGLRenderTarget(1,1)
 try{
    renderer.setRenderTarget(target)
    renderer.compile(scene,cam)
 }finally{
    renderer.setRenderTarget(previous)
    target.dispose()
 }
}

// Come round the corner at speed and the room, actors and decorations are
// visible in the same frame. Issue the shader links and upload the maps while
// the loading screen is still up, including the hidden levels of detail.
// The renderer must see the same output colour space as the real lens.
export async function prime(renderer,scene,cam,progress){
 const buffer=renderer.extensions.has('EXT_color_buffer_float')?new WebGLRenderTarget(8,8,{type:HalfFloatType}):null
 const previous=renderer.getRenderTarget()
 let shaders
 try{
   renderer.setRenderTarget(buffer)
   shaders=renderer.compileAsync(scene,cam)
 }finally{
   renderer.setRenderTarget(previous)
   buffer?.dispose()
 }
 const allocated=new Set()
 scene.traverse(obj=>{
   const m=obj.material
   if(!m)return
   for(const slot of ['map','normalMap','roughnessMap','metalnessMap','alphaMap','emissiveMap','aoMap']){
      const tex=m[slot]
      if(tex?.isTexture&&!tex.isRenderTargetTexture&&tex.image)allocated.add(tex)
   }
 })
 progress(89)
 let tick=performance.now(),i=0
 for(const tex of allocated){
    renderer.initTexture(tex);i++
    if(performance.now()-tick>=24){
       progress(89+Math.floor(i/allocated.size*5))
       await new Promise(ok=>requestAnimationFrame(ok))
       tick=performance.now()
    }
 }
 await shaders
 progress(94)
 prepareGeometry(renderer,scene,cam)
 progress(95)
}


// compileAsync links programs but does not allocate vertex arrays,
// skinning textures or the device buffers for geometry first seen from
// a different district. Issue one primitive from each batch on a small
// target. The real transforms and visibility are restored before play.
function prepareGeometry(renderer,scene,cam){
 const old=renderer.getRenderTarget(),float=renderer.extensions.has('EXT_color_buffer_float')
 const target=new WebGLRenderTarget(8,8,float?{type:HalfFloatType,samples:2}:undefined)
 const geometry=new Map(),objects=[]
 const shadow=renderer.shadowMap,auto=shadow.autoUpdate,requested=shadow.needsUpdate
 try{
    // Allocate the depth comparison sampler before materials use it.
    shadow.needsUpdate=true
    scene.traverse(o=>{
       if(o.isLight)return
       objects.push([o,o.visible,o.frustumCulled,o.count,o.boundingSphere])
       o.visible=!o.isReflector
       if(!o.geometry||!o.visible)return
       o.frustumCulled=false
       if(o.isInstancedMesh){
          // Sorting can cache bounds even with frustumCulled=false.
          // Never let the one-instance draw define a full batch's sphere.
          if(!o.boundingSphere&&o.count)o.computeBoundingSphere()
          o.count=Math.min(1,o.instanceMatrix.count)
       }
       const g=o.geometry
       if(!geometry.has(g)){
          geometry.set(g,[g.drawRange.count,g.instanceCount])
          g.drawRange.count=Math.min(3,g.drawRange.count)
          if(g.isInstancedBufferGeometry)g.instanceCount=Math.min(1,g.instanceCount)
       }
    })
    renderer.setRenderTarget(target)
    renderer.render(scene,cam)
 }finally{
    renderer.setRenderTarget(old)
    for(const [g,[count,n]] of geometry){
       g.drawRange.count=count
       if(g.isInstancedBufferGeometry)g.instanceCount=n
    }
    for(const [o,visible,cull,n,sphere] of objects){
       o.visible=visible;o.frustumCulled=cull
       if(o.isInstancedMesh){o.count=n;if(!n)o.boundingSphere=sphere}
    }
    shadow.autoUpdate=auto;shadow.needsUpdate=requested
    target.dispose()
 }
}

