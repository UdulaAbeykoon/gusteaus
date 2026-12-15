// Count isolated colour outliers in four regions of a close-up.
// Exclude high-contrast object boundaries, catchlights and the iris.
import sharp from 'sharp'
const folders=process.argv.slice(2)
for(const folder of folders.length?folders:['soleil-c/hero','soleil-d/hero','hero']){
 const rows=[]
 for(const [img,left,top,width,height] of [
     ['front',648,369,145,38],['smile',617,539,167,158],
     ['three',697,411,126,24],['profile',669,331,140,67]]){
   const read=()=>sharp('checks/'+folder+'/'+img+'.jpg').extract({left,top,width,height}).greyscale()
   const base=await read().raw().toBuffer(),metric=await read().median(5).raw().toBuffer()
   const vals=Array.from(base,(x,i)=>x-metric[i]).sort((a,b)=>a-b)
   rows.push([img,vals.filter(x=>x<-23).length,vals.filter(x=>x>34).length,
      Math.min(...vals),Math.max(...vals),Math.round(100*vals.reduce((s,x)=>s+Math.abs(x),0)/vals.length)/100].join('/'))
 }
 console.log(folder,rows.join(' '))
}
