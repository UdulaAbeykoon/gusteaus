import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {base} from '../src/paris/house/layout.js'
import {serviceStep,atBeat} from '../src/paris/house/promenade.js'

const dir='checks/'+(process.argv[2]||'service'),filter=process.argv.slice(3)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:1280,height:800}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,540))})
const stats={}
mkdirSync(dir,{recursive:true})
const poses={
  aisle:[17.7,0,2.437,0,-.318],
  front:[18.322,-.137,1.713,.794,-.049],
  side:[19.93,1.476,.614,.686,-.121],back:[19.37,-1.114,-1.762,.554,-.213],
  toe:[17.407,.569,.121,.02,-.117],stride:[18,-.778,.433,0,-.102],
  shoulder:[18.5,.167,1.067,1.283,-.113],
  head:[17.9,.168,.611,1.453,-.021],
  belle:[31,0,1.427,.74,-.296],
  plate:[32,.178,.815,1.195,-.026],grip:[33.02,.138,.697,1.239,-.013],
  lift:[33.87,.214,1.027,1.107,-.044],ribbon:[34.433,-.14,.979,1.154,.108],
  cake:[36,.093,.807,1.203,.146],pour:[36.8,-.496,.811,1.013,-.316],
  judge:[34.198,-.526,1.497,.791,-.217],
  seam:[33.032,.088,.15,1.232,.074],
  salute:[36.047,.091,.579,1.407,.189],
  clean:[32.7,-.182,.252,1.371,.087],
  saluteBack:[36.8,.922,-.129,1.156,-.05],
  arc:[40.6,-.304,.676,1.391,.182],
  passing:[57.37,-.876,1.37,.787,-.251],
  north:[77,-.19,1.481,.911,-.119]
}
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden||!document.getElementById('fallback').hidden,null,{timeout:42000})
 if(!await p.evaluate(()=>!!window.paris))throw Error(errors.join(' '))
 await p.evaluate(()=>paris.freeze(true))
 for(const [key,[q,u,d,h,pitch]] of Object.entries(poses)){
    if(filter.length&&!filter.includes(key))continue
    const t=atBeat(q),w=serviceStep(t)
    const dx=Math.cos(w.yaw)*u+Math.sin(w.yaw)*d,dz=-Math.sin(w.yaw)*u+Math.cos(w.yaw)*d
    const yaw=Math.atan2(-dx,dz)
    const seed={x:w.x+dx,z:w.z+dz,y:base+h,yaw,pitch,facing:yaw}
    stats[key]=await p.evaluate(({seed,t})=>{
       const {run:r,engine:e}=paris
       const rig=e.subject()
       rig.root.traverse(o=>{if(o.geometry)o.layers.mask=0})
       r.reset(seed);r.clock=t;r.manual=40
       paris.still(1/60,true)
       const {waiter}=e.guestPose()
       return {q:waiter.frame.q,cam:e.stats().cam,foot:waiter.frame.feet}
    },{seed,t})
    await p.screenshot({path:dir+'/'+key+'.jpg',quality:96})
 }
 writeFileSync(dir+'/stats.json',JSON.stringify(stats))
 console.log(Object.keys(stats).length,errors.slice(0,3))
 assert.deepEqual(errors,[])
}finally{await browser.close()}
