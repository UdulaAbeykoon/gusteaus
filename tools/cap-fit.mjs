import {play} from './kitchen-live.mjs'
import fs from 'node:fs'
const [id='toque-inside',...args]=process.argv.slice(2)
await play(id,async(p,shoot,dir)=>{
 const data=[]
 for(const t of args.includes('all')?[0,1.17,2.239,4.332]:[4.332]){
   await p.evaluate(({t,args})=>{
      const {run:r}=paris
      r.warp('kitchen')
      r.clock=t
      if(!args.includes('empty'))r.cooking.carry={type:'meal',pan:0,title:'Essai',spice:1,types:[2]}
      paris.still(1/60,true)
   },{t,args})
   await p.keyboard.press('Enter')
   for(let j=0;j<38;j++){
      let block=await p.evaluate(({t,j,args})=>{
         const {run:r,engine:e}=paris,records=[]
         const parts=['PinnaL','PinnaR','Nose','Cheeks','Coat','PadBackL','PadBackR','PadFrontL','PadFrontR']
         for(let k=1+j*10;k<=10+j*10;k++){
            if(args.includes('inside')&&k===147)r.chef.toggleInside(r)
            r.step(1/60,args.includes('inside')?{x:k<171?0:k<210?.981:k<260?-.95:k<=286?.4:0,z:k<185?0:k<244?.767:k<302?-.591:0,sprint:k>241&&k<290}:
              {x:k>237&&k<281?1:0,z:k>212&&k<300?1:0,sniff:k>164&&k<202||k>224&&k<282})
            if(k<115||k%2&&!args.includes('dense'))continue
            paris.still(1/60,true)
            const {root}=e.subject(),hat=e.crew.linguini.face.hat.root
            root.updateWorldMatrix(true,true);hat.updateWorldMatrix(true,true)
            const inv=hat.matrixWorld.clone().invert(),mat=inv.clone(),p=root.position.clone()
            const row={t,k,look:r.chef.look,hat:hat.position.y,visible:root.visible,parts:{}}
            const radius=p=>{let u=(p.y-214)/233;return Math.hypot(p.x+11*u*u-1.8*Math.sin(u*5),(p.z+13*u)/1.103)}
            for(const name of parts){
               const o=root.getObjectByName(name),pos=o.geometry.attributes.position
               mat.multiplyMatrices(inv,o.matrixWorld)
               let top=-1e6,side=-1e6,front=-1e6,back=1e6,height=0,dist=0
               for(let i=0;i<pos.count;i+=name.startsWith('Pinna')?2:11){
                  p.fromBufferAttribute(pos,i)
                  o.userData.deform?.(p)
                  p.applyMatrix4(mat)
                  const d=radius(p),h=p.y-(.077+.058*(p.y-214)/233)*p.x-.071*p.z
                  if(d>side){side=d;height=h}
                  if(h>top){top=h;dist=d}
                  front=Math.max(front,p.z);back=Math.min(back,p.z)
               }
               row.parts[name]=[side,height,top,dist,front,back].map(v=>+v.toFixed(1))
            }
            records.push(row)
         }
         return records
      },{t,j,args})
      data.push(...block)
      if(j===31)await p.keyboard.press('Enter')
   }
   fs.writeFileSync(dir+'/fit.json',JSON.stringify(data))
 }
 for(const name of Object.keys(data[0].parts)){
    const seen=data.filter(row=>row.hat<10&&row.k<340)
    const worst=i=>seen.reduce((a,b)=>a.parts[name][i]>b.parts[name][i]?a:b)
    const show=q=>q.t+'-'+q.k+' '+q.parts[name].join(',')
    console.log(name,show(worst(0)),show(worst(2)))
 }
},{width:552,height:330})
