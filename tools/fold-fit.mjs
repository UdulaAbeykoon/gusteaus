// Measure the moving hands against the opposing upper and lower sleeves.
// All readings in mm in the counter frame. Use the live articulated grips
// and a tapered centreline model for the compressible jacket.
import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [id='fold-fit',...args]=process.argv.slice(2)
const dense=args.includes('dense')
await play(id,async(p,shoot,dir)=>{
 const data=await p.evaluate(({dense,args})=>{
    const {run:r,engine:e}=paris
    r.warp('windowSide');r.clock=0
    for(let i=0;i<68;i++)r.step(1/60,{z:1})
    for(let i=0;i<22;i++)r.step(1/60,{})
    paris.still(1/60,true)
    const {root}=e.subject()
    let scene=root
    while(scene.parent)scene=scene.parent
    const cook=scene.getObjectByName('Commis'),block=cook.parent
    const V=(x=0,y=0,z=0)=>root.position.clone().set(x,y,z)
    const pt=q=>block.worldToLocal(q).multiplyScalar(1000)
    const coord=k=>pt(cook.getObjectByName(k).getWorldPosition(V()))
    const fmt=p=>p.toArray().map(Math.round)
    const clamp=t=>Math.max(0,Math.min(1,t))
    const round=n=>Math.round(n*10)/10
    const measure=(arm,elbow,wrist)=>{
       const upper=elbow.clone().sub(arm),fore=wrist.clone().sub(elbow)
       const sq=upper.lengthSq(),sq2=fore.lengthSq(),gap=V(),gap2=V()
       return (v,r=0)=>{
          const s=clamp(upper.dot(gap.copy(v).sub(arm))/sq)
          const t=Math.min(.86,Math.max(0,fore.dot(gap2.copy(v).sub(elbow))/sq2))
          return Math.min(gap.addScaledVector(upper,-s).length()-(76-13*s),
             gap2.addScaledVector(fore,-t).length()-(65+6*Math.sin(Math.PI*t)-18*t*t))-r
       }
    }
    function arm(side){
       const a=coord(side+'Arm'),b=coord(side+'ForeArm'),c=coord(side+'Hand')
       const glove=cook.getObjectByName(side+'Hand').children.flatMap(o=>o.children).find(o=>o.isMesh&&o.visible)
       const fingers=V(0,1).transformDirection(glove.parent.matrixWorld).applyQuaternion(block.getWorldQuaternion(root.quaternion.clone()).invert())
       const bent=fingers.angleTo(c.clone().sub(b))*180/Math.PI
       const vertices=glove.geometry.attributes.position
       const m=block.matrixWorld.clone().invert().multiply(glove.matrixWorld)
       const v=V()
       const check=other=>{
          let minimum=Infinity,tipNear=Infinity,sideNear=Infinity,best=null,tip=null
          for(let j=0;j<vertices.count;j+=dense?1:5){
             v.fromBufferAttribute(vertices,j).applyMatrix4(m).multiplyScalar(1000)
             const d=other.dist(v)
             if(d<minimum){minimum=d;best=fmt(v)}
             const projection=fingers.dot(v)-fingers.dot(c)
             if(projection>102&&d<tipNear){tipNear=d;tip=fmt(v)}
             if(projection<=76)sideNear=Math.min(d,sideNear)
          }
          let gap=Infinity
          for(let j=0;j<=54;j++){
             const t=.878*j/54
             const thickness=65+6*Math.sin(Math.PI*t)-18*t*t
             gap=Math.min(gap,other.dist(v.lerpVectors(b,c,t),thickness))
          }
          return {gap:round(gap),hand:round(minimum),tip:round(tipNear),base:round(sideNear),bent:round(bent),best,finger:tip,wrist:fmt(c),elbow:fmt(b)}
       }
       return {check,dist:measure(a,b,c),c}
    }
    const ticks=args.find(q=>q.startsWith('marks='))?.slice(6).split(',').map(Number)
    const keys=ticks||Array.from({length:dense?347:87},(_,i)=>i*(dense?1:4))
    const rows=[]
    let prev
    for(const k of keys){
       const time=k/60
       r.interaction.reprimand={age:time,stolen:args.includes('stolen')}
       r.clock=1.5+time
       e.crew.update(r,true,true)
       block.updateWorldMatrix(true,true)
       const left=arm('Left'),right=arm('Right')
       const a=left.check(right),b=right.check(left)
       const step=prev?round(Math.max(prev.left.c.distanceTo(left.c),prev.right.c.distanceTo(right.c))*60/(k-prev.k)):0
       rows.push({k,a,b,step})
       prev={k,left,right}
    }
    return rows
 },{dense,args})
 fs.writeFileSync(dir+'/notes.json',JSON.stringify(data))
 const low=(a,f)=>a.reduce((p,q)=>f(q)<f(p)?q:p)
 const print=o=>[o.hand,o.tip,o.gap,o.base,o.bent].join(' ')
 if(!args.includes('quiet'))for(const row of data)console.log(row.k,print(row.a),'|',print(row.b),row.step)
 for(const [name,f] of Object.entries({hand:r=>Math.min(r.a.hand,r.b.hand),gap:r=>Math.min(r.a.gap,r.b.gap),bend:r=>-Math.max(r.a.bent,r.b.bent),speed:r=>-r.step})){
    const w=low(data,f)
    console.log(name,f(w),'@',w.k)
 }
 if(args.includes('strict')){
    const folded=data.filter(r=>r.k>=102&&r.k<=230)
    assert.ok(folded.length)
    for(const r of data){
       assert.ok(r.step<2100,'Unnatural wrist speed at '+r.k)
       for(const arm of [r.a,r.b]){
          assert.ok(arm.bent<=81,'Overextended wrist at '+r.k)
          assert.ok(arm.hand>=-18&&arm.gap>=-11,'Hands or sleeves pass through at '+r.k)
       }
    }
    for(const r of folded)for(const arm of [r.a,r.b]){
       assert.ok(arm.bent<=37&&arm.gap<=3,'Sleeve separation at '+r.k)
       assert.ok(arm.hand<=3&&arm.tip<=12,'Hand lost contact at '+r.k)
    }
 }
},{width:810,height:514})

