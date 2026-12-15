// Compare the same rendered moments from the pass, the service doors,
// both polished counters and the chef's two viewpoints.
import {play} from './kitchen-live.mjs'
import {base,pass} from '../src/paris/house/layout.js'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const [id='sightlines',before='Paris.html',after='checks/patisserie.html',...flags]=process.argv.slice(2)
const portrait=flags.includes('portrait')
async function run(tag,path){
 process.env.PARIS_OUTPUT=path
 const records=[]
 await play(id+'-'+tag,async(p,shoot,dir)=>{
    const read=async(label,frames,shot=null)=>{
       const result=await p.evaluate(({frames,shot,base})=>{
          const {engine:e,run:r}=paris
          if(shot){
             const {eye,at,fov}=shot
             r.reset({x:eye[0],y:eye[1]+base,z:eye[2],yaw:0,pitch:.35,facing:.8})
             r.clock=1.36
             r.inspection={eye:[eye[0],eye[1]+base,eye[2]],at:[at[0],at[1]+base,at[2]],field:fov,hide:true}
          }
          for(let i=0;i<frames;i++)paris.sample(1/60)
          paris.still(1/60,true)
          return {mode:r.chef.mode,inside:r.chef.inside,room:r.room,...e.stats()}
       },{frames,shot,base})
       await shoot(label)
       records.push({label,...result})
       return result
    }
    const key=p.keyboard
    await key.press('k');await p.evaluate(()=>{paris.run.clock=0})
    await read('counter',6)
    await key.press('Enter')
    for(let i=1;i<14;i++)await read('hat'+i,13)
    await key.press('q')
    const chef=await read('steer',42)
    assert.ok(chef.inside)
    await key.down('w')
    for(let i=0;i<4;i++)await read('inside'+i,16)
    await key.up('w')
    await key.down('a')
    for(let i=0;i<16;i++)await read('cross'+i,15)
    await key.up('a')
    await key.press('k');await read('reset',4)
    for(const [i,[x,y,z]] of [[-2.41,.18,4.39],[1.39,.5,.341],[-4.174,1.631,.269],[-.31,1.085,3.816],[-5.37,.225,-4.32],
       [5.031,1.1,-6.122],[-4.421,1.151,-6.366],[-3.71,1.371,-5.716],[-1.89,1.524,-3.97],[-1.811,2.53,1.63]].entries()){
       for(let j=-1;j<=1;j++)await read('gap'+i+'-'+(j+1),2,{eye:[x,y,z],at:[pass-.397,.954,j*1.274],fov:j?51:41})
    }
    for(const [i,[x,y,z]] of [[.3,1.19,3.87],[.25,1.081,2.911],[-2.23,1.452,3.817],[-4.17,1.086,-6.124],[-4.94,1.119,-5.753],[.83,1.342,-5.617]].entries()){
       for(let j=-2;j<=2;j++)await read('glint'+i+'-'+(j+2),2,{eye:[x,y,z],at:[x+Math.sin(i*4.69),y+.233*j,z-Math.cos(i*4.69)],fov:51})
    }
    fs.writeFileSync(dir+'/records.json',JSON.stringify(records))
 },portrait?{width:448,height:878}:{width:1088,height:678})
 return records
}
const a=await run('base',before)
const b=await run('test',after)
const load=(tag,name)=>sharp('checks/'+id+'-'+tag+'/'+name+'.jpg').removeAlpha().raw().toBuffer()
const changes=[]
for(const [i,f] of a.entries()){
   const [left,right]=await Promise.all([load('base',f.label),load('test',f.label)])
   let peak=0,sum=0,above=0
   for(let j=0;j<left.length;j+=3){
      let d=0
      for(let k=j;k<j+3;k++){
         const x=Math.abs(left[k]-right[k])
         d=Math.max(x,d);sum+=x
      }
      if(d>12)above++
      peak=Math.max(peak,d)
   }
   changes.push({label:f.label,peak,above,mean:sum/left.length,delta:b[i].tris-f.tris,draws:b[i].calls-f.calls})
}
fs.writeFileSync('checks/'+id+'-test/diff.json',JSON.stringify(changes))
const total=(arr,key)=>arr.reduce((v,r)=>r[key]+v,0)
console.log('frames',changes.length,'average triangles',Math.round(total(a,'tris')/a.length),Math.round(total(b,'tris')/b.length),'changed pixels > 12',total(changes,'above'))
console.table(changes.sort((a,b)=>b.mean-a.mean).slice(0,6))
assert.ok(changes.every(c=>c.above<105&&c.mean<.047))

