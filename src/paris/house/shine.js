import {Matrix4,Vector4} from 'three'
// Only the part of the planar image visible through the polished work
// surface can contribute to the final frame. Intersect the actual rectangle
// with all six homogeneous clip planes before the perspective divide.
// A sphere around a four-metre bench still intersects a facial close-up.
const side=new Float64Array([1,1,1.008,1.008,1.008,1.008])
const axes=['z','z','x','x','y','y']
const pool=()=>Array.from({length:12},()=>new Vector4())
function trim(from,to,count,i){
 const sign=i%2===0?1:-1,key=axes[i],guard=side[i]
 let n=0,a=from[count-1],u=guard*a.w+sign*a[key]
 for(let j=0;j<count;j++){
    const b=from[j],v=guard*b.w+sign*b[key]
    if((u>=0)!==(v>=0))to[n++].lerpVectors(a,b,u/(u-v))
    if(v>=0)to[n++].copy(b)
    a=b;u=v
 }
 return n
}
export function counterPatch(){
 const a=pool(),b=pool(),projection=new Matrix4()
 const view={l:0,r:0,b:0,t:0}
 return (cam,pane)=>{
    const {x,y,z}=pane.position,w=pane.scale.x*.5,h=pane.scale.y*.5
    if(cam.position.y<=y)return null
    projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    a[0].set(x-w,y,z-h,1).applyMatrix4(projection)
    a[1].set(x+w,y,z-h,1).applyMatrix4(projection)
    a[2].set(x+w,y,z+h,1).applyMatrix4(projection)
    a[3].set(x-w,y,z+h,1).applyMatrix4(projection)
    let count=4
    for(let k=0;k<6;k++){
       count=k%2?trim(b,a,count,k):trim(a,b,count,k)
       if(!count)return null
    }
    let l=1,r=0,low=1,t=0
    for(let i=0;i<count;i++){
       const p=a[i]
       const u=.5-.5*p.x/p.w-cam.projectionMatrix.elements[8]
       const v=.5+.5*p.y/p.w
       l=Math.min(l,u);r=Math.max(r,u);low=Math.min(low,v);t=Math.max(t,v)
    }
    view.l=l;view.r=r;view.b=low;view.t=t
    return view
 }
}
// Reduce the internal viewport and apply its exact inverse to the
// reflected lens. Texture coordinates, texel centres and the oblique
// clip plane all stay in the original full-size image's coordinates.
export function shine(scene,pane,rt){
 const {width,height}=rt
 const patch=counterPatch(),crop=new Matrix4(),frustum=new Matrix4()
 const render=scene.onBeforeRender
 let clipped=false,fromKitchen=null
 // Reflector draws the same scene recursively, after Three.js has already
 // updated every world matrix for the main camera. The reflected view
 // needs a new camera transform but the actors still have the same pose.
 const reflect=pane.onBeforeRender
 pane.onBeforeRender=function(renderer,world,eye,...args){
    if(world!==scene||eye!==fromKitchen)return reflect.call(this,renderer,world,eye,...args)
    const auto=world.matrixWorldAutoUpdate
    world.matrixWorldAutoUpdate=false
    try{return reflect.call(this,renderer,world,eye,...args)}
    finally{world.matrixWorldAutoUpdate=auto}
 }
 scene.onBeforeRender=function(renderer,world,camera,target){
    render.call(this,renderer,world,camera,target)
    if(target===rt&&clipped)camera.projectionMatrix.premultiply(crop)
 }
 function set(l,b,r,t){
    clipped=l!==0||b!==0||r!==width||t!==height
    rt.viewport.set(l,b,r-l,t-b)
    pane.userData.mirrorCrop=null
    if(!clipped)return
    const x=width/(r-l),y=height/(t-b)
    crop.makeScale(x,y,1).setPosition(x-1-2*l/(r-l),y-1-2*b/(t-b),0)
    // visibility.js reflects the world and uses a left/right inverted
    // lens. The GPU reflects the camera instead.
    frustum.copy(crop);frustum.elements[12]*=-1
    pane.userData.mirrorCrop=frustum
 }
 return (cam,kitchen)=>{
    fromKitchen=kitchen?cam:null
    if(clipped)set(0,0,width,height)
    if(!kitchen)return true
    const q=patch(cam,pane)
    if(!q)return false
    // Keep generous room around the anisotropic filter. The kitchen
    // window counter samples down to mip level four for the broad glow.
    const steel=pane.position.z< -5.48
    const marginX=steel?.063:.025,marginY=steel?.172:.078
    const lo=(f,s,pad)=>Math.max(0,Math.floor((f-pad)*s/8)*8)
    const hi=(f,s,pad)=>Math.min(s,Math.ceil((f+pad)*s/8)*8)
    const l=lo(q.l,width,marginX),r=hi(q.r,width,marginX)
    const b=lo(q.b,height,marginY),t=hi(q.t,height,marginY)
    if(r>l&&t>b&&(r-l)*(t-b)<.921*width*height)set(l,b,r,t)
    return true
 }
}
