// Hold the cook on the same animation frame and compare overhead,
// three-quarter and side views at both shallow burners.
import {play} from './kitchen-live.mjs'
import {base,casseroles} from '../src/paris/house/layout.js'
const [id='view',list='0.79,1.07,1.41,1.65,-1.2',n='0',format='wide',steps='fan,move,layer,baste,glaze,dress,grab,up,hold']=process.argv.slice(2)
const site=casseroles[+n]
const portrait=format==='tall',options=portrait?{width:620,height:950}:{width:982,height:614}
await play(id,async(p,shoot)=>{
 await p.evaluate(site=>{
    const {run:r}=paris
    r.warp('kitchen');r.clock=0
    const q=r.chef,c=r.cooking
    q.board(r)
    for(let i=0;i<173;i++)r.step(1/60)
    Object.assign(q,site.stand);q.place(q)
    c.carry={type:'ingredients',types:[1,0,4]}
    for(let i=0;i<3;i++)r.step(1/60)
    c.open(r);paris.still(1/60,true)
 },site)
 let t=0
 for(const [mark,frame] of [['fan',39],['move',106],['lift',141],['layer',148],['release',157],['baste',342],['glaze',421],['finish',526],['done',536],['dress',552],['grab',594],['up',631],['hold',666],['end',687]]){
   const pan=await p.evaluate(({mark,k})=>{
      const {run:r,engine:e}=paris
      delete r.inspection
      for(let i=0;i<k;i++){
         if(mark==='dress'&&!i){r.cooking.change(1);r.cooking.open(r)}
         r.step(1/60,{use:!['fan','done','dress'].includes(mark)})
      }
      paris.still(1/60,true)
      const {work}=e.crew.hands
      return {state:r.cooking.state,pose:work?.bowl?.pos?.toArray()}
   },{mark,k:frame-t})
   t=frame
   if(!steps.split(',').includes(mark))continue
   const {x,y,z}=site
   const prep=frame<330,lift=mark==='grab'||mark==='up'||mark==='hold'
   let at=[x-(prep?.085:0),base+y+(prep?.129:.071),z+(prep?.117:0)]
   if(lift&&pan.pose)at=[site.stand.x-pan.pose[0],base+pan.pose[1]+.061,site.stand.z-pan.pose[2]]
   for(const [j,f] of list.split(',').entries()){
      if(f!=='real'){
        const [a,b=lift?.837:prep?.853:1.023,distance=prep?.761:lift?.712:.541]=f.split('/').map(Number)
        const D=distance+(portrait?.229:0)
        const {cos,sin}=Math
        const eye=[at[0]-D*sin(a)*cos(b),at[1]+D*sin(b),at[2]+D*cos(a)*cos(b)]
        await p.evaluate(v=>{paris.run.inspection=v;paris.still(1/60,true)}, {eye,at,field:portrait?47:39.8})
      }
      await shoot(mark+j)
   }
 }
},options)

