import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {base,chefs} from '../src/paris/house/layout.js'
const [id='aplomb',...args]=process.argv.slice(2),tall=args.includes('portrait')
const S=chefs.commis
await play(id,async(p,shoot,dir)=>{
 const data=[]
 await p.evaluate(({base,S})=>{
    const {run:r,engine:e}=paris
    r.warp('windowSide');r.clock=0
    for(let i=0;i<68;i++)r.step(1/60,{z:1})
    for(let i=0;i<22;i++)r.step(1/60,{})
    paris.still(1/60,true)
    const {root}=e.subject()
    let scene=root
    while(scene.parent)scene=scene.parent
    const chef=scene.getObjectByName('Commis'),body=scene.getObjectByName('Skinner · veste'),station=chef.parent
    const tool=scene.getObjectByName('Ciboulette')
    const p=root.position.clone()
    const v=()=>p.clone()
    const local=o=>station.worldToLocal(o.getWorldPosition(v())).toArray()
    const frame=()=>{
       const obj=t=>chef.getObjectByName(t)
       const names=['Spine','neck','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand']
       const parts=Object.fromEntries(names.map(k=>[k,local(obj(k))]))
       const hands=['Left','Right'].map(k=>{
          const [a,b,c]=['Arm','ForeArm','Hand'].map(n=>v().fromArray(parts[k+n]))
          const fore=c.clone().sub(b),arm=b.clone().sub(a)
          const angle=fore.angleTo(arm)
          const mesh=obj(k+'Hand').children.flatMap(o=>o.children).find(o=>o.isMesh&&o.visible)
          const localPt=p=>station.worldToLocal(mesh.localToWorld(p)).sub(c)
          return {upper:arm.length(),lower:fore.length(),angle,palm:mesh?.name,
             fingers:mesh?localPt(v().set(0,.06,0)).normalize().toArray():null}
       })
       return {parts,hands,tool:local(tool),state:r.interaction.reprimand?.age,t:r.clock}
    }
    window.poseTest=(k,cue,inspection)=>{
       for(let j=0;j<k;j++)paris.sample(1/60)
       if(cue){
          r.clock=cue.t??r.clock
          if(cue.event)r.interaction.reprimand={...cue.event}
       }
       r.inspection=inspection?{eye:[inspection.eye[0],base+inspection.eye[1],inspection.eye[2]],
           at:[inspection.at[0],base+inspection.at[1],inspection.at[2]],field:inspection.field,hide:!inspection.show}:null
       paris.still(1/60,true)
       return frame()
    }
 },{base,S})
 const cameras={
    three:{eye:[-4.464,1.234,-6.413],at:[-3.815,1.218,-5.619],field:56.4},
    front:{eye:[-3.917,1.266,-6.452],at:[-3.817,1.347,-5.626],field:66.6},
    side:{eye:[-2.886,1.25,-5.933],at:[-3.765,1.212,-5.712],field:51.4},
    upper:{eye:[-3.876,1.994,-6.198],at:[-3.806,1.073,-5.704],field:48.2},
    full:{eye:[-4.611,1.361,-4.51],at:[-3.758,1.231,-5.601],field:51.7},
    close:{eye:[-4.293,1.421,-6.378],at:[-3.807,1.326,-5.609],field:44.1},
    angle:{eye:[-4.833,1.157,-6.416],at:[-3.941,1.414,-5.733],field:64.8,show:true},
    closer:{eye:[-4.687,1.133,-6.41],at:[-3.961,1.381,-5.764],field:71,show:true},
    across:{eye:[-3.542,1.148,-6.41],at:[-3.967,1.374,-5.788],field:85,show:true},
    edge:{eye:[-3.374,1.159,-6.397],at:[-3.949,1.383,-5.759],field:78.1,show:true},
    deep:{eye:[-3.894,1.101,-6.433],at:[-3.983,1.436,-5.732],field:94.55,show:true},
    lower:{eye:[-3.951,1.074,-6.433],at:[-3.973,1.441,-5.759],field:89.31,show:true},
    play:null
 }
 if(args.includes('call'))await p.keyboard.press('q')
 const frames=args.find(s=>s.startsWith('marks='))?.slice(6)?.split(',').map(Number)||[0]
 const views=args.find(s=>s.startsWith('views='))?.slice(6)?.split(',')||['three','front','side','upper']
 let start=0
 for(const k of frames){
    for(const name of views){
       const row=await p.evaluate(({j,cue,cam})=>poseTest(j,cue,cam),{j:k-start,cue:null,cam:cameras[name]})
       if(name===views[0])data.push({...row,k})
       start=k
       if(!args.includes('quiet'))await shoot(name+k,args.includes('hud'))
    }
    fs.writeFileSync(dir+'/notes.json',JSON.stringify(data))
 }
},{width:tall?714:1312,height:tall?1253:820,query:args.includes('hud')?'?test':'?test&clean'})

