import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import {home,summit,kitchen,dining} from '../src/paris/map.js'
const b=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const p=await b.newPage({viewport:{width:1440,height:900}})
let warnings=0;const errors=[]
fs.mkdirSync('checks/city',{recursive:true})
try{
 p.on('console',m=>{if(['error','warning'].includes(m.type())){if(warnings++<3)console.log(m.text().slice(0,1800));if(m.type()==='error')errors.push(m.text().slice(0,160))}})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,750))})
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test=1')
 await p.waitForFunction(()=>!!window.paris||!document.querySelector('#fallback').hidden,null,{timeout:35000})
 await p.waitForTimeout(940)
 const snap=async(name)=>{await p.screenshot({path:'checks/city/'+name+'.jpg',quality:95})}
 await snap('start')
 console.log('Ready',await p.evaluate(()=>[paris.view(),paris.engine.stats()]))
 await p.keyboard.press('Escape');await snap('pause');await p.keyboard.press('Escape')
 await p.keyboard.press('h')
 for(const [name,place,light] of [
 ['roof',home,1],['tower',summit,1],['summit',summit,0],['sunset',{x:0,y:23,z:80,yaw:-.29,pitch:-.016},0],
 ['kitchen',kitchen,1],['plate',{...kitchen,yaw:-.84,pitch:.27},1],
 ['dining',dining,1],['hall',{x:-13.462,y:16.14,z:.163,yaw:-1.44,pitch:-.221},1],
 ['table',{x:-17.866,y:16.906,z:4.224,yaw:1.404,pitch:.165},1],
 ['under',{x:-11.5,y:16.14,z:4.681,yaw:-1.626,pitch:-.141},1],
 ['range',{x:.424,y:16.14,z:.937,yaw:.697,pitch:-.417},1],
 ['island',{x:-2.718,y:17.06,z:-.167,yaw:.98,pitch:-.217},1],
 ['north',{x:.37,y:17.079,z:-6.261,yaw:-.665,pitch:-.04},1],
 ['wide',{x:.165,y:17.05,z:3.446,yaw:0,pitch:-.063},1],
 ['exit',{x:0,y:16.14,z:6.112,yaw:3.14,pitch:.014},1],
 ['doors',{x:-5.598,y:16.14,z:1.314,yaw:-1.128,pitch:-.209},1],
 ['town',{x:40,y:22.8,z:20,yaw:-.21,pitch:.31},1],['street',{x:-10,y:0,z:60,yaw:-.07,pitch:.08},1],
 ['sky',{x:-38,y:50,z:50,yaw:.28,pitch:.34},1],['dusk',{x:-38,y:44,z:50,yaw:.07,pitch:.22},0],
 ['pont',{x:0,y:.19,z:-35,yaw:1.31,pitch:.09},1],['portrait',{...home,yaw:Math.PI-.47,pitch:.08},1]
 ]){
   await p.evaluate(({place,light,name})=>{paris.scenario(place);paris.setLight(light);if(name==='portrait'||name==='plate')paris.run.zoom=.54;if(name==='wide')paris.run.zoom=2.41},{place,light,name})
   await p.waitForTimeout(127)
   await snap(name)
 }
 console.log('Errors',errors.slice(0,3),'Warnings',warnings)
 if(errors.length)process.exitCode=1
}finally{await b.close()}
