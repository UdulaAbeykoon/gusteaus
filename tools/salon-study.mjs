// Lighting and cloth check. A head-height and rat-height view is recorded
// directly from the live stage for each place. No change to the game camera.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {base,seats,tables,dining} from '../src/paris/house/layout.js'
import {tableside} from '../src/paris/house/reservations.js'
const b=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const p=await b.newPage({viewport:{width:1440,height:900}})
const id=process.argv[2]||'dinner',filter=process.argv.slice(3)
if(!/^[\w-]+$/.test(id))throw Error('Expected local directory name')
const dir='checks/'+id+'/'
mkdirSync(dir,{recursive:true})
const errors=[]
p.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,410))})
p.on('pageerror',e=>errors.push(e.message.slice(0,420)))
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden||!document.getElementById('fallback').hidden,null,{timeout:56000})
 if(!await p.evaluate(()=>!!window.paris))throw Error(errors[0]||await p.locator('#fallback').textContent())
 await p.evaluate(()=>paris.freeze(true))
 const rows={},frames={
    partition:[[-12.7,1.433,.015],[-8.342,1.817,0],54],
    setting:[[-19.084,1.143,-3.533],[-18.311,.962,-4.276],46],
    serve:[],aisle:[[-10.11,.314,-.16],[-17.94,1.21,0],51],hall:[[-10,1.686,0],[-17.99,1,0],55],
    front:[[-17.062,1.231,.081],[-13.88,1.041,1.91],35],
    youth:[[-23.76,1.429,-.224],[-21.87,.918,-1.91],39],
    senior:[[-15.103,1.197,-2.827],[-14.804,.99,-4.682],46],
    silver:[[-13.185,1.411,-3.507],[-14.66,1.121,-4.53],42],
    left:[[-14.627,1.238,4.48],[-14.128,.916,1.822],37],
    friend:[[-14.525,1.126,-.405],[-14.336,.961,1.79],45],
    floor:[[-13.099,.189,.43],[-14.265,.457,1.836],37],
    walk:[[-16.547,.143,.243],[-13.876,.341,1.717],41],
    window:[[-13.425,.314,-2.777],[-14.731,.448,-4.686],37]
 }
 for(const {id,model,table,chair} of tableside){
   const c=seats(tables[table])[chair]
   const pt=(x,y,z)=>[c.x-x*c.dz-c.dx*z,y,c.z+x*c.dx-c.dz*z]
   const eye=({'teacher':1.379,judge:1.314,'business-woman':1.26,'elderly-man':1.311,'elderly-woman':1.294,man:1.333})[model]
   const s=chair===1?-1:1
   frames[id]=[pt(s*.33,1.121,1.253),pt(0,1.057,.175),35]
   frames[id+'Face']=[pt(s*.226,eye-.026,.703),pt(0,eye,.072),29]
   frames[id+'Side']=[pt(s*1.192,.832,.249),pt(0,.841,.21),38]
   frames[id+'Foot']=[pt(s*.741,.18,.357),pt(0,.249,.144),37]
   frames[id+'Hands']=[pt(s*.429,1.282,.79),pt(0,.967,.303),32]
   frames[id+'Sip']=[pt(-.138,1.332,.716),pt(.032,1.316,.333),27]
   frames[id+'Lip']=[pt(.375,1.29,.394),pt(.033,1.31,.333),24]
   frames[id+'Bowl']=[pt(.249,1.031,.748),pt(0,.822,.576),32]
   frames[id+'Read']=[pt(-.162,1.112,.167),pt(0,.926,.474),40]
   frames[id+'Lap']=[pt(s*.621,.783,.61),pt(0,.612,.276),37]
 }
 const clocks=(process.env.CLOCK||'1.4').split(',').map(Number)
 for(const [key,frame] of Object.entries(frames))for(const clock of clocks){
   const label=clocks.length===1?key:key+'-'+Math.round(clock*60)
   if(filter.length&&!filter.includes(key))continue
   rows[label]=await p.evaluate(({frame,label,base,dining,clock})=>{
     const {run:r,still,engine}=paris,{cam,root}=engine.subject()
     let scene=root
     while(scene.parent)scene=scene.parent
     for(const o of root.children)o.visible=frame.length===0
     scene.getObjectByName('Paw shadows').material.visible=frame.length===0
     if(frame.length===0){
       r.reset(dining);r.clock=clock
     }else{
       const [[x,y,z],[a,b,d],fov]=frame
       r.reset({x:a,y:base+b-.133,z:d,yaw:Math.atan2(a-x,z-d),pitch:0,facing:0})
       r.manual=9;r.clock=clock;r.opening=r.atWindow=0
       // The camera target is a point in space, not a player.
       for(const actor of engine.guestPose().company)actor.sample(clock)
       const look=Object.getPrototypeOf(Object.getPrototypeOf(cam)).lookAt
       cam.lookAt=()=>{
         cam.position.set(x,base+y,z)
         look.call(cam,a,base+b,d)
       }
       cam.zoom=1
       cam.updateProjectionMatrix=()=>{
          cam.fov=fov
          Object.getPrototypeOf(cam).updateProjectionMatrix.call(cam)
       }
     }
     still(1/60,true);still(1/60,true)
     const actors={}
     for(const g of scene.getObjectByName('Service du soir').children){
       const points={}
       for(const name of ['Head','LeftHand','RightHand','Spine','LeftArm','RightArm']){
          const o=g.getObjectByName(name)
          if(o)points[name]=o.getWorldPosition(root.position.clone()).toArray()
       }
       actors[g.name]=points
     }
     return {...engine.stats(),actors}
   },{frame,label,base,dining,clock})
   await p.screenshot({path:dir+label+'.jpg',quality:96})
 }
 writeFileSync(dir+'results.json',JSON.stringify(rows,null,2)+'\n')
 console.log('Dining room views',Object.keys(rows).length)
 assert.deepEqual(errors,[])
}finally{await b.close()}
