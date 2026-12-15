import * as T from 'three'
import {halo,signMap} from './materials.js'
const flat=new T.MeshLambertMaterial()
const bronze=new T.MeshStandardMaterial({roughness:.29,metalness:.38})
const lit=new T.MeshBasicMaterial({color:new T.Color(2.64,1.54,.878)})
const china=new T.MeshStandardMaterial({roughness:.49})
const primitives={box:new T.BoxGeometry(),pipe:new T.CylinderGeometry(1,1,1,9),spire:new T.CylinderGeometry(.018,1,1,9),round:new T.SphereGeometry(1,12,8),ball:new T.IcosahedronGeometry(1),pot:new T.CylinderGeometry(1,.69,1,18)}
const up=new T.Vector3(0,1,0),q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3(),m=new T.Matrix4(),col=new T.Color()
const dotMap=halo()
export const white=0xe3ecff,ink=0x303043,amber=0xffb457,copper=0xad6446,ice=0xbecfe9
// Batch static details by geometry, material and optional neighbourhood.
// Visibility switches apply to each neighbourhood, never individual buildings.
export function kit(scene,cellSize=84){
 const groups=new Map(),lod=[],lights=[]
 let local=0,collection
 // Keep one draw per material batch, even when a prop has dozens of
 // component meshes. Only individual instance transforms need to move.
 function collect(list,fn){
   const previous=collection
   try{collection=list;return fn()}finally{collection=previous}
 }
 function put(id,color,x,y,z,w,h,d,mat=flat,rot=null){
   if(mat==='lit')mat=lit
   else if(mat==='bronze')mat=bronze
   else if(mat==='china')mat=china
   else if(!mat)mat=flat
   const geom=primitives[id]||id
   const region=local?Math.round(x/cellSize)+100*Math.round(z/cellSize):0
   const key=[geom.id,mat.id,region,local].join('-')
   let g=groups.get(key)
   if(!g){g={geom,mat,n:0,matrices:[],colors:[],region,local};groups.set(key,g)}
   if(rot?.isQuaternion)q.copy(rot)
   else if(rot)q.setFromEuler(new T.Euler(...rot))
   else q.identity()
   m.compose(v.set(x,y,z),q,s.set(w,h,d))
   if(collection){
     const part={id:g.n,start:m.clone(),material:mat,free:collection.free}
     collection.push(part)
     ;(g.handles??=[]).push(part)
   }
   m.toArray(g.matrices,g.n*16)
   col.set(color).toArray(g.colors,g.n*3)
   g.n++
 }
 const box=(color,x,y,z,w,h,d,mat,rot)=>put('box',color,x,y,z,w,h,d,mat,rot)
 const oval=(color,x,y,z,w,h=w,d=w,mat,rot)=>put('round',color,x,y,z,w,h,d,mat,rot)
 const lump=(color,x,y,z,w,h=w,d=w,mat,rot)=>put('ball',color,x,y,z,w,h,d,mat,rot)
 const tube=(color,x,y,z,r,h,mat,rot)=>put('pipe',color,x,y,z,r,h,r,mat,rot)
 const cone=(color,x,y,z,r,h,mat,rot)=>put('spire',color,x,y,z,r,h,r,mat,rot)
 function bar(color,a,b,r,mat,id='pipe'){
   const d=v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=d.length()
   if(len<=1e-6)return
   q.setFromUnitVectors(up,d.normalize())
   put(id,color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,mat,q)
 }
 function sparkle(x,y,z,w=1,s=.83,color=0xffb45e){
   lights.push(x,y,z,w,s,...col.set(color).toArray())
 }
 function lamp(x,y,z,k=1,post=false){
   if(post){tube(ink,x,y-k*1.48,z,.061*k,2.96*k);tube(ink,x,y-k*2.72,z,.163*k,.54*k)}
   tube(ink,x,y-.33*k,z,.258*k,.076*k)
   tube(0xffe2a5,x,y,z,.212*k,.6*k,'lit')
   cone(ink,x,y+.48*k,z,.348*k,.36*k)
   tube(copper,x,y+.67*k,z,.064*k,.16*k)
   for(let a of [-1,1])for(let b of [-1,1])tube(ink,x+a*.159*k,y,z+b*.159*k,.021*k,.672*k)
   sparkle(x,y,z,3.24*k,1.08,0xff9b41)
 }
 function sign(label,x,y,z,w,h,angle=0){
   const map=signMap(label)
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffc486,emissiveIntensity:.63}))
   mesh.rotation.y=angle;mesh.position.set(x,y,z);scene.add(mesh);return mesh
 }
 function close(){
   for(const g of groups.values()){
     const inst=new T.InstancedMesh(g.geom,g.mat,g.n)
     inst.userData.architecture=true
     inst.instanceMatrix.array.set(g.matrices)
     inst.instanceColor=new T.InstancedBufferAttribute(new Float32Array(g.colors),3)
     inst.receiveShadow=!g.mat.isMeshBasicMaterial
     inst.castShadow=inst.receiveShadow&&!g.mat.transparent&&g.geom!==primitives.ball&&g.n<2100&&!g.mat.userData.noShadow
     if(g.mat.transparent&&g.mat.isMeshBasicMaterial)inst.renderOrder=3
     if(g.local){
       const j=Math.round(g.region/100)
       lod.push({mesh:inst,x:(g.region-j*100)*cellSize,z:j*cellSize,r:g.local+cellSize*.696})
     }
     if(g.handles){
        for(const part of g.handles)part.mesh=inst
        inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
        inst.userData.props=new Set(g.handles.map(p=>p.id))
        const loose=g.handles.filter(p=>p.free)
        if(loose.length){
          inst.userData.movable=new Set(loose.map(p=>p.id))
          inst.userData.bakeMatrices=new Float32Array(g.matrices)
        }
     }
     inst.computeBoundingSphere();scene.add(inst)
   }
   groups.clear()
   const buf=new T.InstancedInterleavedBuffer(new Float32Array(lights),8)
   const quad=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry()
   quad.index=plane.index;quad.setAttribute('position',plane.attributes.position);quad.setAttribute('uv',plane.attributes.uv)
   quad.setAttribute('origin',new T.InterleavedBufferAttribute(buf,3,0))
   quad.setAttribute('sizes',new T.InterleavedBufferAttribute(buf,2,3))
   quad.setAttribute('tint',new T.InterleavedBufferAttribute(buf,3,5));quad.instanceCount=lights.length/8
   const sh=new T.ShaderMaterial({
     transparent:true,depthWrite:false,blending:T.AdditiveBlending,
     uniforms:{image:{value:dotMap},night:{value:1}},
     vertexShader:`
     attribute vec3 origin,tint;
     attribute vec2 sizes;
     varying vec3 glow;varying vec2 coords;
     void main(){
       vec4 view=modelViewMatrix*vec4(origin,1.);
       float f=smoothstep(0.,.6,-view.z)*(1.-smoothstep(75.,220.,-view.z));
       glow=tint*sizes.y*f;coords=uv;
       view.z+=.139;
       view.xy+=position.xy*sizes.x;
       gl_Position=projectionMatrix*view;
     }`,
     fragmentShader:`
     varying vec3 glow;varying vec2 coords;
     uniform sampler2D image;uniform float night;
     void main(){
      float a=texture2D(image,coords).a;
      gl_FragColor=vec4(glow,a*(.156+.481*night));
     }`
   })
   const stars=new T.Mesh(quad,sh);stars.frustumCulled=false;scene.add(stars)
   return (p,night)=>{
     sh.uniforms.night.value=night
     for(const o of lod)o.mesh.visible=(p.x-o.x)**2+(p.z-o.z)**2<o.r*o.r
   }
 }
 return {collect,put,box,oval,lump,bar,tube,cone,sparkle,lamp,sign,close,range:v=>local=v}
}
