import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
import {base,chefs} from '../src/paris/house/layout.js'
const [id='chef',who='0123',views='face,body,reach,side,behind,shoes']=process.argv.slice(2)
const names=['Linguini','Colette','Horst','Skinner']
import {startCook} from '../src/paris/cuisine/serviceFloor.js'
const roles=[startCook,chefs.baker,chefs.elder,chefs.commis]
await play(id,async(p,shoot,dir)=>{
  const out={}
  for(const n of who){
    const i=+n,role=roles[n],name=names[i]
    const state=await p.evaluate(({role,name,base,i})=>{
       const r=paris.run
       r.reset({x:role.x+1.17,y:base+.93,z:role.z+(role.sign||1)*.484,yaw:.02,pitch:.1,facing:0})
       r.clock=[1.67,.87,6.48,2.32][i]
       paris.still(1/60,true)
       const {root}=paris.engine.subject()
       let scene=root
       while(scene.parent)scene=scene.parent
       const obj=scene.getObjectByName(name)
       const loc=(o,a=[0,0,0])=>o.localToWorld(root.position.clone().fromArray(a)).toArray()
       const marker=loc(obj,[0,[130,116,125,108][i],61])
       const joints={}
       const actor=scene.getObjectByName(['Saucier','Pâtissière','Poissonnier','Commis'][i])
       for(const name of ['LeftHand','RightHand','LeftArm','RightArm','LeftForeArm','RightForeArm','Hips','neck','Head','LeftFoot'])joints[name]=loc(actor.getObjectByName(name))
       const mesh=actor.getObjectByName(name+' · veste')
       mesh.computeBoundingBox()
       return {marker,joints,box:mesh.boundingBox}
    },{role,name,base,i})
    out[name]=state
    const [x,y,z]=state.marker,S=role.sign||1
    const u=role.x,Y=base,Z=role.z
    const dist=i>1?.768:1
    const {RightHand:R,LeftHand:L}=state.joints
    const poses={
       face:[[x-.163*S,y+.056,z+S*.673*dist],[x,y+.021,z],37],
       body:[[u+S*.529,Y+1.683,Z+S*(i>1?.974:1.474)],[u,Y+1.442,Z+S*.061],i>1?78:53],
       reach:[[u+S*.516,Y+1.286,Z+S*.923],[u,Y+1.207,Z+S*.308],51],
       side:[[u-.911,Y+1.711,Z+S*.357],[u,Y+1.432,Z+S*.121],53],
       behind:[[u+.083,Y+1.316,Z-S*1.053],[u,Y+1.186,Z],62],
       shoes:[[u-.634,Y+.174,Z-S*.646],[u,Y+.291,Z],45],
       fingers:[[R[0]+.205,R[1]+.105,R[2]+S*.336],R,41],
       left:[[L[0]-.218,L[1]+.147,L[2]+S*.414],L,44],
       angle:[[x+.318*S,y-.167,z+S*.417],[x,y,z],41],
       hat:[[u+.246,Y+2.32,Z+.581*S],[x,y+.17,z],58]
    }
    for(const v of views.split(',')){
       const [eye,at,field]=poses[v]
       await p.evaluate(inspection=>{const r=paris.run;r.inspection=inspection;paris.still(1/60,true)}, {eye,at,field})
       await shoot(v+n)
    }
  }
  fs.writeFileSync(dir+'/tracking.json',JSON.stringify(out,null,2))
  console.log(Object.keys(out))
})
