// Private offline viewer. Never inline reference images or video into Paris.html.
import fs from 'node:fs'
import sharp from 'sharp'
const get=file=>fs.readFileSync(file,'utf8')
const jpg=file=>'data:image/jpeg;base64,'+fs.readFileSync(file).toString('base64')
if(!fs.existsSync('analysis/reference.mp4')){
 console.log('Game built. The separate private viewer requires your local reference scan.')
 process.exit(0)
}
const out='analysis/preview/'
const scan=JSON.parse(get('analysis/scan.js').trim().replace(/^window\.scan=/,'').replace(/;$/,''))
const rows=JSON.parse(get('analysis/angles.json')),sizes=JSON.parse(get('analysis/dimensions.json'))
const captures=[],thumbs=[],masks=[]
for(const row of rows){
 const file=String(row.i).padStart(2,'0')+'.jpg'
 const overlay='analysis/overlays/'+file.replace('.jpg','.json')
 masks.push(fs.existsSync(overlay)?JSON.parse(get(overlay)):null)
 captures.push(jpg(out+file))
 const thumb=await sharp('analysis/frames/'+file).resize(146).jpeg({quality:89}).toBuffer()
 thumbs.push('data:image/jpeg;base64,'+thumb.toString('base64'))
}
let html=get('src/study.html')
for(const name of ['hero','start','dine','home','plaza']){
 const path=name==='hero'?'checks/hero/three.jpg':'checks/tour/'+name+'.jpg'
 if(fs.existsSync(path))await sharp(path).resize(name==='hero'?1100:655).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toFile(out+name+'.jpg')
 html=html.replace('@@'+name+'@@',()=>jpg(out+name+'.jpg'))
}
const video=fs.readFileSync('analysis/reference.mp4').toString('base64')
const data=JSON.stringify({scan,rows,sizes,captures,thumbs,video,masks})
const script=get('src/study.js').replace('/*DATA*/',()=>data).replaceAll('</script','<\\/script')
html=html.replace('/*STYLES*/',()=>get('src/study.css')).replace('/*STUDY*/',()=>script)
fs.writeFileSync('Study.html',html)
console.log('Study',rows.length,'marked plays /',scan.frames.length,'source frames /',(html.length/1048576).toFixed(1),'MiB')
