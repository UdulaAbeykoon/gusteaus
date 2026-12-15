// Clearance through the whole cable approach, including side input and the
// camera passing the lamps. Use the live skin, sockets and moving wire.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {cordRadius} from '../src/paris/trapeze.js'
const hz=process.argv.slice(2).map(Number).filter(t=>t>0)
if(!hz.length)hz.push(60)
const sides=process.argv.includes('steer')?[-1,0,1]:[0]
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
try{
 const p=await b.newPage({viewport:process.argv.includes('wide')?{width:1440,height:900}:{width:714,height:1253}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,208))})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,406))})
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&place=home')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:60000})
 const results=await p.evaluate(({hz,sides,radius})=>{
    const {run:r,engine:e}=paris,{root,cam}=e.subject(),u=root.position.clone()
    const bodies=['FrontPawL','FrontPawR','BackPawL','BackPawR','Nose','Chin','Coat','Cheeks','PinnaL','PinnaR','FrontArmL','FrontArmR','BackArmL','BackArmR','BackSleeveL','BackSleeveR','FrontSleeveL','FrontSleeveR','Continuous tail'].map(n=>root.getObjectByName(n))
    const group=root.parent.getObjectByName('Feston')
    const pin=group.position,wire=group.getObjectByName('Flex').geometry.attributes.position
    const glass=group.getObjectByName('Bulbs')
    const m=group.matrixWorld.clone(),a=u.clone(),d=u.clone()
    const rows=[]
    const fixed=t=>+(t*1000).toFixed(4)
    paris.freeze(true)
    for(const rate of hz)for(const side of sides){
      const dt=1/rate
      r.warp('home');r.clock=0;paris.still(dt,true);r.jump()
      while(r.clock<7.84){
        r.step(dt,{z:1,vault:true,x:r.rope?.caught?side:0})
        if(r.clock<5.868)continue
        paris.still(dt)
        if(Math.abs(r.pos.z-pin.z)>.819)continue
        const y=pin.y+wire.getY(28*106+7)
        const hold=!!r.rope?.caught
        const hit={rate,side,i:Math.round(rate*r.clock),hold,x:fixed(r.pos.x-pin.x),drop:fixed(y-pin.y),wire:{},glass:{}}
        const lamps=[]
        for(let i=0;i<8;i++){
           glass.getMatrixAt(i,m);m.premultiply(group.matrixWorld)
           const scale=m.getMaxScaleOnAxis()
           a.set(0,.003,0).applyMatrix4(m)
           d.set(0,.051,0).applyMatrix4(m).sub(a)
           const length=d.length();d.normalize()
           lamps.push({x:a.x,y:a.y,z:a.z,dx:d.x,dy:d.y,dz:d.z,length,rad:.00939*scale})
        }
        const measure=body=>{
          let cable=99,bulb=99
          const check=(x,Y,Z)=>{
            const vy=Y-y,vz=Z-pin.z
            const h2=vy*vy+vz*vz
            cable=Math.min(cable,h2)
            if(h2>.18**2)return
            for(const l of lamps){
              const tx=x-l.x
              if(tx*tx>.089**2)continue
              const ty=Y-l.y,tz=Z-l.z
              const t=Math.max(0,Math.min(l.length,tx*l.dx+ty*l.dy+tz*l.dz))
              bulb=Math.min(bulb,Math.sqrt((tx-l.dx*t)**2+(ty-l.dy*t)**2+(tz-l.dz*t)**2)-l.rad)
            }
          }
          if(body===cam)check(cam.position.x,cam.position.y,cam.position.z)
          else body.traverse(o=>{
             if(!o.isMesh||o.name.startsWith('Groom '))return
             const v=o.geometry.attributes.position
             for(let j=0;j<v.count;j++){
               u.fromBufferAttribute(v,j)
               if(o.userData.deform)o.userData.deform(u)
               u.applyMatrix4(o.matrixWorld)
               check(u.x,u.y,u.z)
             }
          })
          const id=body===cam?'lens':body.name
          hit.wire[id]=fixed(Math.sqrt(cable)-radius)
          hit.glass[id]=fixed(bulb)
        }
        measure(cam)
        for(const o of bodies)measure(o)
        rows.push(hit)
      }
    }
    return rows
 },{hz,sides,radius:cordRadius})
 fs.mkdirSync('checks',{recursive:true})
 fs.writeFileSync('checks/wire.json',JSON.stringify(results))
 assert.deepEqual(errors,[])
 console.log(results.length,'poses in reach of the cable,',results.filter(v=>v.hold).length,'loaded')
 const fail=[]
 for(const category of ['glass','wire']){
  const worst=Object.keys(results[0][category]).map(name=>{
    const row=results.toSorted((a,b)=>a[category][name]-b[category][name])[0]
    const value=row[category][name]
    if(value<-.02||!Number.isFinite(value))fail.push(category+' '+name)
    return {name,value,row}
  }).sort((a,b)=>a.value-b.value)
  for(const {name,value,row:{rate,i,side,hold}} of worst.filter((q,i)=>i<5||q.value<0||q.name==='lens'))
     console.log(category,name,value,'mm',rate,i,side,hold?'hold':'air')
 }
 for(const r of results)if(r.hold)for(const h of ['L','R'])assert.ok(r.wire['FrontPaw'+h]<.172,'grip')
 assert.deepEqual(fail,[])
}finally{await b.close()}
