// Validate shoe contact and the carriage of the tray in deformed meshes.
// Run without a browser. Both skinned levels and the remeshed gloves are
// sampled in the waiter's local frame, before perspective or postprocessing.
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {atBeat} from '../src/paris/house/promenade.js'
import {makePorter} from './porter-rig.mjs'
import {cloche} from '../src/paris/house/porteur.js'

const args=process.argv.slice(2)
const detailed=args.includes('detail'),other=args.includes('low')
const man=await makePorter(),{rig,root}=man
const mesh=man.meshes[+other]
const inv=new Matrix4(),w=new Matrix4()
const a=mesh.geometry.attributes.position,u=new Vector3(),point=new Vector3()
const legs=[[],[]],arms=[],summary={}
for(let i=0;i<a.count;i++){
   u.fromBufferAttribute(a,i);u.y+=1;u.multiplyScalar(.9)
   if(u.y<.136)legs[u.x<0?0:1].push(i)
   if(u.y>.903&&u.y<1.491)arms.push(i)
}
const n=a=>+a.toFixed(3)
function log(name,amount,q){
 const row=summary[name]??={min:Infinity,max:-Infinity}
 amount*=1000
 if(amount<row.min){row.min=amount;row.lo=q}
 if(amount>row.max){row.max=amount;row.hi=q}
}
let count=0
const cuff=rig.nodes.LeftForeArm.children.find(c=>!c.isBone)
const fingers=rig.arms.map(o=>o.hand.children[0])
const palm=(p,o)=>{
 const a=o.geometry.attributes.position
 w.multiplyMatrices(inv,o.matrixWorld)
 let highest=-1
 for(let i=0;i<a.count;i++){
    u.fromBufferAttribute(a,i).applyMatrix4(w).sub(p.tray)
    const r=Math.hypot(u.x,u.z)
    if(r<cloche.base)highest=Math.max(highest,u.y-.421*Math.max(0,r-.141))
 }
 return highest
}
const hand=(p,o)=>{
 const a=o.geometry.attributes.position
 w.multiplyMatrices(inv,o.matrixWorld)
 const tilt=p.tilt.clone().invert()
 let space=Infinity,post=Infinity,dome=Infinity
 for(let i=0;i<a.count;i++){
    u.fromBufferAttribute(a,i).applyMatrix4(w).sub(p.hook).applyQuaternion(tilt)
    const d=Math.hypot(u.y,u.z,Math.max(0,Math.abs(u.x)-.066))
    space=Math.min(space,d-cloche.radius)
    post=Math.min(post,Math.hypot(Math.abs(u.x)-.066,u.z,Math.max(0,-u.y-.051,u.y))-.0051)
    const h=Math.hypot(u.x,u.z)
    const hit=.057+.102*Math.sqrt(Math.max(0,1-(h/.137)**2))
    if(h<.136)dome=Math.min(dome,cloche.handle+u.y-hit)
 }
 if(p.touch>.999)log('grasp',space,p.q)
 if(p.present>.4){
    log('clear',space,p.q)
    if(isFinite(dome))log('dome',dome,p.q)
    log('poles',post,p.q)
 }
}
const per=+(args.find(x=>+x)||12)
for(let index=0;index<86*per;index++){
 const q=index/per
 const p=man.place(atBeat(q))
 root.updateMatrixWorld(true)
 mesh.skeleton.update()
 inv.copy(root.matrixWorld).invert()
 const m=new Matrix4().multiplyMatrices(inv,mesh.matrixWorld)
 for(let j=0;j<2;j++){
    let min=2
    const {air}=p.feet[j]
    const foot=rig.legs[j],arm=rig.arms[j]
    for(const i of legs[j]){
       mesh.getVertexPosition(i,u).applyMatrix4(m)
       min=Math.min(min,u.y)
    }
    if(air<.0001)log('plant',min,q)
    log('floor',min,q)
    log('arm',arm.sample.margin,q)
    log('leg',foot.sample.margin,q)
    const cos=rig.point(arm.n+'Hand').sub(arm.sample.mid).normalize().dot(point.set(0,1,0).applyQuaternion(arm.quat))
    log('angle',Math.acos(Math.max(-1,Math.min(1,cos)))*.18/Math.PI,q)
 }
 if(detailed||q>29&&q<43||index%9===0){
    log('palm',-palm(p,fingers[1]),q)
    let peak=-1
    cuff.traverse(o=>{if(o.isMesh)peak=Math.max(peak,palm(p,o))})
    log('cuff',-peak,q)
    hand(p,fingers[0])
    let tray=2
    for(const i of arms){
       mesh.getVertexPosition(i,u).applyMatrix4(m).sub(p.tray)
       if(Math.abs(u.y)>.084)continue
       const r=Math.hypot(u.x,u.z)
       const hi=.42*Math.max(0,r-.141)
       tray=Math.min(tray,Math.max(r-.186,u.y-hi-.023,hi-u.y))
    }
    log('suit',tray,q)
 }
 count++
}
console.log(other?'Distant':'Close',count,'frames, distances in mm or degrees, min/max @ step')
for(const [key,row] of Object.entries(summary))console.log(key,n(row.min),n(row.max),'@',n(row.lo),n(row.hi))
if(args.includes('strict')){
 for(const key of ['arm','leg','suit','cuff','palm','dome','poles','clear'])assert.ok(summary[key].min>-.15,key)
 assert.ok(summary.angle.max<26)
 assert.ok(summary.plant.max<(other?1.6:1.45)&&summary.floor.min>-1.45)
 assert.ok(summary.grasp.max<.6)
}
