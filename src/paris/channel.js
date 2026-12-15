import * as T from 'three'
import {strokes,dx,dz,faceDepth,returnProfile,brassSamples,alpha} from './letter.js'
import {channelMetal} from '../surfaces.js'
import {random} from './map.js'

// Build the old projecting G like a channel letter. Each stroke has two
// porcelain-enamel faces in a single continuous brass return. Folded beads
// run round both ends. Lamp centres follow distance, not curve parameter.
const palette=[
  0x916044,0x9e6741,0xa06c43,0xae7953,0x4e352e,0x39231d,0x633e2b,
  0xdf9952,0xe1a251,0xbd7636,0x87512d,0x4e2725,0x39221d,0x592b24,
  0x9a4827,0xa7532e,0xe99b50,0xd79545,0x935431,0x79442a,0x532c23
]
const lip=returnProfile.map(([d,a],i)=>[d,a,palette[i],1])
lip.push([.21,.145,0x60362b,1],[.205,.143,0x874631,1],
 [.19,.142,0x88523a,.81],[.185,.138,0x59271e,.47],
 [faceDepth,.13,0x953322,.09],[faceDepth,.114,0xb44023,0],[faceDepth,0,0xbb4a25,0])
const ring=lip.slice(1).reverse().map(([d,...q])=>[-d,...q]).concat(lip)
const axis=new T.Vector3(dz,0,dx)
const C=new T.Color()
function letterMesh(line,lamps,id){
 const xyz=[],shade=[],illumination=[],index=[]
 const steps=brassSamples
 const centres=line.getSpacedPoints(steps)
 const tangent=new T.Vector3(),radial=new T.Vector3(),R=new T.Vector3(),point=new T.Vector3()
 // Tight returns on the inside of the hook run into one another if the
 // entire outer width is used. Taper the inner blank at those two turns.
 function path(t,arc=0,cap=0){
    const p=centres[t]
    line.getTangentAt(t/steps,tangent)
    radial.crossVectors(axis,tangent).normalize()
    if(arc)radial.multiplyScalar(Math.cos(arc)).addScaledVector(tangent,cap*Math.sin(arc))
    let bend=0
    if(!cap){
       const before=Math.max(0,t-2),after=Math.min(steps,t+2)
       const a=line.getTangentAt(before/steps),b=line.getTangentAt(after/steps)
       bend=b.sub(a).dot(radial)/Math.max(.00001,centres[before].distanceTo(centres[after]))
    }
    const put=([q,h,color,metal],side)=>{
       const f=1/Math.max(1,side*bend*.207)
       point.copy(p).addScaledVector(axis,q+id*.00124*Math.sign(q)).addScaledVector(radial,h*side*f)
       xyz.push(point.x,point.y,point.z)
       C.set(color)
       shade.push(C.r,C.g,C.b)
       illumination.push(t/steps*lamps,h*side,Math.abs(q),metal)
    }
    for(let i=0;i<ring.length;i++)put(ring[i],1)
    if(!cap)for(let i=ring.length-2;i>0;i--)put(ring[i],-1)
 }
 function join(a,b,stride,reverse=false,open=false){
    if(reverse)[a,b]=[b,a]
    for(let i=0;i<stride-(open?1:0);i++){
       const j=(i+1)%stride
       index.push(a+i,a+j,b+i,a+j,b+j,b+i)
    }
 }
 const full=2*(ring.length-1)
 for(let i=0;i<=steps;i++){
    path(i)
    if(i)join((i-1)*full,i*full,full)
 }
 // The last ring runs to the centre of the enamel disk on each face.
 // Rotating half the sweep about the depth axis closes the rounded end.
 for(const side of [-1,1]){
    let offset=xyz.length/3
    const arcs=24
    for(let j=0;j<=arcs;j++){
       path(side>0?steps:0,Math.PI*j/arcs,side)
       const q=offset+j*ring.length
       if(j)join(q-ring.length,q,ring.length,side<0,true)
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
 g.setAttribute('lampField',new T.Float32BufferAttribute(illumination,4))
 g.setIndex(index);g.computeVertexNormals()
 return g
}
export function marquee(scene,k){
 const metal=channelMetal(new T.MeshStandardMaterial({roughness:.376,metalness:.71,vertexColors:true,side:T.DoubleSide,envMapIntensity:1.086}))
 metal.userData.localProbe='passage'
 const shell=new T.MeshStandardMaterial({roughness:.39,metalness:.492,emissive:0xc8682d,emissiveIntensity:.22})
 const glass=new T.MeshStandardMaterial({roughness:.217,metalness:.106,emissive:0xffbc74,emissiveIntensity:2.29})
 glass.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
       float c=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
       vec3 edge=vec3(.573,.164,.033);
       vec3 filament=vec3(4.156,2.135,1.118);
       float fall=smoothstep(.29,.993,c);
       outgoingLight=mix(edge,filament,.264+.736*fall)*diffuseColor.rgb+outgoingLight*.124;
       #include <opaque_fragment>`)
 }
 const lamp=new T.SphereGeometry(1,24,18),collar=new T.CylinderGeometry(1,1,1,32)
 const band=new T.TorusGeometry(1,.069,8,32)
 const rand=random(73072)
 const taken=[]
 for(const [id,line] of strokes.entries()){
    const count=Math.round(line.getLength()/.276)
    const board=new T.Mesh(letterMesh(line,count,id),metal)
    board.name='G · '+id;board.receiveShadow=board.castShadow=true
    scene.add(board)
    for(let j=0;j<=count;j++){
       const p=line.getPointAt(j/count)
       if(taken.some(a=>p.distanceTo(a)<.182))continue
       taken.push(p)
       const t=line.getTangentAt(j/count)
       const normal=new T.Vector3().crossVectors(axis,t).normalize()
       const tilt=Math.atan2(t.y,t.dot(new T.Vector3(dx,0,-dz)))
       for(const dir of [-1,1]){
          const point=(d,v=0,x=0)=>[p.x+dir*d*dz+v*normal.x+t.x*x,p.y+v*normal.y+t.y*x,p.z+dir*d*dx+v*normal.z+t.z*x]
          const axisRot=[Math.PI*.5,alpha,0,'YXZ']
          const tube=(tint,d,r,w)=>k.put(collar,tint,...point(d),r,w,r,shell,axisRot)
          tube(0x50291f,.186,.086,.013)
          tube(0xcb8952,.197,.081,.014)
          tube(0x643324,.209,.064,.022)
          tube(0xe69b58,.222,.062,.006)
          k.put(band,0xffbb6f,...point(.205),.072,.072,.072,shell,[0,alpha,0])
          for(const s of [-1,1]){
             k.oval(0xa8683c,...point(.188,s*.116),.0095,.0095,.006,'bronze',[0,alpha,tilt,'YXZ'])
             k.box(0x3d2820,...point(.194,s*.116),.0025,.013,.0014,'bronze',[0,alpha,tilt+s*.329,'YXZ'])
          }
          const lum=.86+.14*rand()
          k.put(lamp,new T.Color(lum,lum*.961,lum*.889),...point(.258),.069,.069,.071,glass,[0,alpha,tilt,'YXZ'])
          k.sparkle(...point(.314),.417,.641*lum,0xff8944)
       }
    }
 }
}

