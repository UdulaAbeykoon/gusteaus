import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
const [id='crew-frame',...args]=process.argv.slice(2)
const tall=args.includes('portrait'),{PI}=Math
const [width,height]=tall?[452,980]:[1224,746]
await play(id,async(p,shot,dir)=>{
 let key=0
 const render=async(name,poses)=>{
    await p.click('#pause');await p.click('#meet-'+name)
    await p.evaluate(()=>{for(let k=0;k<11;k++)paris.sample(1/60);paris.still(1/60,true)})
    for(let [eye,at,field,dist=1] of poses){
       const spec=typeof eye==='number'?null:{eye:[eye[0],eye[1]+base,eye[2]],at:[at[0],at[1]+base,at[2]],field,hide:false}
       await p.evaluate(({spec,a,pitch,dist})=>{
          const r=paris.run
          r.inspection=spec
          if(!spec){r.yaw=a;r.pitch=pitch;r.zoom=dist;r.introduction=null}
          paris.still(1/60,true)
       },{spec,a:eye,pitch:at,dist})
       await shot(String(key++))
    }
    await p.evaluate(()=>{paris.run.inspection=null})
 }
 await render('colette',[
   [[2.455,1.27,4.091],[1.734,1.231,2.975],43],
   [[2.183,1.29,3.977],[1.686,1.206,2.972],50],
   [[1.434,1.27,3.914],[1.701,1.227,2.982],49],
   [[2.798,1.34,3.96],[1.761,1.228,2.998],47],
   [-.32,.15],[-.853,.212,null,1.38]
 ])
 await render('horst',[
   [[-2.272,1.326,-6.299],[-1.373,1.264,-6.03],59],
   [[-2.124,1.33,-6.427],[-1.366,1.263,-6.064],64],
   [[-2.316,1.387,-6.399],[-1.393,1.266,-6.093],56],
   [[-.394,1.347,-6.423],[-1.376,1.306,-6.065],51],
   [1.923,.178],[2.041,.289,null,1.206]
 ])
 await render('skinner',[
   [[-3.16,1.352,-6.377],[-3.961,1.243,-5.986],54],
   [[-3.238,1.261,-6.299],[-3.97,1.242,-5.955],54],
   [[-4.851,1.322,-6.25],[-3.943,1.242,-5.926],57],
   [[-3.279,1.314,-6.393],[-3.966,1.242,-5.931],52],
   [-2.09,.214],[2.019,.141,null,1.205]
 ])
},{width,height,query:'?test'})

