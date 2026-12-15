// Replay named positions and actual input over the restaurant geometry.
import fs from 'node:fs'
import {play} from './kitchen-live.mjs'
import {base} from '../src/paris/house/layout.js'
import {simmering} from '../src/paris/cuisine/stock.js'
const [id='kitchen',file='views',...args]=process.argv.slice(2)
const sequence=JSON.parse(fs.readFileSync('checks/'+file+'.json'))
const tall=args.includes('portrait'),hud=args.includes('hud')
await play(id,async(p,shoot,dir)=>{
 const data=[]
 for(const shot of sequence){
    const {name,down=[],up=[],press=[]}=shot
    for(const k of down)await p.keyboard.down(k)
    for(const k of press)await p.keyboard.press(k)
    for(const k of up)await p.keyboard.up(k)
    const result=await p.evaluate(({shot,base,sites})=>{
       const {run:r,engine:e}=paris,view=v=>[v[0],v[1]+base,v[2]]
       const {pos,place,clock,pot,eye,at,field=44,show,live=false,step=0,input,action,options={}}=shot
       if(place)r.warp(place)
       if(pos||pot!==undefined){
          const site=sites[pot]
          const [x,y,z,yaw=0,pitch=.21,facing=yaw]=pos||[site.x,site.y+.31,site.z,0,.211,2.783]
          r.reset({x,y:base+y,z,yaw,pitch,facing},!!shot.keep)
          if(shot.fall||site){r.ground=false;r.vel.y=-.046}
       }
       if(clock!==undefined)r.clock=clock
       Object.assign(r,options)
       if(action==='jump')r.jump()
       if(action==='use')r.interaction.use(r)
       if(action==='open')r.cooking.open(r)
       r.inspection=eye?{eye:view(eye),at:view(at),hide:!show,field}:null
       for(let i=0;i<step;i++){
          if(input)r.step(1/60,input)
          else paris.sample(1/60)
          if(live&&i!==step-1){
             paris.still(1/60,i===0&&!!(place||pos||pot!==undefined))
             if(r.interaction.balance&&!Object.values(e.rig()).flat().every(Number.isFinite))
                throw Error('Non-finite paw at '+shot.name+' '+i)
          }
       }
       paris.still(1/60,!live)
       const {cam}=e.subject()
       if(!Object.values(e.rig()).flat().every(Number.isFinite))throw Error('Non-finite joint at '+shot.name)
       const {x,y,z}=r.pos
       return {name:shot.name,t:r.clock,eye:cam.position.toArray(),p:[x,y-base,z],surface:r.surface,ground:r.ground,vessel:r.broth.inside?.i,
         cue:r.interaction?.prompt?.label,action:r.interaction?.current?.type,heading:r.facing,orders:document.getElementById('orders').textContent}
    },{shot,base,sites:simmering})
    data.push(result)
    if(shot.name)await shoot(shot.name,hud)
 }
 fs.writeFileSync(dir+'/notes.json',JSON.stringify(data))
},{safari:args.includes('webkit'),...(tall?{width:714,height:1253}:{}),query:hud?'?test':'?test&clean'})
