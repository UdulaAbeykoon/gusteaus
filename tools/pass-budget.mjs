import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
const [id='pass-budget',...args]=process.argv.slice(2)
const portrait=args.includes('portrait')
await play(id,async(p,shoot,dir)=>{
 const rows={},stats={}
 await p.evaluate(skip=>{
   const {run:r,engine:e}=paris
   r.warp('kitchen');r.clock=0
   paris.still(1/60,true)
   const {cam,root}=e.subject()
   let scene=root
   while(scene.parent)scene=scene.parent
   window.budget=[]
   scene.traverse(o=>{
      if(!o.geometry||!o.material)return
      if(o.isReflector){
         window.glass=o
         if(skip)o.material.colorWrite=false
      }
      const path=[]
      for(let a=o;a&&a!==scene;a=a.parent)if(a.name)path.unshift(a.name)
      const draw=o.onBeforeRender,depth=o.onBeforeShadow
      const info={id:o.id,path:path.join('/'),g:o.geometry.id,mat:o.material.name||o.material.type,
         skeleton:o.isSkinnedMesh,light:o.material.customProgramCacheKey?.().slice(0,26)}
      function log(view){
         const geo=o.geometry
         const n=o.isInstancedMesh?o.count:geo.isInstancedBufferGeometry?geo.instanceCount:1
         const tri=Math.min(geo.drawRange.count,geo.index?.count??geo.attributes.position.count)*n/3
         budget.push({...info,view,n,tri,oid:o.parent?.id,xyz:o.matrixWorld.elements.slice(12,15)})
      }
      o.onBeforeRender=function(...a){draw.apply(this,a);log(a[2]===cam?'direct':'mirror')}
      o.onBeforeShadow=function(...a){depth.apply(this,a);log('depth')}
   })
 },args.includes('matte'))
 const read=async(name,n)=>{
    const row=await p.evaluate(n=>{
       const {run:r,engine:e}=paris
       for(let i=0;i<n;i++)paris.sample(1/60)
       budget.length=0
       paris.still(1/60,true)
       const {cam}=e.subject(),g=window.glass
       return {list:budget,...e.stats(),state:r.cooking.state,rot:cam.quaternion.toArray(),fov:cam.fov,aspect:cam.aspect,
          mirror:g?.visible?{xyz:g.position.toArray(),size:g.scale.toArray()}:null}
    },n)
    const {calls,tris,list}=row
    rows[name]=row
    stats[name]={triangles:Math.round(tris/1000),calls,profile:{}}
    for(const v of ['direct','mirror','depth']){
       const items=list.filter(o=>o.view===v)
       const k=items.reduce((sum,o)=>sum+o.tri,0)
       stats[name].profile[{direct:'frame',mirror:'reflection',depth:'shadow'}[v]]={K:Math.round(k/1000),draw:items.length}
    }
    if(!args.includes('silent'))await shoot(name)
 }
 const press=k=>p.keyboard.press(k),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
 await read('counter',1)
 await down('Enter')
 await read('leap',31);await read('lift',27);await read('palm',63)
 await down('w');await read('kiss',51);await up('w');await up('Enter')
 await read('climb',29);await read('top',23);await read('walk',89)
 if(args.includes('lining'))await read('listen',68)
 await press('q');await read('inside',55)
 await press('e');await read('board',42)
 await down('e');await read('cut',39);await read('pack',131);await up('e')
 await read('stand',85);await down('w');await down('a');await read('move',57);await up('a');await read('stop',25);await up('w')
 await read('stove',23);await down('e');await read('pour',74);await read('stir',82);await up('e')
 await press('x');await read('flavour',136)
 await press('j');await read('dining',48)
 fs.writeFileSync(dir+'/slices.json',JSON.stringify(rows))
 fs.writeFileSync(dir+'/stats.json',JSON.stringify(stats,null,2))
 console.table(Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,{K:v.triangles,calls:v.calls,...Object.fromEntries(Object.entries(v.profile).map(([s,p])=>[s,p.K]))}])))
},{...portrait?{width:422,height:838}:{width:1440,height:900}})

