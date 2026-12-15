import {refreshNormals} from './smoothing.js'
import {Group,Matrix4,Sphere,Float32BufferAttribute} from 'three'
import {clamp,mix,ease} from '../../run.js'
import {figure,v,rot} from './posture.js'
import {axes} from './grip.js'
import {gloves} from './manchette.js'
import {handScale,stemGrip} from './grasp.js'
import {expression} from './expression.js'
import {serviceStep} from './promenade.js'

export const cloche={dish:.174,base:.186,cover:.145,handle:.205,radius:.0051}
const id='businessman',scale=handScale[id]
const {sin,cos}=Math
const windowed=(q,a,b,c,d)=>ease(a,b,q)-ease(c,d,q)
const wave=(t,period,f)=>Math.sin(2*Math.PI*t/period+f)
const grip=axes(v(0,0,1),v(0,-1,0)).q
const cradle=axes(v(-.363,.243,1),v(0,1,0)).q
const swing=axes(v(.033,-.875,.492),v(1,0,.049)).q
const shoulder=axes(v(.611,.489,1),v(.4,-1,.2)).q
const pivot=v(0,stemGrip.y,stemGrip.z).multiplyScalar(scale)
const balance=v(0,.135,.0226).multiplyScalar(scale).applyQuaternion(cradle).setY(.052846)

function hands(rig,p,rootY){
 const {q,time:t,work,speed,stride,present,lid}=p
 const [right,left]=rig.arms
 const breath=.0034*p.breath
 const step=work*(1-present)
 const sample=ease(.538,.987,lid)
 const tray=v(.163-.096*present+.008*step*stride,
      1.245+.189*(rootY+.018)+breath-.037*present,
      .392+.011*present-.074*sample+.01*step*cos(q*Math.PI))
 const port=tray.clone().sub(balance)
 left.reach(port,v(.552,-1,-.631))
 rig.aim('LeftHand',cradle)
 left.quat=cradle
 const side=ease(.411,1,lid)
 const raising=ease(0,.641,lid)
 const cover=tray.clone().add(v(-.324*side,raising*.118-.039*side,-.012*side))
 // Set the crossbar across the direction of travel. The free hand
 // turns it end-on to take the handle as the tray comes to a halt.
 const prepare=windowed(q,30.216,32.367,40.769,41.492)
 const tilt=rot(-.017*side,mix(-.184,1.116,prepare)-.859*side,.307*side)
 const hook=v(0,cloche.handle,0).applyQuaternion(tilt).add(cover)
 const arc=windowed(q,30.611,31.713,41.611,42.897)
 const take=windowed(q,31.643,32.673,40.671,41.682)
 const touch=windowed(q,32.491,32.967,40.231,40.783)
 const aim=rot(-.017*side,1.116-.859*side,.307*side)
 const angle=swing.clone().premultiply(rot(-.164+.332*stride*speed,.038*p.breath,-.019*stride))
 angle.slerp(shoulder,arc).slerp(aim.multiply(rot(-.261)).multiply(grip),take)
 const center=v(-.255-.023*p.work,.971+rootY+.044*stride*stride*speed,.054+.163*speed*stride)
 center.lerp(v(-.246,1.357,.291),arc)
 const reach=hook.clone().sub(pivot.clone().applyQuaternion(angle))
 reach.add(v(0,0,-.091*(1-touch)).applyQuaternion(angle))
 center.lerp(reach,take)
 right.reach(center,v(-.681,-1,-.418).lerp(v(-1,-.271,.023),arc))
 if(take<1){
    const direction=center.clone().sub(right.sample.mid)
    direction.normalize()
    const natural=axes(direction,v(1,-.219,.07).lerp(v(.373,-1,.147),arc)).q
    angle.slerp(natural,.839*(1-take))
 }
 rig.aim('RightHand',angle)
 right.quat=angle
 p.tray=tray;p.cover=cover;p.tilt=tilt;p.hook=hook;p.touch=touch
 p.relax=clamp(Math.sqrt(1-touch)*3.82)*(.52+.48*arc)
}
export function plant(rig,p,recoil=-.054*ease(.433,.96,p.lid)){
 const {model,bend,point}=rig
 const {q,time:t,work,speed,look,stride,stance,feet}=p
 // Roll the pelvis onto the leg taking the weight. The free shoulder
 // moves in opposition, but the left hand stays under the platter.
 // Counterbalance the weight of the raised cover. The soles keep
 // their carpet marks as the waiter draws the plate towards himself.
 p.recoil=recoil
 model.position.z=p.recoil
 model.position.y=p.y
 model.updateWorldMatrix(true,false)
 bend('Hips',rot(.016,.071*stride*speed,.024*stance*work))
 const hips=rig.legs.map(({n})=>point(n+'UpLeg'))
 let drop=0
 for(const [i,leg] of rig.legs.entries()){
    const f=feet[i],h=hips[i]
    const reach=leg.L+leg.R-.0016
    const y=f.y+Math.sqrt(Math.max(.01,reach*reach-(f.u-h.x)**2-(f.w-h.z)**2))
    drop=Math.max(drop,h.y-y)
 }
 p.y-=drop;model.position.y=p.y
 model.updateWorldMatrix(true,false)
 for(const [i,leg] of rig.legs.entries()){
    const f=feet[i],s=leg.sign
    const target=v(f.u,f.y,f.w)
    const knee=v(s*.102+sin(f.angle)*.649,0,1)
    leg.reach(target,knee)
    bend(leg.n+'Foot',rot(f.pitch,f.angle).multiply(rot(0,-s*.227)))
 }
}
function body(rig,p,interest){
 plant(rig,p)
 const {q,time:t,work,speed,look,stride,stance}=p
 const notice=interest?.notice||0
 const tilt=.048+.004*p.breath+.013*speed+.057*p.present+.077*notice
 const yaw=clamp(.108*stride*speed+.166*look-.071*p.present,-.231,.231)
 const roll=-.018+.011*stance*work+.015*p.greet
 const nod=.073+.038*work*stride+.016*wave(t,5.22,.81)+.161*windowed(q,30.31,31.23,32,33.1)+.117*p.greet+.101*windowed(q,37.31,37.73,37.83,38.51)
 const head=.044*wave(t,3.311,2)+.77*look-.189*p.greet+.063*windowed(q,10,13,16,19)
 rig.lean(tilt,yaw,roll,mix(nod,interest?.pitch||0,notice)-tilt,mix(head,interest?.yaw||0,notice)-yaw,.021*wave(t,4.1,.73))
 hands(rig,p,p.y)
}
function act(signals,p,interest){
 const {time:t,q}=p
 const blink=(t+1.73+sin(t*.731)*.58)%3.83
 const bite=interest?.bite??-1
 const surprise=windowed(bite,.356,.601,.872,1.249)
 const eyelids=Math.max(windowed(blink,.014,.083,.105,.211),windowed(bite,.414,.49,.54,.66))
 const say=windowed(q,31.374,32.027,32.851,33.77)+windowed(q,35.79,36.24,37.44,38.07)
 const look=interest?.notice||0
 const gazeX=mix(.113*p.stride+.29*p.look-.21*p.present,(interest?.yaw||0)*.879,look)
 const gazeY=mix(.043-.47*p.greet,-.955,look)
 signals.set(eyelids,clamp(gazeX,-1,1),gazeY+.292*surprise,clamp(.467*surprise+say*(.52+.222*sin(t*15.157)+.229*cos(t*23.16))),look,.759*windowed(bite,1.068,1.383,1.584,1.869))
}

// Ease the thumb and fingertips apart as the hand approaches the handle.
// Warp in wrist space to leave the seam and the shirt cuff stationary.
function ungrip(palm){
 const mesh=palm.children[0],geo=mesh.geometry=mesh.geometry.clone()
 const pos=geo.attributes.position
 mesh.updateMatrix()
 const inverse=mesh.matrix.clone().invert()
 const start=new Float32Array(pos.count*3),delta=new Float32Array(start.length)
 const a=v(),b=v(),turn=v()
 for(let i=0;i<pos.count;i++){
    a.fromBufferAttribute(pos,i)
    a.toArray(start,3*i)
    b.copy(a).applyMatrix4(mesh.matrix)
    const thumb=1-ease(.0913,.0947,b.y)
    const curl=ease(.048,.114,b.y)*ease(.006,.035,b.z)
    const shift=ease(.034,.084,b.y)*ease(.005,.045,b.z)
    turn.set(b.x+.015*thumb*shift,b.y+.035*curl*(1-thumb)-.025*shift*thumb,b.z-.026*curl*(1-.75*thumb))
    turn.applyMatrix4(inverse).sub(a).toArray(delta,3*i)
 }
 const live=new Float32BufferAttribute(start,3)
 geo.setAttribute('position',live)
 geo.deleteAttribute('normal')
 let last=-1
 return u=>{
    if(Math.abs(u-last)<.0001)return
    last=u
    for(let i=0;i<start.length;i++)live.array[i]=start[i]+u*delta[i]
    live.needsUpdate=true
    refreshNormals(geo)
 }
}
export function servingRig(model,palms,m,person=id){
 const root=new Group();root.name='Service à la cloche';root.add(model)
 const rig=figure(root,model),meshes=[]
 model.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
 meshes.sort((a,b)=>b.geometry.index.count-a.geometry.index.count)
 const acting=expression(m,person,{rig,meshes},id)
 if(palms)gloves(rig,id,palms,m,person)
 for(const [i,o] of meshes.entries()){
    o.castShadow=o.receiveShadow=true;o.visible=i===0
    o.material.roughness=.823
    if(m)m.light(o.material,'guest')
    const local=new Matrix4().copy(o.matrixWorld).invert().multiply(root.matrixWorld)
    o.boundingSphere=new Sphere(v(0,.885,0),1.13).applyMatrix4(local)
 }
 return {root,rig,meshes,acting}
}
export function porter(model,palms,m){
 const {root,rig,meshes,acting}=servingRig(model,palms,m)
 const relax=palms?ungrip(rig.arms[0].hand):null
 const place=(time,interest)=>{
   const p=serviceStep(time,interest?.live??time)
   root.position.set(p.x,0,p.z);root.rotation.y=p.yaw
   root.updateWorldMatrix(true,false);rig.space()
   body(rig,p,interest);act(acting,p,interest);relax?.(p.relax)
   root.updateWorldMatrix(false,true)
   return p
 }
 return {root,rig,meshes,place,acting}
}
