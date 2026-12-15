// Magnify the live perspective without moving the camera through the plate.
// Include side, low and reverse angles to see the moving lip and finger joints.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const id=process.argv[2]||'expression'
if(!/^[a-z0-9-]+$/.test(id))throw Error('Give a local folder name')
const dir='checks/'+id+'/'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const p=await b.newPage({viewport:{width:1200,height:750}})
const errors=[]
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
p.on('pageerror',e=>errors.push(e.message))
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
 await p.evaluate(()=>paris.freeze(true))
 const rows={}
 for(const [name,frame,yaw,pitch,zoom,aim] of [
  ['savour',137,-.097,.122,2.716],['lift',137,.371,.061,3.181,'Jaw'],
  ['beam',137,-.701,.065,3.417,'Jaw'],['laugh',153,-.191,.221,3.785,'Jaw'],
  ['sniff',42,.02,.21,2.684],['open',83,-.164,.16,2.73],['eye',106,-.121,.199,2.71],
  ['low',106,-.365,.014,3.151,'Jaw'],['front',106,-.891,.103,3.84,'Jaw'],
  ['mouth',106,.269,.071,4.046,'Jaw'],['back',112,-1.874,.177,2.36],
  ['hand',106,-.221,.112,4.189,'FrontPawR'],['side',106,.567,.033,3.89,'FrontPawR'],
  ['embrace',67,-.302,.107,3.72,'FrontPawR'],['set',42,-.131,.164,4.463,'FrontPawR'],
  ['leg',42,.223,.117,2.39,'BackArmR'],['foot',106,.223,.153,2.511,'BackArmR']
 ]){
  if(process.argv.length>3&&!process.argv.slice(3).includes(name))continue
  rows[name]=await p.evaluate(([frame,yaw,pitch,zoom,aim])=>{
   const {engine,run:r,still}=paris
   const {cam,root}=engine.subject()
   cam.clearViewOffset()
   cam.zoom=1
   r.warp('windowSide');r.clock=0
   still(1/60,true)
   for(let i=0;i<=frame;i++)r.step(1/60,{sniff:true})
   r.manual=3;r.atWindow=r.opening=0;r.yaw=yaw;r.pitch=pitch;r.zoom=.481
   cam.zoom=zoom
   still(1/60,true)
   const point=root.position.clone()
   if(aim){
      const o=root.getObjectByName(aim)
      o.localToWorld(point.set(0,aim==='Jaw'?-.077:0,aim==='Jaw'?-.109:-.06))
   }else root.getObjectByName('Head').localToWorld(point.set(0,.03,-.198))
   const {x,y}=engine.screen(point)
   cam.setViewOffset(innerWidth,innerHeight,innerWidth*(x-.5),innerHeight*(y-.5),innerWidth,innerHeight)
   still(1/60,true)
   return {frame,x,y,...engine.stats()}
  },[frame,yaw,pitch,zoom,aim])
  await p.screenshot({path:dir+name+'.jpg',quality:97})
 }
 writeFileSync(dir+'results.json',JSON.stringify(rows,null,2))
 console.log(Object.keys(rows).length+' expressions inspected')
 assert.deepEqual(errors,[])
}finally{await b.close()}

