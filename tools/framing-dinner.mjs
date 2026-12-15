// Diagnostic for the two window poses. Reproject counter, plate and live
// joints through a trial perspective camera in metres. The suggested
// offsets are not loaded by the game.
import fs from 'node:fs'
import {Vector3,Matrix4,PerspectiveCamera} from 'three'
import {windowSide as w,base} from '../src/paris/house/layout.js'
import {byGlass as d} from '../src/paris/house/mise.js'
import {tower} from '../src/paris/map.js'
const frames=JSON.parse(fs.readFileSync('checks/aroma-p/keys.json'))
const cam=new PerspectiveCamera(66,514/902,.009,3140),clip=new Matrix4(),target=new Vector3()
const orig=[w.x,w.y,w.z],ideal=.616*1.235
const pts=(r,h)=>Array.from({length:96},(_,i)=>new Vector3(d.x+r*d.s*Math.cos(i*Math.PI/48),base+d.h+.0004+d.s*h,d.z+r*d.s*Math.sin(i*Math.PI/48)))
const food=pts(1.069,.177),rim=pts(1.54,.162)
const turn=+process.argv[2]||0
const root=new Vector3(...orig),up=new Vector3(0,1,0)
const here=root.clone().sub(new Vector3(d.x,0,d.z)).applyAxisAngle(up,turn).add(new Vector3(d.x,0,d.z))
for(const key of [42,106]){
   console.log('Pose',key)
   const {parts,projection}=frames[key]
   const down=key===42
   const world=(o,x=0,y=0,z=0)=>{
      const p=new Vector3(x,y,z).applyMatrix4(new Matrix4().fromArray(parts[o].m))
      return p.sub(root).applyAxisAngle(up,turn).add(here)
   }
   const goals=[
      ['nose',world('Nose'),down?[297,490]:[204,337],1],
      ['eyeR',world('EyeR',0,0,-.051),down?[237,421]:[149,284],.67],
      ['eyeL',world('EyeL',0,0,-.051),down?[268,415]:[180,274],.67],
      ['foreR',world('FrontPawR',0,0,-.08),down?[213,541]:[133,430],.46],
      ['foreL',world('FrontPawL',0,0,-.08),down?[252,522]:[180,421],.46],
      ['hindR',world('BackPawR',0,-.01,-.119),down?[103,553]:[104,550],.42],
      ['hindL',world('BackPawL',0,-.01,-.119),down?[177,528]:[190,525],.46],
      ['food',food,down?[78,533,493,760]:[60,535,479,774],.73],
      ['rim',rim,down?[0,493,0,849]:[0,496,0,871],.57],
      ['tower',new Vector3(tower.x,330,tower.z),down?[364,72]:[444,70],.311],
      ['jamb',new Vector3(-5.857,17.594,-6.586),down?[257,0]:[334,0],.004],
      ['upper',new Vector3(-5.603,17.554,-6.576),down?[0,94]:[0,94],.005]
   ]
   const rest=down?[-.041,.300,.104,.0804,.029,.658,67.569]:[-.144,.304,.104,.0804,.029,.634,68.40]
   const lim=[.091,.076,.054,.046,.042,.128,8.65]
   function score(v,print=false){
      if(v){
        const [yaw,pitch,X,Y,Z,boom,fov]=v
        target.copy(here).add(new Vector3(X,Y,Z))
        cam.position.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(boom*ideal).add(target)
        cam.fov=fov;cam.updateProjectionMatrix();cam.lookAt(target);cam.updateMatrixWorld()
        clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
      }else clip.fromArray(projection)
      const pixels=pt=>{
         const {x,y}=pt.clone().applyMatrix4(clip)
         return [(x+1)*257,(1-y)*451]
      }
      let all=[],error=0
      for(const [name,p,goal,weight] of goals){
         let obs=[]
         if(Array.isArray(p)){
           const list=p.map(pixels)
           for(let fn of [Math.min,Math.max])for(let j=0;j<2;j++)obs.push(fn(...list.map(pt=>pt[j])))
         }else obs=pixels(p)
         if(print)all.push(name+' '+obs.map(n=>Math.round(n)).join(','))
         for(const [j,y] of goal.entries())if(y)error+=weight*(y-obs[j])**2
      }
      if(v)for(const [j,x] of v.entries())error+=44*((x-rest[j])/lim[j])**2
      if(print)console.log(Math.round(error),all.join(' '))
      return error
   }
   if(!turn)score(null,true)
   let x=rest.slice(),e=score(x),jump=.57
   for(let k=0;k<270;k++){
      let update=false
      for(let i=0;i<x.length;i++)for(let j=i+1;j<=x.length;j++)for(let s of [-1,1])for(let r of [-1,1]){
        const q=x.slice()
        q[i]+=s*lim[i]*jump
        if(j<x.length)q[j]+=r*lim[j]*jump
        const y=score(q)
        if(y<e){x=q;e=y;update=true}
      }
      if(!update)jump*=.59
      if(jump<.0004)break
   }
   score(x,true)
   console.log('yaw tilt x y z boom fov',x.map(n=>n.toFixed(4)).join(' '))
}

