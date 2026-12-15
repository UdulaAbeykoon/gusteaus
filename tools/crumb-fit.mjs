// Measure the changing gap between the teeth, fingers and actual food
// triangles. The camera and pose both come from the running game.
import {build} from 'esbuild'
import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [id='crumb-fit',...opts]=process.argv.slice(2)
const args=(key,def)=>opts.find(n=>n.startsWith(key+'='))?.slice(key.length+1)??def
const foods=args('food','plate,fruit').split(','),live=opts.includes('live'),portrait=opts.includes('portrait')
const shots=args('shots','19,25,30,34,38,42,46,51,57,62,68,73,77,82,88,95,107').split(',').map(Number)
const probe=await build({stdin:{contents:`import {wrap,closest} from './tools/contact-mesh.mjs';window.contacts={wrap,closest}`,resolveDir:process.cwd()},write:false,format:'iife',bundle:true})
await play(id,async (p,shoot,dir)=>{
 await p.addScriptTag({content:probe.outputFiles[0].text})
 await p.evaluate(base=>{
    const {run:r,engine:e}=paris,{root}=e.subject()
    let scene=root
    while(scene.parent)scene=scene.parent
    const food=scene.getObjectByName('Morceau'),head=root.getObjectByName('Head')
    const point=root.position.clone()
    const number=v=>+v.toFixed(3)
    const local=(o,inverse)=>point.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inverse).toArray().map(number)
    const fmt=v=>v.toArray().map(x=>number(1000*x))
    const {wrap,closest}=contacts,meshes=new Map()
    const parts=o=>{
       if(meshes.has(o))return meshes.get(o)
       const parts=[]
       o.traverse(p=>{if(p.isMesh)parts.push({actor:p,geometry:p.geometry})})
       const x=wrap(parts);meshes.set(o,x)
       return x
    }
    let ref,bite
    window.mouthPose=()=>{
       const c=r.interaction.current
       if(!c||!food.parent.visible||!food.visible)return null
       if(food.geometry!==ref){
          meshes.delete(food)
          bite=parts(food);ref=food.geometry
       }
       bite.update()
       const h=head.matrixWorld.clone().invert()
       const out={t:number(c.t),scale:root.scale.x,food:local(food,h),size:fmt(bite.box.getSize(point))}
       for(const name of ['FrontPawL','FrontPawR','IncisorL','IncisorR','LowerLip','Nose']){
          const o=root.getObjectByName(name)
          if(!o)continue
          const segment=parts(o);segment.update()
          const hit=closest(bite,segment,84)
          const pos=local(o,h)
          const center=bite.box.getCenter(point.clone())
          const offset=fmt(segment.box.getCenter(point).sub(center))
          const bone=name.startsWith('FrontPaw')?root.getObjectByName('Front'+name.at(-1)):null
          out[name]={gap:hit?.mm??99,pos,offset,span:fmt(segment.box.getSize(point)),stretch:bone?.scale.y}
       }
       return out
    }
 },base)
 for(const label of foods){
    const held=label.startsWith('pick')
    const key=await p.evaluate(({label,base})=>{
       const {run:r}=paris
       r.warp('kitchen');r.clock=0
       const fruit=label==='fruit',lemon=label==='lemon'
       if(label==='carrot')r.reset({x:.295,y:base+.937,z:3.257,yaw:Math.PI,pitch:.718,facing:Math.PI},true)
       if(/^(?:cut|pick)\d$/.test(label))r.reset({x:.362,y:base+.937,z:3.456,yaw:0,pitch:.989,facing:0},true)
       if(label==='coin')r.reset({x:.412,y:base+.937,z:3.223,yaw:Math.PI,pitch:.718,facing:Math.PI},true)
       if(fruit||lemon)r.reset({x:fruit?.533:-.202,y:base+.91,z:fruit?3.809:3.506,yaw:0,pitch:.31,facing:0},true)
       for(let i=0;i<21;i++)paris.sample(1/60)
       paris.still(1/60,true)
       if(/^(?:cut|pick)\d$/.test(label)){
          const h=r.interaction,key='carotte-'+label.at(-1)
          const o=h.select(r,o=>o.key===key?0:-1)
          if(!o||!h.use(r,label.startsWith('pick'),o))throw Error('Lost '+label)
          return ''
       }
       return fruit||lemon?'q':'e'
    },{label,base})
    if(key)await p.keyboard.press(key)
    const rows=[]
    const frames=live?Array.from({length:112},(_,i)=>i+1):shots
    let last=0
    for(const frame of frames){
       const r=await p.evaluate(({n,label,live})=>{
          const c=paris.run.interaction.current
          if(c&&!isNaN(Number(label)))c.food=Number(label)
          for(let k=0;k<n;k++)paris.sample(1/60)
          paris.still(1/60,!live)
          return mouthPose()
       },{n:frame-last,label,live})
       if(r)rows.push({...r,frame})
       if(shots.includes(frame)&&!opts.includes('quiet'))await shoot(label+frame,opts.includes('hud'))
       last=frame
    }
    fs.writeFileSync(dir+'/'+label+'.json',JSON.stringify(rows))
    const gap=(names,start,end)=>Math.max(...rows.filter(r=>r.frame>=start&&r.frame<=end).map(r=>Math.max(...names.map(o=>r[o]?.gap??99))))
    const fingers=['FrontPawL','FrontPawR'],teeth=['IncisorL','IncisorR']
    const pick=gap(fingers,25,32),grip=gap(fingers,33,held?42:73),mouth=gap(teeth,46,76)
    console.log(label,rows.length,'pickup',pick,'grip',grip,'bite',mouth)
    if(opts.includes('strict')){
       assert.ok(Number.isFinite(pick)&&pick<2.2,label+' pickup')
       assert.ok(Number.isFinite(grip)&&grip<1.6,label+' grip')
       assert.ok(Number.isFinite(mouth)&&mouth<1,label+' bite')
    }
 }
},{...(portrait?{width:704,height:1235}:{width:1192,height:745}),query:'?test',safari:opts.includes('webkit')})

