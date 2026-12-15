import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {grid} from '../house/grid.js'
import {morselAt} from './plunge.js'
import {produce} from './market.js'
import {brothColor} from './stock.js'
import {base} from '../house/layout.js'
import {ease,mix} from '../../run.js'
import {gaps} from './scatter.js'
const {sin,cos,min,max,sqrt,hypot,PI}=Math
const tau=2*PI
const V=()=>new T.Vector3()
const work=new T.Object3D(),hue=new T.Color()
function ceiling(group,tint,time){
 // Underside of the moving meniscus. The outside is already drawn by
 // the simulation surface. From below, catch the lamp in the ripples.
 const disk=grid(88,21,(u,v)=>[.214*v*cos(tau*u),0,.214*v*sin(tau*u)])
 const skin=new T.ShaderMaterial({side:T.BackSide,
    uniforms:{serviceTime:time,tint:{value:tint}},
    vertexShader:`
       uniform float serviceTime;
       varying vec3 locationInPan;
       void main(){
          vec3 p=position;
          p.y-=.001+.00097*sin(p.x*49.+serviceTime*2.3)*cos(p.z*63.+serviceTime*3.5);
          locationInPan=p;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       }`,
    fragmentShader:`
       uniform float serviceTime;
       uniform vec3 tint;
       varying vec3 locationInPan;
       ${gaps}
       void main(){
          vec2 p=locationInPan.xz;
          float src=pow(1.-smoothstep(.0,.217,length(p-vec2(-.086,-.05))),1.5);
          float r=gaps(p*5.17,serviceTime*.78);
          float sparkle=gaps(p*16.17+vec2(r)*.131,serviceTime*1.013);
          vec3 warm=vec3(1.,.721,.343);
          vec3 light=tint*(.714+r*1.717)+warm*(.147+.389*sparkle+1.457*src);
          gl_FragColor=vec4(light*(1.-.71*smoothstep(.176,.211,length(p))),1.);
       }`})
 const underside=new T.Mesh(disk,skin)
 underside.name='Sous la surface'
 group.add(underside)
}
function batch(group,g,m,n){
 const obj=new T.InstancedMesh(g,m,n)
 obj.frustumCulled=false
 obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
 group.add(obj)
 return obj
}
function place(obj,i,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0){
 work.position.set(x,y,z)
 work.rotation.set(rx,ry,rz,'YXZ')
 work.scale.set(w,h,d)
 work.updateMatrix()
 obj.setMatrixAt(i,work.matrix)
}
function brothBubbles(group){
 const soap=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
 soap.customProgramCacheKey=()=>'bubble-glint'
 soap.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 sphereDir;\n'+shader.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\nsphereDir=normalize(normalMatrix*normal);')
    shader.fragmentShader='varying vec3 sphereDir;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 n=normalize(sphereDir);
       float rim=1.-smoothstep(.07,.716,abs(n.z));
       float glint=pow(max(.0,dot(n,vec3(-.414,.556,.722))),51.);
       float glint2=pow(max(.0,dot(n,vec3(.434,-.545,.718))),13.);
       outgoingLight=vec3(.693,.412,.227)+vec3(.841,.714,.487)*(glint*3.7+glint2*1.54+rim*.453);
       diffuseColor.a=clamp(.068+.487*rim+.963*glint+glint2*.451,.009,.947);
       #include <opaque_fragment>`)
 }
 const foam=batch(group,new T.SphereGeometry(1,12,8),soap,194)
 foam.renderOrder=3
 return (d,head,cam)=>{
    const t=d.t
    let n=0
    for(let i=0;i<194;i++){
       const seed=i*13.717
       const breath=i<9
       const rise=breath?1.32:.32+.057*cos(1.17*seed)
       const u=(t*rise+i*.78313)%1
       const shaft=i%11
       const r=.121+.062*sin(shaft*1.497)
       const a=shaft*2.39996+.076*sin(2.64*t+u*7.5)+.038*sin(seed)+d.spin*.433
       const split=breath?.013*u+.017*sin(seed):.009*cos(seed+t)
       const x=(breath?head.x:r*sin(a))+split+.007*cos(seed-7*u)
       const z=(breath?head.z:r*cos(a))+split+.007*sin(seed-7*u)
       const y=mix(breath?head.y:-.304,-.003,u)
       const rad=(.00077+.0055*(.5+.5*cos(seed*1.73))**5)*(.44+.59*u)
       const size=rad*ease(.0,.119,u)*(1-ease(.973,1,u))*(breath?.624+.239*d.strokePower:1)*ease(.031,.112,hypot(x-cam.x,y-cam.y,z-cam.z))
       if(hypot(x,z)>.206||size<.00016||y>=-.003)continue
       place(foam,n++,x,y,z,size,size*(1+.111*cos(i*17.36+t*11.19)),size)
    }
    foam.count=n;foam.instanceMatrix.needsUpdate=true
 }
}
function suspended(group,m){
 const chunk=new RoundedBoxGeometry(1,1,1,1,.218)
 const dice=batch(group,chunk,m.china,176)
 const peas=batch(group,new T.SphereGeometry(1,13,9),m.china,86)
 const cuts=batch(group,new T.TorusGeometry(.021,.00231,8,32,PI*1.416),m.linen,12)
 const bits=batch(group,new T.IcosahedronGeometry(1,0),m.china,583)
 for(const obj of [dice,peas,cuts,bits])for(let i=0;i<obj.count;i++){
    const col=obj===peas?[0x9aab29,0x748e22,0x90a72a]:obj===cuts?[0xc0bb53,0xede4b2,0xcfa291]:
       obj===bits?[0x638220,0xffbc3c,0xd62717,0x2d4513]:[0xe56616,0xe6981a,0xedcf8a,0x7b981f,0xffcc7a,0xa32a12]
    obj.setColorAt(i,hue.setHex(col[i%col.length]).multiplyScalar(1.003+.168*cos(i*2.943)))
 }
 return (d,cam)=>{
    const T=d.t
    for(const obj of [dice,peas,cuts,bits]){
       const tiny=obj===bits,seed=obj===peas?613:obj===cuts?89:tiny?271:0
       for(let i=0;i<obj.count;i++){
          const w=seed+i
          const low=!tiny&&i%3
          const progress=.5+.5*cos(w*3.638+T*.798)
          const y=low?-.297+.018*sin(w*13.52)+.009*progress:-.022-.251*progress
          const r=low?.177*sqrt((i+.5)/obj.count):.163+.034*cos(w*7.217)
          const angle=2.39996*w+.081*sin(w+2.145*T)+(low?.028:.162)*T+d.spin*(low?.21:.718)
          const size=obj===cuts?.87+.26*sin(w*5.22):tiny?.000963+.00046*sin(w*4.482):
             obj===peas?.0062+.0018*sin(w*2.81):.011+.004*cos(w*1.442)
          const round=obj===peas
          const x=r*sin(angle),z=r*cos(angle)
          const distance=hypot(x-cam.x,y-cam.y,z-cam.z)
          const k=size*ease(tiny?.021:.067,tiny?.131:.163,distance)
          place(obj,i,x,y,z,k,k*(round?1:.842+.179*cos(w)),
             k*(tiny?2.4:round?1:1.211+.469*cos(w*3.874)),w+T*.65,angle,w*3.871+T*.46)
       }
       obj.instanceMatrix.needsUpdate=true
    }
 }
}


export function beneath(scene,m,market,pip){
 const group=new T.Group()
 group.name='Dans la marmite'
 group.visible=false
 scene.add(group)
 const tint=new T.Color()
 ceiling(group,tint,m.time)
 const air=brothBubbles(group),inside=suspended(group,m)
 const nose=V(),a=V(),p=V(),cam=V()
 const slices=Array.from({length:9},()=>{
    const mesh=new T.Mesh(produce(3,3),market)
    mesh.name='Rondelle'
    group.add(mesh)
    return mesh
 })
 const result={tint,center:group.position,weight:0}
 return (r,camera)=>{
    const d=r.broth.dive
    group.visible=!!d&&d.p>.114
    if(!group.visible)return null
    const {site:s,t}=d
    group.position.set(s.x,base+s.y,s.z)
    group.updateMatrixWorld()
    brothColor(tint,r.cooking.pans[s.i],s.i)
    result.weight=d.filter||0
    pip.nose(nose);nose.sub(group.position)
    cam.copy(camera.position).sub(group.position)
    inside(d,cam)
    air(d,nose,cam)
    for(const f of d.food){
       const {index:i,id}=f
       const item=slices[i]
       const c=d.snack?.f===f?d.snack:null
       item.visible=c?d.nibble<1.111:!r.interaction.recent.has(f.key)
       if(!item.visible)continue
       const point=morselAt(d,f,t)
       const angle=point.a
       p.set(point.x,point.y,point.z)
       const u=d.x-p.x,v=d.z-p.z
       const gap=hypot(u,v)
       const nudge=.108-gap
       if(nudge>0&&gap>.0001){
          p.x-=nudge*u/gap;p.z-=nudge*v/gap
          p.y+=.016*ease(0,.049,nudge)
       }
       const avoid=ease(.206,.117,p.distanceTo(cam))
       const gaze=ease(.116,.018,p.distanceTo(nose))
       p.y=max(-.268,p.y-avoid*.139-.051*gaze)
       p.y=min(-.047,p.y)
       const extent=hypot(p.x,p.z)
       if(extent>.181){p.x*=.181/extent;p.z*=.181/extent}
       const grasp=c?.grip
       const grab=grasp?ease(.042,.453,d.nibble):0
       if(grab){
          a.copy(grasp.centre).sub(group.position)
          p.lerp(a,grab)
       }
       const scale=mix(f.size,grasp?.scale||0,grab)*(1-ease(.913,1.103,d.nibble)*grab)
       item.position.copy(p)
       item.geometry=produce(id,2+i%2)
       item.rotation.set(.526*cos(t*1.39+i),1.33-angle+.28*sin(t+i),
          .63+.487*cos(t+i*2.82),'YZX')
       if(grab)item.quaternion.slerp(grasp.q,grab)
       item.scale.set(scale*.749,scale,scale)
    }
    return result
 }
}

