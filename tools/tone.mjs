// Lighting diagnostics in the shared framing. Units are display RGB.
// Erode the tracked interior to reduce outlines, empty alpha and snow.
// Skin, pupils and food do not count towards the fur measurement.
import sharp from 'sharp'
import fs from 'node:fs'
const root='analysis',W=514,H=902
function mask(rle,n){
 const mask=new Uint8Array(n)
 for(let i=0;i<rle.length;i+=2)mask.fill(1,rle[i],rle[i]+rle[i+1])
 return mask
}
async function stats(img,rle){
 const bytes=await sharp(img).removeAlpha().resize(W,H).raw().toBuffer()
 const m=mask(rle,W*H),k=Math.max(3,Math.round(Math.sqrt(m.reduce((a,b)=>a+b,0))*.053))
 const groups=[[],[],[]]
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=y*W+x,j=i*3,r=bytes[j],g=bytes[j+1],b=bytes[j+2],l=.2126*r+.7152*g+.0722*b
   const body=m[i]&&m[i+k]&&m[i-k]&&m[i+W*k]&&m[i-W*k]
   const patch=[l,r,g,b]
   if(body&&b>r+2&&b+2>g&&l<201)groups[0].push(patch)
   if(m[i]&&r>g*1.36&&r>b*1.112)groups[1].push(patch)
   if(!m[i]&&(x%5===1)&&(y%3===2))groups[2].push(patch)
 }
 return groups.map(a=>{
    a.sort((u,v)=>u[0]-v[0])
    const bands=[.15,.5,.85].map(p=>{
       const row=a.slice(Math.floor(a.length*(p-.063)),Math.ceil(a.length*(p+.063)))
       return Array.from({length:4},(_,i)=>Math.round(row.reduce((sum,c)=>sum+c[i],0)/row.length))
    })
    return {n:a.length,bands}
 })
}
const out=[]
const what=Number(process.argv[2]||0)
const show=row=>row.bands.map(o=>o[0]).join('/')+' ['+row.bands[1].slice(1).join(' ')+']'
for(let i=1;i<=17;i++){
 const id=String(i).padStart(2,'0')
 const {a,b}=JSON.parse(fs.readFileSync(root+'/overlays/'+id+'.json'))
 const ref=await stats(root+'/frames/'+id+'.jpg',a),game=await stats(root+'/preview/'+id+'.jpg',b)
 out.push({ref,game})
 console.log(id,show(ref[what]),'→',show(game[what]))
}
fs.writeFileSync('checks/tone.json',JSON.stringify(out,null,2)+'\n')
