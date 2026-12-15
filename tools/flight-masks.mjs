// Local, private reference data. The game does not load any of these files.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
export const scan=JSON.parse(readFileSync('analysis/scan.js','utf8').trim().replace(/^window\.scan=/,'').replace(/;$/,''))
const {width:w,height:h}=scan.video
const sum=n=>n*(n+1)/2
export function stats(spans){
 let x=0,y=0,n=0,l=w,r=0,t=h,b=0
 for(let i=0;i<spans.length;i+=2){
    const pos=spans[i],num=spans[i+1]
    const a=pos%w,c=a+num-1,v=pos/w|0
    l=Math.min(l,a);r=Math.max(r,c);t=Math.min(t,v);b=Math.max(b,v)
    x+=sum(c)-sum(a-1);y+=v*num;n+=num
 }
 return {x:n?x/n:0,y:n?y/n:0,n,bounds:[l,t,r,b]}
}
export function readSources(){
 const root=process.env.MORSEL_MASKS||'/private/tmp/morsel-good',dst='analysis/segmentations.json.gz'
 if(existsSync(dst)&&!process.argv.includes('masks'))return JSON.parse(gunzipSync(readFileSync(dst)))
 const data=scan.frames.map((time,i)=>{
   const file=resolve(root,String(i).padStart(3,'0')+'.npy')
   const array=new Int8Array(readFileSync(file).subarray(-w*h)),spans=[]
   for(let v=0;v<h;v++){
      let start=-1
      for(let u=0;u<=w;u++){
          const bit=u<w&&array[v*w+u]>0
          if(bit&&start<0)start=u
          if(!bit&&start>=0){spans.push(v*w+start,u-start);start=-1}
      }
   }
   return {i,time,...stats(spans),spans}
 })
 writeFileSync(dst,gzipSync(JSON.stringify(data)))
 return data
}
export function iou(a,b){
 // Both span lists contain ordered, disjoint row intervals.
 const s=a.spans,v=b.spans
 let i=0,j=0,k=0
 while(i<s.length&&j<v.length){
    const l=s[i],r=l+s[i+1],x=v[j],y=x+v[j+1]
    k+=Math.max(0,Math.min(r,y)-Math.max(l,x))
    if(r<=y)i+=2
    if(r>=y)j+=2
 }
 return 100*k/(a.n+b.n-k||1)
}
export function play(id,mode){
 return JSON.parse(gunzipSync(readFileSync('checks/'+id+'/'+mode+'.json.gz'))).map(row=>({...row,...stats(row.spans)}))
}
