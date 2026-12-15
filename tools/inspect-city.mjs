import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync} from 'node:fs'
import {kitchen,dining,home} from '../src/paris/map.js'
const folder=process.argv[2]||'hero'
if(!/^[a-z0-9_-]+$/i.test(folder))throw Error('Expected the name of a local checks folder')
mkdirSync('checks/'+folder,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
let errors=0
page.on('pageerror',e=>{errors++;console.error(e.message)})
page.on('console',m=>{if((m.type()==='error'||m.type()==='warning')&&errors++<2)console.log(m.text().slice(0,813))})
try{
 await page.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await page.waitForFunction(()=>!!window.paris)
 await page.evaluate(()=>paris.freeze(true))
 await page.waitForTimeout(777)
 const snap=async name=>page.screenshot({path:'checks/'+folder+'/'+name+'.jpg',quality:97})
 for(const [label,angle,pitch,zoom,t,state,place] of [
   ['front',Math.PI,.036,.683,.57],['three',2.496,.094,.691,1.2],['profile',1.62,.056,.651,2],
   ['sniff',2.08,.12,.614,5.61,'sniff'],['rear',0,.236,.73,3.68],
   ['running',2.54,.177,.642,.38,'run'],['step',1.652,.132,.64,.172,'run'],
   ['heel',1.568,.13,.61,.463,'run'],['back',0,.144,.847,.217,'run'],
   ['leap',1.891,.127,.766,.233,'jump'],['spring',-.59,.319,.76,.394,'jump'],
   ['kneel',2.394,.3,.537,.06,'run'],['salon',2.42,.031,.691,.539,'idle',dining],
   ['roof',2.447,.016,.481,1.843,'idle',home],['prance',0,.118,.86,.328,'run',home],
   ['hero',2.46,.037,1,.03],['smile',2.639,.097,.484,5.519,'sniff']
 ]){
   await page.evaluate(({place,angle,pitch,zoom,t,state})=>{
      const {run:r,still}=paris
      r.reset({...place,yaw:place.yaw,facing:place.yaw})
      r.clock=0
      if(state==='jump')r.jump()
      for(let j=0;j<Math.round(t*120);j++)r.step(1/120,{z:state==='run'||state==='jump'?1:0,sniff:state==='sniff'})
      r.yaw=r.facing-angle
      if(state==='idle'&&place.z===0)r.yaw=place.yaw-angle
      if(place.x===0&&place.z===3.505&&!['run','jump'].includes(state)){r.yaw=.044;r.facing=angle+.044}
      r.pitch=pitch;r.zoom=zoom;r.manual=3
      still(1/60,true)
   },{place:place||kitchen,angle,pitch,zoom,t,state})
   await snap(label)
 }
 console.log('WebGL issues',errors)
 if(errors)throw Error('Browser reported a shader or rendering issue. See log above.')
}finally{await browser.close()}
