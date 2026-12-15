import {Vector3} from 'three'
import {skin,contact} from './shoulder-kernel.mjs'
const V=(...p)=>new Vector3(...p)
const round=x=>Math.round(x*1000)/1000
const mm=p=>p.toArray().map(n=>Math.round(n*1000))
const mesh=limb=>limb.aligned.children.find(o=>o.visible)
export function calibration(e){
 const chef=e.crew.linguini,head=chef.face.root
 const face=skin(head.getObjectByName('Visage'))
 const rat=e.subject().root
 const node=n=>rat.getObjectByName(n)
 const convert=p=>chef.root.worldToLocal(p)
 const bone=n=>convert(chef.joints[n].getWorldPosition(V()))
 const fore=side=>{
    const arm=side>0?chef.left:chef.right
    const k=side>0?'Left':'Right'
    const a=bone(k+'Arm'),b=bone(k+'ForeArm'),c=bone(k+'Hand')
    const f=convert(arm.aligned.localToWorld(V(0,.088,0))).sub(c)
    return {a:mm(a),b:mm(b),c:mm(c),angle:round(180/Math.PI*f.angleTo(c.clone().sub(b))),margin:round(arm.state.margin*1000),shape:mesh(arm).name}
 }
 const gaze=name=>{
    const eye=node('Eye'+name)
    const pupil=node('Gaze'+name)
    const target=eye.worldToLocal(e.crew.hands.pupils.clone())
    const axis=V(0,0,-1).applyQuaternion(pupil.quaternion)
    return {rot:mm(axis),aim:mm(target.clone().normalize()),error:round(axis.angleTo(target)*180/Math.PI)}
 }
 const points=['Coat','Chin','Cheeks','PinnaL','PinnaR','Nose','PadFrontR','PadFrontL','PadBackR','PadBackL']
 return (run,fast=false)=>{
    rat.updateWorldMatrix(true,true)
    const q=run.chef,v=q.visit,s=q.side
    const palm=s>0?chef.left:chef.right,support=s>0?chef.right:chef.left
    const pad=mesh(palm),hand=mesh(support)
    hand.updateWorldMatrix(true,false)
    const world=key=>mm(convert(e.crew.hands[key].clone()))
    const mark=key=>mm(convert(node(key).getWorldPosition(V())))
    const measure={age:q.age,brush:v?.brush,nose:mark("Nose"),neck:mm(node("Head").position),hold:v?.weight,free:v?.free,support:v?.support,arm:fore(s),off:fore(-s),
       target:world('pupils'),palm:world('palm'),snout:mark('Snout'),eye:mark('EyeL'),
       L:gaze('L'),R:gaze('R'),fix:mm(chef.face.gaze.value),mode:q.mode}
    if(pad.name==='plateau'&&q.age>=.536&&q.age<1.455){
       const scale=pad.getWorldScale(V()).y
       const support=skin(pad)
       support.update()
       const gap=(mesh,sample=5,signed=false)=>round(1000*scale*support.gap(mesh,.098/scale,sample,signed))
       measure.feet=['PadBackL','PadBackR'].map(key=>gap(node(key),fast?5:2))
       measure.coat=gap(node('Coat'),fast?28:7,true)
       measure.touch=gap(hand,fast?5:1,true)
       measure.cross=gap(hand,fast?5:1)
       const sleeve=s>0?'Left':'Right',origin=bone(sleeve+'Hand')
       const arm=bone(sleeve+'ForeArm').sub(origin).normalize()
       const v=V(),list=hand.geometry.attributes.position
       let clearance=999,closest
       for(let k=0;k<list.count;k+=fast?7:1){
          const pt=convert(v.fromBufferAttribute(list,k).applyMatrix4(hand.matrixWorld)).sub(origin).multiplyScalar(1000)
          const u=pt.dot(arm)
          const r=pt.addScaledVector(arm,-u).length()
          const d=Math.max(r-60.4,29-u,u-111)
          if(d<clearance){clearance=d;closest=[Math.round(u),Math.round(r)]}
       }
       measure.cuff=round(clearance);measure.at=closest
    }
    if(!fast){
       face.update()
       const unit=head.getWorldScale(V()).x
       const d=name=>1000*unit*face.gap(node(name),.083/unit,13)
       measure.distance=round(Math.min(...points.map(d)))
       if(v?.brush){
          measure.noseGap=round(1000*unit*face.gap(node('Nose'),.083/unit,2,true))
          measure.cheek=round(d('Cheeks'))
          measure.goal=world('greetingPoint')
       }
    }
    return measure
 }
}
