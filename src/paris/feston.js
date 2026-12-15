import * as T from 'three'
import {laneX} from './track.js'
import {ease} from '../run.js'
import {cordRadius,socketXs,pull} from './trapeze.js'
import {copper,ink} from './kit.js'
import {halo} from './materials.js'

// Wind two strands of dark rubber flex around the core. The grooves thin to
// a glint at a distance. Positions are local to the low point so the skin
// and the light sockets can share the grip solver's millimetre coordinates.
const cableMaterial=()=>{
 const m=new T.MeshStandardMaterial({color:0x315238,metalness:.213,roughness:.322})
 m.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 lay;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     lay=vec3(position.x,normal.yz);
   `)
   sh.fragmentShader='varying vec3 lay;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 twist=vec2(cos(lay.x*122.8),sin(lay.x*122.8));
      float k=dot(lay.yz,twist);
      float ridge=1.-smoothstep(0.,.325,abs(k));
      float vis=1.-smoothstep(.002,.013,fwidth(lay.x));
      outgoingLight=(outgoingLight+vec3(.008,.013,.003))*(1.-.618*ridge*vis);
      outgoingLight+=vec3(.037,.041,.019)*vis*(1.-smoothstep(.02,.172,abs(k-.221)));
      #include <opaque_fragment>
   `)
 }
 return m
}
function lathe(profile,n=28){
 const g=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r*.001,y*.001)),n)
 const colors=[]
 for(let i=0;i<=n;i++)for(const [, ,tint] of profile)colors.push(...new T.Color(tint??0xffffff).toArray())
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return g
}
// Green phenolic lamp holders, stepped retaining rings and rolled brass rim.
const collar=(n=28)=>lathe([
 [-4.3,0,0x213022],[-4.2,6.43,0x293826],[-3.6,7,0x374734],[-2.1,7.88,0x485539],[2,8.37,0x485539],
 [5.25,8.31,0x2c401e],[5.72,8.64,0x96703c],[6.4,8.65,0x927541],[6.81,8.28,0x364727],
 [8,8.26,0x263724],[14.6,8.07,0x354d2d],[16,8.18,0x263921],
 [16.29,8.42,0x374835],[16.63,8.52,0x5a6444],[17.23,8.26,0x344d2a],
 [17.91,8.08,0x2d4021],[18.11,8.52,0x5a6444],[18.53,8.26,0x344d2a],
 [19,8.09,0x2d3826],[19.22,8.56,0x526544],[19.91,8.56,0x374735],
 [21.37,8.68,0x484328],[21.83,8.89,0xa97646],[22.95,8.91,0xeeb276],
 [23.38,8.61,0xc79546],[23.52,7.45,0x7e4124],[23.4,0,0x522818]
],n)
const globe=(n=32)=>lathe([
 [22.7,0],[22.9,7.22],[24.1,7.66],[25.3,8.32],[27.44,8.93],[31.18,9.23],[34.19,9.19],
 [37.27,8.86],[40.54,8.29],[44.68,7.06],[48.09,5.41],[51.32,3.57],[54.12,2.1],
 [56.4,1.37],[58.11,1.03],[58.81,.71],[59.39,0]
],n)
function porcelain(){
 const m=new T.MeshStandardMaterial({metalness:.319,roughness:.318,vertexColors:true})
 m.onBeforeCompile=s=>{
  s.vertexShader='varying float relief;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    relief=smoothstep(.006,.025,position.y);`)
  s.fragmentShader='varying float relief;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=diffuseColor.rgb*(.179+vec3(.996,.516,.139)*relief*relief);
    #include <opaque_fragment>`)
 }
 return m
}
function lampGlass(){
 const m=new T.MeshStandardMaterial({metalness:.084,roughness:.131})
 m.onBeforeCompile=s=>{
   s.vertexShader='varying float stem;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     stem=position.y;
   `)
   s.fragmentShader='varying float stem;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float c=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
     float w=1.-smoothstep(.045,.059,stem)*.711;
     float line=smoothstep(.098,.976,c)*(.43+.57*w);
     float bulb=(1.-smoothstep(.003,.017,abs(.035-stem)))*smoothstep(.5,1.,c);
     vec3 amber=mix(vec3(.547,.154,.047),vec3(2.548,1.394,.556),line);
     vec3 core=vec3(1.64,1.095,.622)*bulb;
     outgoingLight=diffuseColor.rgb*(amber+core)*(.771+.229*w)+min(outgoingLight*.056,vec3(.467));
     #include <opaque_fragment>`)
 }
 return m
}
function sockets(left,right){
 const coords=socketXs.map((x,i)=>({x,up:[0,2,5,6].includes(i),scale:i===2||i===5?1.094:1.004}))
 for(const s of [-1,1])for(let j=0;j<100;j++){
    const x=s*(.721+j*.396)
    if(x<left+.29||x>right-.29)break
    coords.push({x,up:(j+(s<0?1:0))%3===1,scale:1.52+.535*ease(.669,1.423,Math.abs(x))})
 }
 return coords
}
// The first row of lights passes just over the leaping rat. Use the same
// glass profile on a larger, lighter mesh for the overhead run.
function upperRow(k,start,end){
 const z0=23.516,x0=laneX(z0)-.074
 const y=x=>20.023-.139*x+.00321*x*x
 const point=x=>[x+x0,y(x),z0-.172*x]
 const A=start+.185-x0,B=end-.185-x0
 const flex=new T.MeshStandardMaterial({color:0x40613d,metalness:.249,roughness:.363,emissive:0x111b0e})
 for(let i=0;i<80;i++){
    const u=A+(B-A)*i/80,v=A+(B-A)*(i+1)/80
    k.bar(0x738462,point(u),point(v),.0113,flex)
 }
 const shell=collar(11),bulb=globe(12),mat=porcelain(),glass=lampGlass()
 for(const x of [A,B]){
    const [X,Y,Z]=point(x)
    k.box(ink,X,Y,Z,.449,.261,.184)
    k.oval(copper,X-.077*Math.sign(x),Y,Z,.177,.084,.084,'bronze')
 }
 for(const s of [-1,1]){
   for(let j=0;j<60;j++){
     const x=s*(.461+j*.311)
     if(x<A+.194||x>B-.194)break
     const [X,Y,Z]=point(x),up=(j+(s>0?1:0))%2===0
     const h=2.236+.317*Math.cos(x*7.57)
     const rot=new T.Quaternion().setFromEuler(new T.Euler((up?0:Math.PI)+.172*Math.sin(x*5.874),.13,-.126+.019*x+.185*Math.cos(x*6.8),'ZXY'))
     k.put(shell,0xffffff,X,Y,Z,h,h,h,mat,rot)
     k.put(bulb,0xfff6ed,X,Y,Z,h,h,h,glass,rot)
     const glow=new T.Vector3(0,.035*h,0).applyQuaternion(rot)
     k.sparkle(X+glow.x,Y+glow.y,Z+glow.z,.484,1.248,0xffb253)
   }
 }
}
export function feston(scene,k,a,west,east){
 upperRow(k,west,east)
 const origin=new T.Group()
 origin.name='Feston';origin.position.set(a.x,a.y,a.z)
 scene.add(origin)
 const left=west+.339-a.x,right=east-.339-a.x
 // A flat centre between the suspension bends keeps the two hands at the
 // same height. A higher anchor at the west end clears the corner balcony.
 const fall=x=>x<0?1.671:1.219
 const rate=x=>Math.max(0,Math.abs(x)-.428)/(Math.abs(x<0?left:right)-.428)
 const level=(x,dy=0)=>fall(x)*rate(x)**2+dy*(1-rate(x))
 const derivative=(x,dy)=>(level(x+.0002,dy)-level(x-.0002,dy))*2500
 for(const x of [left,right]){
   const dx=.273*Math.sign(x),X=a.x+x,y=a.y+level(x),z=a.z
   k.bar(copper,[X,y,z],[X+dx,y,z],.042,'bronze')
   k.box(ink,X+dx,y,z,.228,.296,.207)
   k.oval(0xc98341,X,y,z,.064,.062,.063,'bronze')
 }
 const n=28,points=212
 const tracks=[],tris=[],g=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(n*(points+1)*3),3).setUsage(T.DynamicDrawUsage)
 const norm=pos.clone()
 for(let i=0;i<=points;i++){
   const f=2*i/points-1,x=(f<0?left:right)*Math.abs(f)**1.631
   tracks.push(x)
   for(let j=0;j<n;j++){
      const u=i*n+j,v=i*n+(j+1)%n,t=Math.PI*2*j/n
      pos.setXYZ(u,x,0,cordRadius*Math.sin(t));norm.setXYZ(u,0,Math.cos(t),Math.sin(t))
      if(i)tris.push(u-n,v-n,u,v-n,v,u)
   }
 }
 g.setAttribute('position',pos);g.setAttribute('normal',norm);g.setIndex(tris)
 const wire=new T.Mesh(g,cableMaterial());wire.name='Flex';origin.add(wire)
 const lamps=sockets(left,right)
 const socket=new T.InstancedMesh(collar(),porcelain(),lamps.length)
 const glass=new T.InstancedMesh(globe(),lampGlass(),lamps.length)
 socket.name='Sockets';glass.name='Bulbs'
 for(const mesh of [socket,glass]){
   origin.add(mesh)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 }
 const fume=new T.MeshBasicMaterial({map:halo(),depthWrite:false,transparent:true,blending:T.AdditiveBlending,color:0xff9637,opacity:.405})
 fume.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
     vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
     mvPosition.xy+=position.xy*length(instanceMatrix[0].xyz);
     mvPosition.z+=.013;
     gl_Position=projectionMatrix*mvPosition;`)
 }
 const haze=new T.InstancedMesh(new T.PlaneGeometry(),fume,lamps.length)
 haze.name='Filament glow';origin.add(haze)
 const dummy=new T.Object3D(),tint=new T.Color()
 for(const [i,{x}] of lamps.entries()){
    const w=.93+.081*Math.sin(x*116.443)
    glass.setColorAt(i,tint.setRGB(w,w*.971,w*.973))
 }
 const ring=(i,x,dy)=>{
   const a=i*n,rise=level(x,dy),slope=derivative(x,dy)
   for(let j=0;j<n;j++){
     const cos=norm.getY(a+j)
     pos.setY(a+j,rise+cos*cordRadius)
     norm.setX(a+j,-slope*cos)
   }
 }
 let active=true
 const swing=t=>t>0?Math.exp(-3.137*t)*Math.sin(22.145*t):0
 function update(hit){
   if(!hit&&!active)return
   active=!!hit
   const t=hit?.age||0,off=hit?.release||0,dy=pull(t,off)
   tracks.forEach((x,i)=>ring(i,x,dy));pos.needsUpdate=norm.needsUpdate=true
   for(const [i,{x,up,scale}] of lamps.entries()){
      const sign=up?1:-1
      const h=hit?Math.abs(x-hit.x):0
      const shake=(swing(t-h/21.64)-(off?swing(t-off-h/21.64):0))*(1-ease(.171,1.938,h))
      const a=sign>0?0:Math.PI
      const phi=.091*Math.sin(13*x+.51)+Math.atan(derivative(x,dy))
      dummy.position.set(x,level(x,dy),0)
      dummy.rotation.set(a+.156*shake+.132*Math.sin(37*x+2.1),0,phi+.031*shake,'ZXY')
      dummy.scale.setScalar(scale);dummy.updateMatrix()
      socket.setMatrixAt(i,dummy.matrix);glass.setMatrixAt(i,dummy.matrix)
      dummy.translateY(.036*scale);dummy.scale.setScalar(scale*.139);dummy.updateMatrix()
      haze.setMatrixAt(i,dummy.matrix)
   }
   socket.instanceMatrix.needsUpdate=glass.instanceMatrix.needsUpdate=haze.instanceMatrix.needsUpdate=true
 }
 update(null)
 for(const o of [wire,socket,glass,haze]){
   if(o===wire){g.computeBoundingSphere();g.boundingSphere.radius+=.04}
   else {o.computeBoundingSphere();o.boundingSphere.radius+=.069}
 }
 return update
}
