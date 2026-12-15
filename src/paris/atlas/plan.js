import {kitchen,dining,windowSide,serviceCart,west,east,depth} from '../house/layout.js'
import {home,street,canalArrival,quays,launch,awning,approachHill,overlook,plaza,summit} from '../map.js'
import {edge,north} from '../geography.js'
import {clamp} from '../../run.js'

export const stops={
 bistro:[kitchen,'Kitchen'],salon:[dining,'Dining room'],copper:[windowSide,'Window'],trolley:[serviceCart,'Trolley'],
 rooftop:[home,'Rooftops'],awning:[awning,'Awning'],street:[street,'Street'],canal:[canalArrival,'Canal'],
 seine:[quays,'Bridge'],bateau:[launch,'Riverboat'],butte:[approachHill,'Montmartre'],belvedere:[overlook,'Bell tower'],
 esplanade:[plaza,'Gardens'],summit:[summit,'Eiffel Tower']
}
export const roomKeys=['bistro','salon','copper','trolley']
const overview=['summit','esplanade','belvedere','butte','seine','bateau','canal','bistro','rooftop']
export function pageFor(id){
 if(roomKeys.includes(id))return 0
 return ['street','awning','rooftop','canal'].includes(id)?1:2
}
export const worldDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function layout(w,h,page,player,focus=''){
 // Room plan faces the cross street. Both street maps have north at the top.
 const building=page===0,area=page===1
 const local=focus&&stops[focus]?stops[focus][0]:player
 const streetScale=Math.max(.68,Math.min((w-22)/154,(h-46)/168))
 const beside=worldDistance(local,kitchen)<91&&Math.abs(local.x+5)*streetScale<w/2-19&&Math.abs(local.z-20)*streetScale<h/2-19
 const x=building?(west+east)*.5:area?(beside?-5:local.x):0
 const z=building?1.408:area?(beside?20:local.z):(north+edge)/2
 const sx=w*.5,sy=h*.5
 const scale=building?Math.min((w*.5-Math.min(108,w*.226))/(depth+z),(w*.5-Math.min(95,w*.203))/(10.702-z),(h-32)/(east-west)):
    area?streetScale:
    Math.min((w-2*Math.min(129,w*.264))/(edge*2),(h-24)/(edge-north))
 const project=(u,v)=>building?[sx+(v-z)*scale,sy-(u-x)*scale]:[sx+(u-x)*scale,sy+(v-z)*scale]
 const world=(u,v)=>building?[x-(v-sy)/scale,z+(u-sx)/scale]:[x+(u-sx)/scale,z+(v-sy)/scale]
 const all=building?[...roomKeys,'awning']:area?Object.keys(stops).filter(k=>!roomKeys.includes(k)||k==='bistro'):overview
 const left=new Set(building?['copper','trolley','salon']:['esplanade','butte','seine','bistro','canal'])
 const pins=[]
 for(const id of all){
    const [spot,title]=stops[id],a=project(spot.x,spot.z)
    if(a[0]<8||a[0]>w-8||a[1]<10||a[1]>h-10)continue
    const side=left.has(id)?-1:1
    const text=id==='bistro'&&!building?'Gusteau’s':id==='salon'&&w<425?'Salon':title
    pins.push({id,side,text,x:a[0],y:a[1],cy:a[1]+(building&&id==='bistro'?-scale*2.071:building&&id==='awning'?scale*2.274:0)})
 }
 // Attach names with leaders. Even the two destinations less than a metre
 // apart remain separate touch targets on a narrow display.
 const gap=Math.min(51,Math.max(38,.094*h))
 for(const side of [-1,1]){
    const stack=pins.filter(q=>q.side===side).sort((a,b)=>a.y-b.y)
    let last=24-gap
    for(const p of stack){p.cy=Math.max(last+gap,p.cy);last=p.cy}
    last=h-24+gap
    for(let i=stack.length-1;i>=0;i--){
       stack[i].cy=Math.min(last-gap,stack[i].cy);last=stack[i].cy
    }
 }
 return {w,h,page,player,x,z,focus,scale,project,world,pins,angle:building?-Math.PI/2:0,
   span:building?2:area?20:200}
}
// Keep a small trace of where the player actually walked. A warp breaks the
// line and never draws a fictitious route through closed walls.
export function breadcrumb(){
 const pts=[]
 let segment=0
 return {
    pts,cut(){segment++},
    visit(pos){
       const last=pts.at(-1)
       if(last&&last.segment===segment){
          const gap=worldDistance(last,pos)
          if(gap<.294)return
          if(gap>6)segment++
       }
       pts.push({x:pos.x,z:pos.z,y:pos.y,segment})
       if(pts.length>640)pts.splice(0,64)
    }
 }
}
export function playerPin(plan){
 const {w,h,project,player}=plan
 const [x,y]=project(player.x,player.z)
 const at=x>=11&&y>=11&&x<=w-11&&y<=h-11
 const factor=at?1:1/Math.max(Math.abs(x-w/2)/(w/2-18),Math.abs(y-h/2)/(h/2-18))
 return {x:clamp(w/2+(x-w/2)*factor,11,w-11),y:clamp(h/2+(y-h/2)*factor,11,h-11),at,
   angle:at?player.yaw+plan.angle:Math.atan2(x-w/2,h/2-y)}
}
