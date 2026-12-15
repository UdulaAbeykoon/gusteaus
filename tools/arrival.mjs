import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {kitchen} from '../src/paris/map.js'
import fs from 'node:fs'
const dir='checks/arrival'
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const p=await b.newPage()
p.on('console',m=>{if(m.type()==='error')console.warn(m.text().slice(0,492))})
p.on('pageerror',e=>console.error(e.message.slice(0,492)))
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&trace')
 await p.waitForFunction(()=>!!window.paris&&document.getElementById('cover').hidden)
 await p.evaluate(()=>paris.freeze(true))
 for(const [w,h,key] of [[1440,900,'w'],[714,1253,'p'],[854,854,'s'],[1920,840,'c'],[540,1192,'m']]){
   if(process.argv.length>2&&!process.argv.includes(key))continue
   await p.setViewportSize({width:w,height:h})
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
   for(const [n,yaw,tilt,dolly,face,x,z,t,stage] of [
       ['arrival',kitchen.yaw,kitchen.pitch,1,kitchen.facing,0,3.505,.62,'opening'],
       ['taste',kitchen.yaw,kitchen.pitch,1,kitchen.facing,0,3.505,5.567,'opening'],
       ['dish',.066,.458,.794,2.327,-.036,3.56,.419],
       ['low',.184,.241,1.06,2.278,0,3.505,3.095],
       ['chef',.286,.026,.97,2.686,0,3.505,1.315],
       ['look',.669,.184,1.073,2.753,0,3.505,.817],
       ['zoom',-.019,.362,.832,2.451,0,3.505,.817],
       ['spoon',-.132,.441,.82,2.461,.021,3.521,.95],
       ['tuck',-.316,.493,.742,2.137,.008,3.506,5.575],
       ['service',-.731,.478,.617,1.892,.037,3.46,5.221],
       ['circle',-.419,.752,.728,1.861,-.026,3.56,3.254],
       ['cook',.182,.286,.74,2.283,-.006,3.555,.813,'sniff'],
       ['down',.218,.491,.816,2.243,-.025,3.558,1.529,'low'],
       ['face',.073,.168,.821,2.689,.036,3.483,.93],
       ['portrait',-.166,.298,.904,2.163,-.017,3.549,.86],
       ['first',-.282,.39,.976,2.108,0,3.529,.86]
   ]){
     if(n!=='arrival'&&n!=='taste'&&['s','c','m'].includes(key))continue
     await p.evaluate(({n,yaw,tilt,dolly,face,x,z,t,stage})=>{
       const {run:r,still,engine}=paris
       engine.resize()
       r.warp('kitchen')
       r.opening=stage==='opening'?1:0
       r.pos.x=x;r.pos.z=z;r.yaw=yaw;r.pitch=tilt;r.facing=face;r.zoom=dolly
       r.manual=r.opening?0:10;r.clock=t
       if(stage==='sniff')r.sniff=1
       if(stage==='low'){r.stand=0;r.moving=.19}
       still(1/60,true)
     },{n,yaw,tilt,dolly,face,x,z,t,stage})
     await p.screenshot({path:dir+'/'+key+'-'+n+'.jpg',quality:96})
   }
 }
}finally{await b.close()}
