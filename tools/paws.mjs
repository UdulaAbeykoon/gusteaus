import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
const dir='checks/paws/'
fs.mkdirSync(dir,{recursive:true})
try{
 await page.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean')
 await page.waitForFunction(()=>!!window.paris&&document.getElementById('cover').hidden)
 await page.evaluate(()=>paris.freeze(true))
 const poses={}
 for(const place of ['windowSide','kitchen']){
    poses[place]=await page.evaluate(place=>{
       const r=paris.run
       r.warp(place);r.clock=0;paris.still(1/60,true)
       const {root}=paris.engine.subject()
       let scene=root
       while(scene.parent)scene=scene.parent
       const course=scene.getObjectByName(place==='kitchen'?'Main course':'Window course')
       const point=root.position.clone()
       const centre=course.getWorldPosition(point.clone())
       // Binning only accelerates the tests. Contacts themselves still use
       // independent ray/triangle intersections in the live scene.
       const step=136,grid=new Map(),bin=x=>Math.floor(x*step)
       const cell=(x,z)=>bin(x)+4096*bin(z)
       for(const o of course.children){
          if(!o.geometry||o.isInstancedMesh||o.material.transparent)continue
          const p=o.geometry.attributes.position,ix=o.geometry.index?.array
          const points=Array.from({length:p.count},(_,i)=>point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).clone())
          for(let i=0;i<(ix?ix.length:p.count);i+=3){
             const a=points[ix?ix[i]:i],b=points[ix?ix[i+1]:i+1],c=points[ix?ix[i+2]:i+2]
             const det=(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)
             if(Math.abs(det)<1e-12)continue
             const tri={a,b,c,inv:1/det,x0:Math.min(a.x,b.x,c.x),x1:Math.max(a.x,b.x,c.x),z0:Math.min(a.z,b.z,c.z),z1:Math.max(a.z,b.z,c.z)}
             for(let x=bin(tri.x0);x<=bin(tri.x1);x++)for(let z=bin(tri.z0);z<=bin(tri.z1);z++){
                const k=x+4096*z
                if(!grid.has(k))grid.set(k,[])
                grid.get(k).push(tri)
             }
          }
       }
       const height=(x,z)=>{
          let y=centre.y-.0004
          for(const {a,b,c,inv,x0,x1,z0,z1} of grid.get(cell(x,z))||[]){
             if(x<x0||x>x1||z<z0||z>z1)continue
             const u=((x-a.x)*(c.z-a.z)-(z-a.z)*(c.x-a.x))*inv
             const v=((b.x-a.x)*(z-a.z)-(b.z-a.z)*(x-a.x))*inv
             if(u>=0&&v>=0&&u+v<=1)y=Math.max(y,a.y+(b.y-a.y)*u+(c.y-a.y)*v)
          }
          return y
       }
       const data=[]
       const trunk=['Coat','Cheeks','Nose','BackArmL','BackArmR','BackSleeveL','BackSleeveR'].map(key=>root.getObjectByName(key))
       for(let i=0;i<157;i++){
          r.step(1/60,{sniff:true})
          paris.still(1/60)
          if(i%2!==0&&r.bend<.64)continue
          root.updateWorldMatrix(true,true)
          const gaps=['FrontPawL','FrontPawR','BackPawL','BackPawR'].map(joint=>{
             const wrist=root.getObjectByName(joint)
             const fore=joint.startsWith('Front')
             const parts=wrist.children.filter(o=>o.userData.span)
             const zones=[
                wrist.localToWorld(point.set(0,-.031,fore?-.003:.047)).clone(),
                wrist.localToWorld(point.set(0,-.031,fore?-.038:-.078)).clone(),
                ...parts.map(t=>t.children[0].localToWorld(point.set(0,-.019,-t.userData.span*.343)).clone())
             ]
             const active=i===0||i===42||i===106
             const supports=zones.map(()=>1)
             let min=1
             wrist.traverse(o=>{
                if(!o.isMesh)return
                const p=o.geometry.attributes.position
                for(let i=0;i<p.count;i++){
                   point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
                   const d=point.y-height(point.x,point.z)
                   min=Math.min(min,d)
                   if(active)for(let k=0;k<zones.length;k++){
                      const radius=k===0?.0046:k===1?.0067:.00171
                      if((point.x-zones[k].x)**2+(point.z-zones[k].z)**2<radius**2)supports[k]=Math.min(supports[k],d)
                   }
                }
             })
             wrist.getWorldPosition(point)
             return {joint,yaw:root.rotation.y,supports:active?supports.map(g=>+(g*1000).toFixed(3)):undefined,wrist:[point.x,point.y,point.z].map(n=>+n.toFixed(6)),gap:+(1e3*min).toFixed(2),radial:+(1e3*Math.hypot(point.x-centre.x,point.z-centre.z)).toFixed(2)}
          })
          const body=trunk.map(o=>{
             const a=o.geometry.attributes.position
             let min=Infinity
             for(let j=0;j<a.count;j+=5){
                point.fromBufferAttribute(a,j)
                if(o.userData.deform)o.userData.deform(point)
                point.applyMatrix4(o.matrixWorld)
                if(point.y-centre.y>.061&&min<=.061)continue
                min=Math.min(min,point.y-height(point.x,point.z))
             }
             return +(1000*min).toFixed(2)
          })
          data.push({frame:i,time:r.clock,bend:r.bend,taste:r.taste,gaps,body})
       }
       r.warp(place);r.clock=0;paris.still(1/60,true)
       for(let i=0;i<43;i++){r.step(1/60,{sniff:true});paris.still(1/60)}
       return data
    },place)
    for(const [tag,yaw,pitch,zoom] of [['side',.898,.084,.519],['far',-1.132,.157,.527],['top',.257,1.104,.58],['eye',.233,.174,.58]]){
       await page.evaluate(([yaw,pitch,zoom])=>{
          const r=paris.run
          r.manual=6;r.atWindow=r.opening=0;r.yaw=yaw;r.pitch=pitch;r.zoom=zoom
          paris.still(.0166,true)
       },[yaw,pitch,zoom])
       await page.screenshot({path:dir+place+tag+'.jpg',quality:96})
    }
    const stats=(name,points)=>console.log(place,name,points[0].gaps.map((g,j)=>{
        const a=points.map(p=>p.gaps[j].gap)
        return [Math.min(...a),Math.max(...a)]
    }))
    console.log(place,'body min',poses[place][0].body.map((_,j)=>Math.min(...poses[place].map(v=>v.body[j]))))
    stats('held',poses[place].filter(p=>p.bend>.984))
    stats('smile',poses[place].filter(p=>p.taste>.984))
    stats('entire',poses[place])
 }
 fs.writeFileSync(dir+'contact.json',JSON.stringify(poses,null,2))
 for(const [venue,points] of Object.entries(poses)){
    const held=points.filter(p=>p.bend>.984)
    assert.ok(points.every(p=>p.body.every(h=>h>0)),venue+' body intersects the food')
    assert.ok(held.length>=3)
    for(const point of points)for(const [j,{gap,joint,wrist}] of point.gaps.entries()){
       if(point.frame===42||point.frame===106&&j>=2){
          const contacts=point.gaps[j].supports
          assert.ok(contacts.every(g=>g<.76),venue+' '+joint+' pad gap '+Math.max(...contacts))
       }
       if(j>=2||point.bend>.984)assert.ok(Math.abs(gap)<.48,venue+' '+joint+' gap '+gap+' mm at '+point.frame)
       if(j>=2&&venue==='windowSide'){
          const [x,,z]=points[0].gaps[j].wrist
          assert.ok(Math.hypot(x-wrist[0],z-wrist[2])<.0006,'sliding hind paw at '+point.frame)
       }
       assert.ok(gap>-.98,'paw penetration at '+point.frame)
       if(j<2&&point.taste>.988)assert.ok(gap>76,'forepaw did not lift at '+point.frame)
    }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
