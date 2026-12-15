import {build} from 'esbuild'
import fs from 'node:fs'
const options={format:'iife',bundle:true,write:false,minify:true,target:'es2021'}
const worker=await build({...options,entryPoints:['src/paris/cast/features.worker.js']})
const bundle=await build({...options,entryPoints:['src/paris/game.js'],
 define:{PARIS_FACE_WORKER:JSON.stringify(worker.outputFiles[0].text)},
 loader:{'.mp3':'binary','.vol':'binary','.glb':'binary','.jpg':'dataurl','.webp':'dataurl','.png':'dataurl'}})
const license=fs.readFileSync('node_modules/three/LICENSE','utf8')+'\nmeshoptimizer\n'+fs.readFileSync('art/staff/meshoptimizer-LICENSE.md','utf8')
const physics=fs.readFileSync('node_modules/cannon-es/LICENSE','utf8')
const html=fs.readFileSync('src/paris/game.html','utf8').replace(/<!doctype html>/i, ()=>'<!doctype html>\n<!-- Three.js\n'+license+'\ncannon-es\n'+physics+' -->').replace('/*STYLES*/',()=>fs.readFileSync('src/paris/game.css','utf8')).replace('/*GAME*/',()=>bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
fs.writeFileSync(process.env.PARIS_OUTPUT||'Paris.html',html)
console.log('Open city',Math.round(html.length/1048576*10)/10,'MiB')
