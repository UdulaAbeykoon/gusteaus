// Compare the whole recording. Retain every source frame, use the actual
// presentation times (variable frame rate), and track written scene cuts.
// This is analysis only. No path, camera or video data are loaded by Paris.
import {readSources,scan,play,iou} from './flight-masks.mjs'
import {writeFileSync,existsSync} from 'node:fs'
const args=process.argv.slice(2),id=args.shift()
if(!/^[\w-]+$/.test(id))throw Error('Pass a local test name')
const input=readSources()
const root='checks/'+id
const reads=m=>play(existsSync(root+'/'+m+'.json.gz')?id:args.find(a=>a.startsWith('base='))?.slice(5)||id,m)
const tracks={jump:reads('jump'),flight:reads('flight'),glass:reads('glass'),smell:reads('smell')}
// Zero = time of the keyboard press. There are two definite hard cuts in
// the original and a quick camera change after the landing at the end.
const takeOff=scan.frames[195],lastCut=scan.frames[646],benchAt=13.041667
const mapped=(a,route,startTime,offset=0)=>{
 const n=Math.max(0,Math.min(tracks[route].length-1,Math.round((a.time-startTime)*60)+offset))
 const b=tracks[route][n]
 const dx=b.x-a.x,dy=b.y-a.y
 return {play:route,step:n,dx,dy,d:Math.hypot(dx,dy),fill:b.n/(a.n||1),shared:iou(a,b)}
}
const row=a=>{
 const air=a.i<195?mapped(a,'jump',0):mapped(a,'flight',takeOff)
 const adjusted=a.i<195?mapped(a,'jump',.05):a.i<646?air:a.time<benchAt?mapped(a,'flight',lastCut,516):mapped(a,'glass',benchAt)
 const {i,x,y,time,n,bounds}=a
 const copy=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(3):v]))
 return {i,t:time,x:Math.round(x),y:Math.round(y),n,bounds,direct:copy(air),timed:copy(adjusted)}
}
const data=input.map(row)
const regions=[[0,29,'cart'],[29,69,'land'],[69,119,'sniff'],[119,195,'rise'],[195,230,'roof'],[230,268,'flowers'],[268,309,'pipe'],[309,361,'jump'],[361,422,'turn'],[422,463,'ice'],[463,501,'chute'],[501,531,'leap'],[531,548,'grip'],[548,583,'toss'],[583,608,'drop'],[608,646,'canvas'],[646,677,'sill'],[677,749,'steel']]
const med=values=>values.sort((a,b)=>a-b)[values.length>>1]
const avg=values=>values.reduce((a,b)=>a+b,0)/values.length
function bin(rows){
 const get=(k,mode='timed')=>rows.filter(x=>x.n).map(v=>v[mode][k])
 const f=v=>+v.toFixed(1)
 return [f(avg(get('shared','direct'))),f(avg(get('shared'))),f(med(get('shared'))),Math.round(med(get('dx'))),Math.round(med(get('dy'))),Math.round(med(get('d'))),Math.round(med(get('fill'))*100)]
}
console.log('scene     raw   cut  med   x   y  dist %size')
for(const [i,end,label] of [...regions,[0,data.length,'total']]){
 if(label!=='total'&&args.includes('brief'))continue
 console.log(label.padEnd(8),bin(data.slice(i,end)).map(x=>String(x).padStart(4)).join(' '))
}
if(args.includes('write'))writeFileSync('analysis/continuity.json',JSON.stringify({samples:data,regions}))
writeFileSync(root+'/tracking.json',JSON.stringify({samples:data,regions}))
