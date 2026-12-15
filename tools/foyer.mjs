import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fireplace,base} from '../src/paris/house/layout.js'
const dir='checks/'+(process.argv[2]||'foyer')
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const p=await b.newPage({viewport:{width:1200,height:750}})
const errors=[]
p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text().slice(0,684))})
p.on('pageerror',e=>errors.push(e.message.slice(0,684)))
try{
  await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
  await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden)
  await p.evaluate(()=>paris.freeze(true))
  const data=[]
  for(const [id,y,offset,sprint,jump] of [['floor',0,0],['rise',0,.131,true,true],['warm',fireplace.sill.top,0],['side',0,.972]]){
     await p.evaluate(({base,z,y})=>{
       const {run:r}=paris
       r.reset({x:y?5.797:4.259,y:base+y,z,facing:Math.PI/2,yaw:Math.PI/2,pitch:y?-.19:-.263})
       r.manual=7;r.clock=0;paris.still(1/60,true)
     },{base,z:fireplace.z+offset,y})
     const rows=[]
     for(const f of [0,29,49,67,81,91,101,111,127,151,176]){
        rows.push(...await p.evaluate(({base,f,start,sprint,jump})=>{
           const {run:r,engine:e}=paris,{root,cam}=e.subject()
           const tmp=root.position.clone(),results=[]
           for(let i=start;i<=f;i++){
              if(jump&&i===24)r.jump()
              if(i)r.step(1/60,{z:1,sprint:!!sprint})
              paris.still(1/60)
              let max=-Infinity,mesh
              for(const name of ['FrontPawL','FrontPawR','BackPawL','BackPawR','Nose','Chin','Coat','Cheeks','PinnaL','PinnaR','FrontArmL','FrontArmR','BackArmL','BackArmR','Continuous tail']){
                 const o=root.getObjectByName(name)
                 if(!o)continue
                 o.updateWorldMatrix(true,false)
                 if(!o.isMesh)continue
                 const a=o.geometry.attributes.position
                 for(let j=0;j<a.count;j++){
                    tmp.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld)
                    if(tmp.y<base+.867||tmp.y>base+2.069)continue
                    if(tmp.x>max){max=tmp.x;mesh=name}
                 }
              }
              const s=e.stats()
              results.push({i,x:r.pos.x,h:r.pos.y-base,yaw:r.facing,wall:r.walling?r.wall.b.kind:'',surface:r.surface,ground:r.ground,visible:s.visible,distance:s.distance,max:max>-Infinity?max:null,mesh,cam:cam.position.toArray()})
           }
           return results
        },{base,start:rows.length,f,jump,sprint}))
        await p.screenshot({path:dir+'/'+id+f+'.jpg',quality:96})
     }
     const peak=rows.reduce((a,b)=>(a.max||0)>(b.max||0)?a:b)
     console.log(id,'finish',rows.at(-1).x,rows.at(-1).h,'hidden',rows.filter(x=>!x.visible).length,'max',peak.max,peak.i,peak.mesh)
     data.push({id,rows})
  }
  writeFileSync(dir+'/positions.json',JSON.stringify(data))
  assert.deepEqual(errors,[])
  if(process.argv.includes('verify'))for(const {rows} of data){
    assert.ok(rows.every(x=>x.visible),'camera lost the player')
    assert.ok(rows.every(q=>q.max===null||q.max<5.945),'player crossed the fireguard')
    assert.ok(rows.slice(-10).every(q=>q.ground&&Math.abs(q.h-fireplace.sill.top)<.001),'the player cannot reach the hearth')
  }
}finally{await b.close()}

