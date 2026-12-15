// Diagnostic only. Sample the manually controlled walk against the source
// foreground track at the nearest actual timestamp (the movie is VFR).
import fs from 'node:fs'
import {overlap} from './compare-shapes.mjs'
const root=process.env.MORSEL_MASKS||'/private/tmp/morsel-good'
const dir='checks/'+process.argv[2]
const clip=fs.readFileSync('analysis/motion.csv','utf8').trim().split('\n').slice(1).map(a=>+a.split(',')[1])
const w=514,h=902
const rows=[]
const src=(i)=>{
   const pixels=new Int8Array(fs.readFileSync(root+'/'+String(i).padStart(3,'0')+'.npy').subarray(-w*h))
   const spans=[]
   let x=0,y=0,n=0,l=w,r=0,t=h,b=0
   for(let v=0;v<h;v++){
     let start=-1
     for(let u=0;u<=w;u++){
       const bit=u<w&&pixels[v*w+u]>0
       if(bit){
          l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v)
          x+=u;y+=v;n++
          if(start<0)start=u
       }
       if(!bit&&start>=0){spans.push(v*w+start,u-start);start=-1}
     }
   }
   return {x:x/n,y:y/n,w:r-l+1,h:b-t+1,l,r,t,b,n,spans}
}
for(let f=12;f<80;f++){
   const file=dir+'/r'+f+'-mask.json'
   if(!fs.existsSync(file))continue
   const time=clip[705]+(f-32)/60
   const frame=clip.reduce((b,v,i)=>Math.abs(time-v)<Math.abs(time-clip[b])?i:b,705)
   const s=src(frame),a=JSON.parse(fs.readFileSync(file)),g=a.game
   const x=g.x*w,y=g.y*h
   const iou=overlap(s.spans,a.b)
   const [l,t,r,b]=g.bounds
   const row={f,frame,src:[s.x,s.y,s.w,s.h,s.t,s.b],x,y,dx:x-s.x,dy:y-s.y,dw:r-l+1-s.w,dh:b-t+1-s.h,dt:t-s.t,db:b-s.b,scale:g.area*.01*w*h/s.n,iou}
   rows.push(row)
}
const mean=fn=>rows.reduce((n,r)=>n+fn(r),0)/rows.length
const digits=a=>a.map(q=>q.toFixed()).join(' ')
console.log('game src xy dXY width height top base relative_size overlap')
for(const r of rows)if(!(r.f%+(process.argv[3]||2)))
    console.log(r.f,r.frame,digits(r.src.slice(0,2)),' | ',digits([r.dx,r.dy,r.dw,r.dh,r.dt,r.db,100*r.scale,r.iou]))
console.log('mean',mean(r=>r.iou).toFixed(2),'offset',mean(r=>Math.hypot(r.dx,r.dy)).toFixed(2))
fs.writeFileSync(dir+'/traces.json',JSON.stringify(rows,null,1))

