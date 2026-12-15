// Opt-in instrumentation for the offline test page. Count transformed triangles
// in the main view, local mirror pass and light frustum independently.
import * as T from 'three'
export function costTrace(scene,cam){
 const weighted={}
 const clear=()=>{ for(const k in weighted)delete weighted[k] }
 scene.traverse(o=>{
    if(!o.geometry)return
    let root=o
    while(root.parent&&root.parent!==scene)root=root.parent
    const name=root.name||root.type
    const g=o.geometry,id=name+' '+g.type+' #'+g.id+(o.isInstancedMesh?' n'+o.count:'')
    const record=stage=>{
       const n=o.isInstancedMesh?o.count:g.isInstancedBufferGeometry?g.instanceCount:1
       const t=n*(g.index?g.index.count:g.attributes.position.count)/3
       const k=stage+' '+name
       if(!weighted[k])weighted[k]={total:0,items:{}}
       weighted[k].total+=t;weighted[k].items[id]=(weighted[k].items[id]||0)+t
    }
    const render=o.onBeforeRender,shadow=o.onBeforeShadow
    o.onBeforeRender=function(...args){render.apply(this,args);record(args[2]===cam?'frame':'reflection')}
    o.onBeforeShadow=function(...args){shadow.apply(this,args);record('shadow')}
 })
 function pick(x,y){
   const ray=new T.Raycaster()
   ray.setFromCamera({x:2*x-1,y:1-y*2},cam)
   const hits=[]
   scene.traverseVisible(o=>{
      if(!o.isMesh||o.geometry.isInstancedBufferGeometry||o.material.transparent||!o.material.depthWrite)return
      let root=o
      while(root.parent&&root.parent!==scene)root=root.parent
      if(root.name==='Pip')return
      ray.intersectObject(o,false,hits)
   })
   return hits.slice(0,4).map(({object:o,distance,point,instanceId})=>{
      const m=new T.Matrix4()
      if(instanceId!==undefined)o.getMatrixAt(instanceId,m)
      m.premultiply(o.matrixWorld)
      const mat=o.material
      return {name:o.name||o.parent.name,id:o.id,geometry:o.geometry.type,instanceId,
       center:new T.Vector3().setFromMatrixPosition(m).toArray(),size:new T.Vector3().setFromMatrixScale(m).toArray(),
       color:mat.color?.getHexString(),material:mat.name||mat.type,point:point.toArray(),distance}
   })
 }
 return {clear,pick,report:()=>Object.fromEntries(Object.keys(weighted).map(key=>{
    const cell=weighted[key]
    return [key,{K:Math.round(cell.total/1000),top:Object.entries(cell.items).sort((a,b)=>b[1]-a[1]).slice(0,7).map(([k,t])=>[k,Math.round(t/1000)])}]
 }))}
}

// Project the live rig into a private binary buffer for lens tests. This measures
// the mesh and groom before the post effects, ignoring scenery and occlusion.
// It is only allocated on demand by the local test harness.
export function subjectMeter(renderer,cam,actor){
 const scene=new T.Scene(),height=902,width=514
 const matte=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,toneMapped:false})
 const target=new T.WebGLRenderTarget(width,height)
 const pixels=new Uint8Array(4*width*height)
 const pairs=[]
 scene.background=new T.Color(0)
 actor.traverseVisible(obj=>{
    if(!obj.isMesh||obj.material.name==='Whisker'||obj.userData.down)return
    let material=matte
    if(obj.name==='Coat'||obj.name.startsWith('Groom ')){
       // Reuse the same vertex displacement for the wind, footfall
       // compression and belly twist. Only the fragment colour is flat.
       material=matte.clone()
       material.customProgramCacheKey=()=>obj.material.customProgramCacheKey()+'-coverage'
       material.onBeforeCompile=(shader,gpu)=>{
          const fragment=shader.fragmentShader
          obj.material.onBeforeCompile(shader,gpu)
          shader.fragmentShader=fragment
       }
    }
    const proxy=new T.Mesh(obj.geometry,material)
    proxy.matrixAutoUpdate=false
    scene.add(proxy);pairs.push([proxy,obj])
 })
 return (outline=false)=>{
   for(const [proxy,mesh] of pairs){
     proxy.matrix.copy(mesh.matrixWorld);proxy.matrixWorldNeedsUpdate=true
   }
   const previous=renderer.getRenderTarget(),auto=renderer.autoClear
   renderer.autoClear=true;renderer.setRenderTarget(target)
   renderer.render(scene,cam)
   renderer.readRenderTargetPixels(target,0,0,width,height,pixels)
   renderer.setRenderTarget(previous);renderer.autoClear=auto
   let n=0,x=0,y=0,l=width,r=0,t=height,b=0
   for(let i=0;i<pixels.length;i+=4){
      if(pixels[i]<128)continue
      const u=i/4%width,v=height-1-(i/4/width|0)
      x+=u;y+=v;n++
      if(u<l)l=u
      if(u>r)r=u
      if(v<t)t=v
      if(v>b)b=v
   }
   const metrics={area:n*100/width/height,x:x/n/width,y:y/n/height,bounds:[l,t,r,b],fov:cam.fov}
   if(outline){
      const spans=[]
      for(let v=t;v<=b;v++){
        let start=-1
        for(let u=l;u<=r+1;u++){
           const bit=u<=r&&pixels[4*((height-1-v)*width+u)]>=128
           if(bit&&start<0)start=u
           if(!bit&&start>=0){spans.push(v*width+start,u-start);start=-1}
        }
      }
      metrics.spans=spans
   }
   return metrics
 }
}
