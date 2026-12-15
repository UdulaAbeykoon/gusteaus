import fs from 'node:fs'
import {play} from './kitchen-live.mjs'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const [id='shoulder',...args]=process.argv.slice(2)
await play(id,async(page,snap,dir)=>{
 const [source]=(await build({entryPoints:['tools/shoulder-kernel.mjs'],format:'iife',globalName:'fit',bundle:true,write:false})).outputFiles
 await page.addScriptTag({content:source.text})
 const data=[]
 const times=args.includes('all')?[0,1.17,2.239,4.332]:[0]
 for(const t of times){
    await page.evaluate(({args,t})=>{
       const {run:r,engine:e}=paris
       r.warp('kitchen')
       if(args.includes('other')){
          const {x,z}=r.chef
          r.reset({x:x-1.179,y:r.pos.y-.91,z:z-.539,yaw:1.832,pitch:-.49,facing:1.832},true)
       }
       if(!args.includes('empty'))r.cooking.carry={type:'meal',pan:0,title:'Essai',spice:1,types:[2]}
       r.clock=t
       paris.still(1/60,true)
       window.measure=fit.analysis(e)
    },{args,t})
    await page.keyboard.press('Enter')
    for(let j=0;j<(args.includes('ride')?39:13);j++){
       if(j===32)await page.keyboard.press('Enter')
       const rows=await page.evaluate(({j,t,args})=>{
          const {run:r,engine:e}=paris,records=[]
          for(let k=1+j*10;k<=j*10+10;k++){
             r.step(1/60,{x:k>237&&k<281?1:0,z:k>212&&k<300?1:0,sniff:k>164&&k<202||k>224&&k<282})
             if(k<(args.includes('exit')?315:args.includes('ride')?126:20)||!args.includes('dense')&&k%2)continue
             paris.still(1/60,true)
             records.push({...measure(k,args.includes('mesh')),t})
          }
          return records
       },{j,t,args})
       data.push(...rows)
       if(t===0&&args.includes('shots')&&j>1)await snap('a'+(j+1))
    }
    fs.writeFileSync(dir+'/measure.json',JSON.stringify(data))
 }
 for(const name of ['skin','cloth','toque']){
    let summary={}
    for(const {k,t,[name]:record} of data){
       for(const [item,value] of Object.entries(record))if(!summary[item]||value<summary[item][1])summary[item]=[k,value,t]
    }
    console.log(name,JSON.stringify(summary))
 }
 if(args.includes('strict')){
    for(const {k,t,skin,toque,cloth,hand} of data){
       if(args.includes('empty')&&k>=39&&k<=79){
          assert.ok(hand&&Object.values(hand).every(mm=>mm>0&&mm<1),'Foot off palm on '+k+' at '+t)
       }
       for(const [surface,records] of Object.entries({skin,toque,cloth})){
         if(args.includes('empty')&&surface==='cloth')continue
         for(const [part,d] of Object.entries(records)){
            assert.ok(d>0,part+' through '+surface+' on '+k+' at '+t)
            if(k>=39&&k<=79&&surface==='cloth'&&part.startsWith('PadBack'))assert.ok(d<1,part+' floats '+d+'mm on '+k+' at '+t)
         }
       }
    }
 }
},{width:args.includes('shots')?1260:720,height:args.includes('shots')?824:445})

