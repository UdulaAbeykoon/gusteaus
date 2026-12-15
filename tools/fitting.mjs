// Costume turntable in restaurant lighting. Shoot level with the shoulder
// through a reach, a raised arm, a step, and a working pose on both sides.
import {play} from './kitchen-live.mjs'
const [name='fitting',...args]=process.argv.slice(2)
const dense=args.includes("full")
await play(name,async (p,shot,dir)=>{
 await p.evaluate(()=>{const {run:r}=paris;r.warp('kitchen');r.clock=0;paris.still(1/60,true)})
 const step=async (n,name,i=0,a=0,h=.05,length=.94,up=.036,field=33)=>{
    await p.evaluate(({n,i,a,h,length,up,field})=>{
       const {run:r,engine:e}=paris
       for(let j=0;j<n;j++)paris.sample(1/60)
       paris.still(1/60,true)
       const root=e.crew.linguini.root.parent
       let coat
       root.traverse(o=>{if(o.name===['Linguini','Colette','Horst','Skinner'][i]+' · veste')coat=o})
       const v=root.position.clone()
       const joint=k=>coat.skeleton.bones.find(b=>b.name===k)
       const focus=joint('Spine').getWorldPosition(v)
       focus.y+=up
       const offset=v.clone().set(length*Math.sin(a),h,length*Math.cos(a))
       const frame=coat.parent.getWorldQuaternion(coat.parent.quaternion.clone())
       r.inspection={eye:offset.applyQuaternion(frame).add(focus).toArray(),at:focus.toArray(),field,hide:false}
       paris.still(1/60,true)
    },{n,i,a,h,length,up,field})
    await shot(name)
 }
 const key=p.keyboard
 if(!args.includes('short')){
    for(let i=0;i<4;i++){
       await step(5,'front'+i,i,i===2?-.28:i===3?-.387:.19,i===2?.267:.13,i===2?.791:i===3?.773:1.037,.047,i>=2?45:37)
       if(dense){
          await step(0,'back'+i,i,2.74,.244,.944,.064)
          await step(0,'near'+i,i,-.822,.272,.879,.098)
       }
    }
 }
 await p.evaluate(()=>{const {run:r}=paris;r.warp('kitchen');r.clock=0;r.inspection=null;paris.still(1/60,true)})
 await key.down('Enter')
 await step(34,'reach',0,-.348,.386)
 await step(71,'hello',0,-.426)
 await step(0,'side',0,.587,.137)
 if(dense)await step(0,'reverse',0,2.83,.317)
 await key.down('w')
 await step(54,'kiss',0,-.127,.278,.893,.063)
 await step(0,'neck',0,.291,.212,.689,.151,31)
 await key.up('w');await key.up('Enter')
 await step(66,'up',0,.104,.037,1.151,.138)
 await step(21,'toque',0,-.903,.149,1.156,.131)
 await step(61,'walk',0,-.36,.198,1.036,.056,42)
 await key.press('e')
 await step(73,'work',0,-.307,.123,1.06,.064,42)
 await key.down('e')
 await step(67,'chop',0,.583,-.033,1.142,.008,44)
},{width:1181,height:779})

