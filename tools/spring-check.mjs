// Measure clearance at the top of the brass letter and the soft landing.
// Check deformed triangular mesh vertices at arbitrary refresh rates.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {marquise,stripes} from '../src/paris/marquise.js'
import {clothHeight} from '../src/paris/track.js'
const hz=process.argv.slice(2).map(Number).filter(t=>t>0)
if(!hz.length)hz.push(60)
const awn=marquise,w=22*stripes,h=123
const cloth=[]
for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const x=(2*i/w-1)*awn.r,z=awn.z0-(awn.z0-awn.z1)*j/h
   cloth.push(clothHeight(awn,x,z))
}
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']})
try{
 const p=await b.newPage({viewport:{width:714,height:1253}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&place=home')
 await p.waitForFunction(()=>window.paris&&document.getElementById('cover').hidden,null,{timeout:50000})
 const results=await p.evaluate(({w,h,cloth,awn,hz})=>{
    const {run:r,engine:e}=paris,{root}=e.subject(),u=root.position.clone()
    const bodies=['FrontPawL','FrontPawR','BackPawL','BackPawR','Nose','Chin','Coat','Cheeks','BackArmL','BackArmR','FrontArmL','FrontArmR','BackSleeveL','BackSleeveR','Continuous tail'].map(n=>root.getObjectByName(n))
    const ice=root.parent.getObjectByName('Snow · awning').geometry
    const positions=ice.attributes.position,layer=ice.attributes.layer.array
    let n=1
    while(n<positions.count&&positions.getZ(0)===positions.getZ(n))n++
    const m=positions.count/n-1
    n--
    const heights=Array.from(layer,(_,i)=>positions.getY(i))
    const rest=Float32Array.from(heights)
    const panels=Array.from({length:w/22},(_,i)=>root.parent.getObjectByName('Canvas '+i).geometry.attributes.position)
    const motion=[]
    const field=(W,H,d,x,z)=>{
       const a=x*W,b=z*H,j=Math.min(W-1,Math.floor(a)),k=Math.min(H-1,Math.floor(b)),s=a-j,t=b-k,l=k*(W+1)+j
       return s>t?d[l]*(1-s)+d[l+1]*(s-t)+d[l+W+2]*t:d[l]*(1-t)+d[l+W+1]*(t-s)+d[l+W+2]*s
    }
    const bank=(x,z)=>{
       const a=x/(2*awn.r)+.5,c=(awn.z0-z)/(awn.z0-awn.z1)
       if(a<0||a>1||c<0||c>1)return -20
       return field(n,m,layer,a,c)<-.00024?field(w,h,cloth,a,c):Math.max(field(w,h,cloth,a,c),field(n,m,heights,a,c))
    }
    // Raycast the actual stamped mesh, including the raised beads and
    // corners, instead of asking the motion solver for a support height.
    const bins=new Map()
    const index=(x,z)=>Math.floor(x*43)+4096*Math.floor(z*43)
    const signMesh=root.parent.getObjectByName('G · 0').geometry
    const vertex=i=>u.fromBufferAttribute(signMesh.attributes.position,signMesh.index.getX(i)).toArray()
    for(let i=0;i<signMesh.index.count;i+=3){
       const [x,y,z]=vertex(i),[X,Y,Z]=vertex(i+1),[U,V,W]=vertex(i+2)
       if(Math.max(y,Y,V)<17.99)continue
       const minX=Math.min(x,X,U),minZ=Math.min(z,Z,W),maxX=Math.max(x,X,U),maxZ=Math.max(z,Z,W)
       const a=X-x,b=Z-z,c=U-x,d=W-z
       const det=a*d-b*c
       if(Math.abs(det)<1e-14)continue
       const face={x,y,z,a:a/det,b:b/det,c:c/det,d:d/det,A:Y-y,B:V-y}
       for(let n=Math.floor(minX*43);n<=maxX*43;n++)for(let m=Math.floor(minZ*43);m<=maxZ*43;m++){
          const key=n+4096*m
          if(!bins.has(key))bins.set(key,[])
          bins.get(key).push(face)
       }
    }
    const dist=(x,y,z)=>{
       const fs=bins.get(index(x,z))
       let gap=99
       if(fs)for(const f of fs){
          const dx=x-f.x,dz=z-f.z
          const a=dx*f.d-dz*f.c,b=dz*f.a-dx*f.b
          if(a>=-1e-7&&b>=-1e-7&&a+b<=1.0000001)
             gap=Math.min(gap,y-f.y-a*f.A-b*f.B)
       }
       return gap
    }
    const rows=[]
    paris.freeze(true)
    for(const rate of hz){
      const dt=1/rate
      let dip=0,rise=0,returnError=0
      r.warp('home');r.clock=0;paris.still(dt,true);r.jump()
      while(r.clock<8.83){
        r.step(dt,{z:1,vault:true})
        if(r.clock<6.38)continue
        paris.still(dt)
        const sign=r.pos.z>16.68&&r.pos.z<18.111
        const canopy=r.pos.z>awn.z1-.1&&r.pos.z<awn.z0+.34
        if(!sign&&!canopy)continue
        if(canopy){
          for(let i=0;i<positions.count;i++){
             const y=heights[i]=positions.getY(i)
             dip=Math.max(dip,rest[i]-y);rise=Math.max(rise,y-rest[i])
          }
          for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
             const b=Math.min(panels.length-1,Math.floor(i/22))
             cloth[j*(w+1)+i]=panels[b].getY(23*j+i-b*22)
          }
        }
        const at={rate,i:Math.round(r.clock*rate),x:+r.pos.x.toFixed(3),z:+r.pos.z.toFixed(3),zone:sign?'letter':'awning',touch:r.ground}
        for(const body of bodies){
          let gap=5
          body.traverseVisible(o=>{
             if(!o.isMesh||o.name.startsWith('Groom '))return
             const a=o.geometry.attributes.position
             for(let i=0;i<a.count;i++){
                u.fromBufferAttribute(a,i)
                if(o.userData.deform)o.userData.deform(u)
                u.applyMatrix4(o.matrixWorld)
                gap=Math.min(gap,sign?dist(u.x,u.y,u.z):u.y-bank(u.x,u.z))
             }
          })
          at[body.name]=+((gap*1000).toFixed(3))
        }
        rows.push(at)
      }
      while(r.clock<9.28)r.step(dt,{z:1,vault:true})
      paris.still(dt)
      for(let i=0;i<positions.count;i++)returnError=Math.max(returnError,Math.abs(positions.getY(i)-rest[i]))
      motion.push({rate,dip,rise,returnError})
    }
    return {rows,motion}
 },{w,h,cloth,awn,hz})
 fs.mkdirSync('checks',{recursive:true})
 fs.writeFileSync('checks/spring.json',JSON.stringify(results.rows))
 assert.deepEqual(errors,[])
 const failures=[]
 for(const {rate,dip,rise,returnError} of results.motion){
   console.log(rate+' Hz',...([dip,rise,returnError].map(t=>(t*1000).toFixed(2))),'mm')
   if(dip<.01||rise<.001||returnError>1e-6)failures.push('Deflection '+rate)
 }
 for(const zone of ['letter','awning']){
   const data=results.rows.filter(row=>row.zone===zone)
   const names=Object.keys(data[0]).slice(6)
   console.log(zone,data.length,'sampled poses')
   for(const name of names){
      const worst=data.toSorted((a,b)=>a[name]-b[name])[0]
      console.log(name,worst[name].toFixed(2),'mm at',worst.rate,worst.i,worst.touch?'contact':'air')
      if(worst[name]<-.05||!Number.isFinite(worst[name]))failures.push(zone+' '+name)
   }
 }
 assert.deepEqual(failures,[])
}finally{await b.close()}
