import {Matrix4,Vector3,Vector4} from 'three'

// Exact half-float codes in the unused HDR alpha channel. One contiguous
// range for hair, one for the smooth surfaces. The last six intervals
// encode arclength along the tail. No extra geometry or velocity pass.
const names=['Pip','Head','EarL','EarR']
for(const tag of ['Front','Back'])for(const side of ['L','R']){
   names.push(tag+side,tag+'Elbow'+side,tag+'Paw'+side)
}
const last=6
export function motionTags(root,tail){
 const nodes=names.map(n=>root.getObjectByName(n)),materials=new Map()
 const joints=new Map(nodes.map((o,i)=>[o,i]))
 root.traverse(o=>{
   const source=o.material
   if(!o.isMesh||!source?.isMeshStandardMaterial||source.transparent)return
   let p=o
   while(p&&!joints.has(p))p=p.parent
   const cable=o.name==='Continuous tail'
   const part=joints.get(p)??0
   const tag=cable?-.5:(source.userData.fibre?8+part:40+part)/128
   // One skin may be shared by four different paws. Keep its original
   // shader hooks, and reuse the program across all four material slots.
   if(!materials.has(source))materials.set(source,{slots:new Map(),previous:source.onBeforeCompile,cache:source.customProgramCacheKey()})
   const {slots,previous,cache}=materials.get(source)
   if(!slots.has(tag)){
      const m=slots.size?source.clone():source
      const token=cable?'(.453125+.046875*clamp(coord,0.,1.))':'actorTag'
      m.customProgramCacheKey=()=>cache+(cable?'_chain':'_joint')
      m.onBeforeCompile=(shader,gpu)=>{
         previous.call(source,shader,gpu)
         if(!cable){
            shader.uniforms.actorTag={value:tag}
            shader.fragmentShader='uniform float actorTag;\n'+shader.fragmentShader
         }
         shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>',
             '#include <dithering_fragment>\ngl_FragColor.a='+token+';')
      }
      slots.set(tag,m)
   }
   o.material=slots.get(tag)
 })
 return {root,head:nodes[1],nodes,tail}
}

export const poseShader=`
 uniform mat4 jointFrame[16];
 uniform vec4 worldRow;
 uniform vec4 trailDelta[7];
 float identify(float tag){
    return tag>=.45?16.:clamp(floor(tag*128.+.5)-(tag<.24?8.:40.),0.,15.);
 }
 vec4 actorFrame(float tag,vec4 ndc,mat4 streetView){
    if(tag>=.45){
       // A weighted world translation, before the perspective divide.
       // Reproject a continuous point on the bend between successive links.
       float s=clamp((tag-.453125)*128.,0.,6.);
       int n=min(5,int(s));
       return streetView*ndc+dot(ndc,worldRow)*mix(trailDelta[n],trailDelta[n+1],s-float(n));
    }
    return jointFrame[int(identify(tag))]*ndc;
 }`

export function motionHistory(){
 const matrices=()=>names.map(()=>new Matrix4())
 const previous=matrices(),jointFrame=matrices()
 const trailDelta=Array.from({length:last+1},()=>new Vector4())
 const before=trailDelta.map(()=>new Vector3()),worldRow=new Vector4()
 const pos=new Vector3(),saved=new Matrix4(),inverse=new Matrix4()
 function update(view,oldView,valid,{nodes,tail}){
   for(let i=0;i<nodes.length;i++){
      const v=jointFrame[i]
      saved.multiplyMatrices(view,nodes[i].matrixWorld)
      if(valid)v.copy(saved).invert().premultiply(previous[i])
      else v.identity()
      previous[i].copy(saved)
   }
   // Inverse projection returns a homogeneous world point. Its w is
   // 1 / view depth, so translations must be scaled by this same number.
   const m=inverse.copy(view).invert().elements
   worldRow.set(m[3],m[7],m[11],m[15])
   for(let i=0;i<=last;i++){
      const k=i*(tail.length-1)/last,j=Math.min(tail.length-2,Math.floor(k))
      pos.copy(tail[j]).lerp(tail[j+1],k-j)
      const t=trailDelta[i],a=before[i]
      if(!valid)t.set(0,0,0,0)
      else t.set(a.x-pos.x,a.y-pos.y,a.z-pos.z,0).applyMatrix4(oldView)
      a.copy(pos)
   }
 }
 return {update,uniforms:{jointFrame,trailDelta,worldRow}}
}
