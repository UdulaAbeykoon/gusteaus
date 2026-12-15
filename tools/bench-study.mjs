// Controlled close-ups of the actual kitchen. All positions in metres.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {kitchen} from '../src/paris/map.js'
import {base} from '../src/paris/house/layout.js'
const b=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const p=await b.newPage({viewport:{width:1440,height:900}})
const id=process.argv[2]||'bench',filter=process.argv.slice(3)
if(!/^[\w-]+$/.test(id))throw Error('Expected local directory name')
const dir='checks/'+id+'/'
mkdirSync(dir,{recursive:true})
const errors=[]
p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text().slice(0,391))})
p.on('pageerror',e=>errors.push(e.message.slice(0,420)))
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden||!document.getElementById('fallback').hidden,null,{timeout:56000})
 if(!await p.evaluate(()=>!!window.paris))throw Error(errors[0]||await p.locator('#fallback').textContent())
 await p.evaluate(()=>paris.freeze(true))
 const rows={}
 const frames={
  sapin:[3.897,-4.614,2.427,.279,1.356,-.136,.714],
  cabinet:[6.119,-4.842,1.84,.397,1.279,-.097,.531],
  cabinetHaut:[6.066,-4.415,2.951,.093,1.403,-.152,.586],
  vitrine:[6.525,-5.418,1.693,.208,1.929,.136,.682],
  noel:[5.414,-1.672,3.247,.142,1.521,.067,.587],
  nord:[.148,-5.279,2.459,.089,-.163,.073,.743],
  plan:[5.127,-2.379,1.618,.246,1.093,-.21,.414],
  cheminee:[5.102,-1.62,.883,.42,1.571,-.128,.417],
  charbon:[5.683,-1.61,.906,.147,1.566,-.067,.831,1.491],
  buche:[5.691,-1.934,.888,.113,1.943,.079,1.379,1.017],
  joues:[5.798,-2.346,1.092,.142,1.131,-.213,.851,3.91],
  niche:[5.483,-1.544,.141,.274,1.496,.124,.598],
  arche:[5.24,-1.698,1.334,.149,1.499,-.411,.687],
  salle:[4.717,-1.269,.167,.188,1.682,-.36,.491],
  foyer:[4.477,-1.039,.511,.24,1.673,-.23,.492,3.571],
  bassin:[1.397,-6.164,.941,.083,-.035,.587,.566,.9],
  robinet:[1.397,-6.272,.941,.253,-.688,.019,1.28,.95],
  rinse:[1.393,-6.286,.941,.001,.627,.311,1.849,1.113],
  pass:[1.07,-6.114,.944,.057,1.395,.024,.76,.77],
  cuivre:[-2.658,-6.339,.94,.091,.314,.145,1.478],
  potage:[-1.374,-6.254,.944,.112,.32,.195,1.136],
  petit:[-1.372,-6.334,1.15,.131,.493,.519,.846,2.776],
  longe:[.246,-6.137,1.024,.035,1.544,.026,.78],
  start:[],taste:[],tomato:[.335,3.518,.91,.036,-.218,.197,2.57],
  skin:[.291,3.499,.91,.04,-.479,.029,4.86],
  garlic:[-.361,3.541,.91,.034,.158,.131,2.63],
  lemon:[-.336,3.581,.91,.034,.617,.201,4.53],
  sauce:[.108,3.684,.91,.026,-.235,.26,1.88],
  round:[.108,3.684,.91,.023,.157,.831,1.61],
  board:[.467,3.266,.91,.068,.137,.398,1.33],
  salt:[-.914,3.771,.91,.064,.72,.041,1.972],
  steel:[-.097,3.756,.91,.009,-.053,-.098,1.004],
  mise:[-.012,3.505,.91,.066,-.272,.194,.826],
  china:[1.739,3.569,.91,.054,-1.049,.077,.983],
  turning:[-5.622,-6.482,1.034,.032,-.013,.13,1.287],
  coupe:[-5.602,-6.422,.919,.06,-.56,.326,1.317],
  pastry:[-5.596,-6.493,1.034,.027,.127,.37,2.17],
  rolls:[-5.596,-6.493,1.034,.038,-.872,.26,1.719],
  retour:[-5.984,-6.474,1.068,.084,-.421,.043,.942],
  milk:[-6.076,-6.219,1.013,.023,-.096,.312,1.449],
  window:[-5.803,-6.004,.939,.032,.152,.399,1.307],
  simmer:[-5.423,-6.263,.939,.042,-.26,.13,1.549],
  knife:[-3.859,-5.961,.967,.071,1.168,.284,1.278,1.2],
  mince:[-3.859,-5.961,.967,.069,1.168,.284,1.278,1.317],
  guard:[-3.911,-5.878,.967,.086,2.713,.214,1.159,1.2],
  bend:[-3.806,-5.94,.967,.088,2.52,.924,1.394,1.35],
  forearm:[-3.874,-5.832,.967,.207,2.187,-.447,.716,1.2],
  stocks:[-3.102,-6.306,.967,.219,.218,-.216,.858],
  mat:[-3.102,-6.306,.967,.103,.218,.012,1.331],
  rail:[-3.45,-6.391,1.391,.132,.417,.027,.677],
  anse:[-1.194,-1.319,1.14,.131,-.915,.282,1.126],
  louche:[-1.433,-1.367,1.19,.179,-1.078,.097,.919],
  gout:[-1.516,-6.155,1.194,.074,1.788,.129,1.286],
  jus:[-1.573,-6.168,1.194,.074,1.93,.498,1.014,6.57],
  cuillere:[-1.226,-5.991,1.396,.023,-2.04,.192,.992,6.799],
  farce:[-1.569,-1.259,1.179,.14,1.561,.437,.698,3.02],
  pates:[1.306,2.967,.934,.093,.114,.382,.821],
  patlow:[1.306,2.979,.939,.021,-.389,.061,1.283,.87],
  patup:[1.306,2.979,.939,.021,-.389,.061,1.283,1.597],
  patfront:[1.306,3.052,.939,.017,.114,.272,1.994,1.767],
  patcross:[1.397,2.963,.939,.034,1.236,.012,1.472,2.073],
  patfar:[1.306,2.987,.943,.235,.103,.234,.446,2.47],
  roll:[1.306,2.967,.934,.065,-.641,.286,1.017,2.46],
  cut:[-4.175,-6.007,.967,.059,-1.729,.777,1.119],
  bread:[-4.726,-6.09,.939,.057,-.319,.194,1.353],
  herb:[-5.19,-6.365,.939,.147,.37,.069,1.749],
  towel:[-5.38,-6.271,.939,.013,-.319,.188,2.14],
  clove:[-4.87,-6.382,.939,.029,.82,.284,2.622],
  trivet:[-4.729,-5.898,.939,.091,2.23,.236,1.314],
  run:[-4.906,-6.114,.939,.02,1.456,.122,1.121],
  angle:[-4.341,-6.577,1.412,.17,1.123,-.098,.787],
  glass:[-4.447,-6.547,1.244,.22,.208,-.048,.583],
  fromRue:[-4.17,-7.418,1.174,.381,2.971,.19,.506],
  dip:[-4.612,-6.479,1.16,.119,1.412,-.19,1.04]
 }
 for(const [label,frame] of Object.entries(frames)){
   if(filter.length&&!filter.includes(label))continue
   rows[label]=await p.evaluate(({frame,label,base,kitchen})=>{
      const {run:r,still,engine}=paris,{cam,root}=engine.subject()
      cam.clearViewOffset();cam.zoom=1
      root.parent.getObjectByName('Paw shadows').material.visible=frame.length===0
      for(const o of root.children)o.visible=frame.length===0
      if(frame.length===0){
         r.reset(kitchen);r.opening=1;r.manual=0;r.facing=kitchen.facing;r.clock=label==='start'?1.4:0
         if(label==='taste')for(let n=0;n<106;n++)r.step(1/60,{sniff:true})
      }else{
         const [x,z,height,offset,yaw,pitch,f]=frame
         const y=base+height
         r.reset({x,y,z,yaw,pitch,facing:yaw})
         r.manual=5;r.atWindow=r.opening=0;r.zoom=.538;r.clock=frame[7]??1.4
         cam.zoom=f
         still(1/60,true)
         const target=engine.screen({x,y:y+offset,z})
         cam.setViewOffset(innerWidth,innerHeight,innerWidth*(target.x-.5),innerHeight*(target.y-.5),innerWidth,innerHeight)
      }
      still(1/60,true)
      let scene=root
      while(scene.parent)scene=scene.parent
      const staff={}
      for(const actor of ['Commis','Pâtissière','Saucier','Poissonnier']){
         const model=scene.getObjectByName(actor)
         const point=o=>o.getWorldPosition(root.position.clone()).toArray()
         const offset=point(model)
         const tools={}
         for(const side of ['Left','Right']){
            const joints=['Arm','ForeArm','Hand'].map(id=>model.getObjectByName(side+id))
            const [a,b,c]=joints.map(point)
            const mesh=joints[2].children.find(o=>o.children.some(v=>v.name&&v.isMesh))
            if(!mesh)continue
            const forward=root.position.clone().set(0,1,0).transformDirection(mesh.matrixWorld)
            const grip=root.position.clone().set(0,0,1).transformDirection(mesh.matrixWorld)
            const axis=root.position.clone().fromArray(c).sub(root.position.clone().fromArray(b)).normalize()
            tools[side]={a,b,c,forward:forward.toArray(),grip:grip.toArray(),bend:Math.acos(axis.dot(forward))*180/Math.PI}
         }
         staff[actor]={offset,tools}
      }
      return {...engine.stats(),staff}
   },{frame,label,base,kitchen})
   await p.screenshot({path:dir+label+'.jpg',quality:97})
 }
 writeFileSync(dir+'results.json',JSON.stringify(rows,null,2)+'\n')
 console.log('Table views',Object.keys(rows).length)
 assert.deepEqual(errors,[])
}finally{await b.close()}
