// Download only original CC0 material maps to the project. No player data,
// local assets or user recording is sent. The built game never calls the API.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const entries=[
  ['roof_slates_02','2k'],['snow_02','1k'],['cobblestone_floor_08','1k'],
  ['red_brick_03','1k'],['weathered_brown_planks','1k'],['patterned_slate_tiles','1k'],
  ['kitchen_wood','1k'],['lacquered_cherry_wood','1k'],['marble_01','1k'],
  ['long_white_tiles','1k'],['velour_velvet','1k'],['quatrefoil_jacquard_fabric','1k'],
  ['metal_plate','1k'],['herringbone_parquet','1k']
]
const base='art/materials'
fs.mkdirSync(base,{recursive:true})
function get(url){
  return execFileSync('curl',['--fail','--retry','2','--silent','--show-error','--max-time','35','--user-agent','APinchOfParis/1.0 (local 3D material import)',url],{maxBuffer:15*1024*1024})
}
const sources=[]
const saved=fs.existsSync(base+'/sources.json')?JSON.parse(fs.readFileSync(base+'/sources.json','utf8')):[]
for(const [asset,size] of entries){
 try{
   const known=saved.find(a=>a.source==='https://polyhaven.com/a/'+asset)
   if(known&&Object.keys(known.maps).length===3&&Object.values(known.maps).every(info=>fs.existsSync(info.file)&&createHash('md5').update(fs.readFileSync(info.file)).digest('hex')===info.md5)){
      sources.push(known);continue
   }
   const variants=JSON.parse(get('https://api.polyhaven.com/files/'+asset))
   let maps={}
   for(const type of ['Diffuse','nor_gl','arm']){
     const info=variants[type]?.[size]?.jpg
     if(!info){console.log('Not available',asset,type,Object.keys(variants));continue}
     if(!info.url.startsWith('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/'))throw Error('Unrecognized file host')
     const path=base+'/'+asset+'_'+type+'.jpg'
     const bytes=fs.existsSync(path)?fs.readFileSync(path):get(info.url)
     if(createHash('md5').update(bytes).digest('hex')!==info.md5)throw Error('Mismatched asset '+path)
     fs.writeFileSync(path,bytes)
     maps[type]={file:path,url:info.url,md5:info.md5}
     console.log(path,bytes.length)
   }
   sources.push({source:'https://polyhaven.com/a/'+asset,license:'CC0',maps})
 }catch(err){console.error(asset,err.message)}
}
fs.writeFileSync(base+'/sources.json',JSON.stringify(sources,null,2))
