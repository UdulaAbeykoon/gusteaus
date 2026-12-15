// Compare unmodified screenshots of identical views rendered with two builds.
import sharp from 'sharp'
import {readFileSync,existsSync} from 'node:fs'
const [original='shadow-full',live='tour']=process.argv.slice(2)
const metrics=folder=>JSON.parse(readFileSync('checks/'+folder+'/stats.json'))
const prev=metrics(original),next=metrics(live)
const sum=(v,prefix)=>Object.entries(v.profile).filter(([k])=>k.startsWith(prefix)).reduce((t,[k,v])=>v.K+t,0)
const image=(dir,key)=>sharp('checks/'+dir+'/'+key+'.jpg').removeAlpha().raw().toBuffer()
const delta=(a,b)=>((100*b/a)-100).toFixed(1)+'%'
const d=(n,s=6)=>String(n).padStart(s)
const costs=[[0,0],[0,0],[0,0],[0,0]]
console.log('   camera   trisK   Δall   Δmain  Δmirror  Δlight   Δcalls    MAE  pixels>12  peak')
for(const [k,v] of Object.entries(next)){
 if(!prev[k]||!existsSync('checks/'+original+'/'+k+'.jpg'))continue
 const [a,b]=await Promise.all([image(original,k),image(live,k)])
 if(a.length!==b.length)throw Error('Sizes differ for '+k)
 let err=0,count=0,peak=0
 for(let i=0;i<a.length;i+=3){
   const dr=Math.abs(a[i]-b[i]),dg=Math.abs(a[i+1]-b[i+1]),db=Math.abs(a[i+2]-b[i+2])
   err+=dr+dg+db;const max=Math.max(dr,dg,db)
   if(max>12)count++
   if(max>peak)peak=max
 }
 const stats=([prev[k],v]).map(x=>[x.triangles,sum(x,'frame'),sum(x,'reflection'),sum(x,'shadow')])
 const dif=costs.map(([p,n],i)=>{
    const a=stats[0][i],b=stats[1][i]
    costs[i]=[p+a,n+b];return d(a?delta(a,b):'—',7)
 })
 console.log(d(k,10),d(v.triangles),dif.join(' '),d(v.calls-prev[k].calls),d((err/a.length).toFixed(3)),d(count,9),d(peak,5))
}
console.log('         TOTAL  ',costs.map(x=>d(delta(...x),7)).join(' '))

