import {drawingPoint,drawingTop,drawingRadius,brushUp,setTime} from './rosette.js'
import {canTouchPan,panHit,startPan,movePan,releasePan,moveChoice} from './panHands.js'
import {Vector3} from 'three'
import {base} from '../house/layout.js'
import {clamp,mix} from '../../run.js'
const {sin,cos,abs,hypot,min,max,atan2,exp}=Math
const ray=new Vector3()
const wrap=a=>atan2(sin(a),cos(a))
// Project the contact point onto the board or the actual surface of the
// soup. A circular drag then works through the camera's perspective, on
// either side of a range and at any aspect ratio or zoom.
export function atSurface(px,py,camera,site){
 ray.set(px*2-1,1-py*2,.5).unproject(camera).sub(camera.position)
 if(ray.y>=-1e-6)return null
 const shelf=site.type==='prep'?.029:0
 const t=(site.y+base+shelf-camera.position.y)/ray.y
 if(t<=0)return null
 const x=camera.position.x+ray.x*t-site.x,z=camera.position.z+ray.z*t-site.z
 return {x,z,length:hypot(x,z),angle:atan2(x,z)}
}
const yAxis=new Vector3(0,1,0)
const rod=new Vector3()
function onHandle(e,engine,r,site){
 const tool=engine.crew?.hands?.work?.tool
 if(!tool?.visible||tool.kind!=='spoon')return
 const q=r.chef
 const project=u=>{
    rod.set(0,u,0).applyQuaternion(tool.q).add(tool.pos).applyAxisAngle(yAxis,q.a)
    rod.x+=q.x;rod.y+=base;rod.z+=q.z
    const v=engine.screen(rod)
    return [innerWidth*v.x,innerHeight*v.y]
 }
 const [x,y]=project(.035),[a,b]=project(.421)
 const dx=e.clientX-x,dy=e.clientY-y,w=a-x,h=b-y
 const f=clamp((dx*w+dy*h)/max(.001,w*w+h*h))
 if(hypot(dx-f*w,dy-f*h)>(e.pointerType==='touch'?25:15))return
 // Hold the shaft away from the broth without jumping the spoon tip
 // under the pointer at the instant of contact.
 const pos=tool.pos.clone().applyAxisAngle(yAxis,q.a)
 const tip=engine.screen({x:pos.x+q.x,z:pos.z+q.z,y:site.y+base})
 return {x:tip.x*innerWidth-e.clientX,y:tip.y*innerHeight-e.clientY}
}
function radius(distance,site){return clamp(distance/site.radius,.242,.604)}
export function catchSpoon(c,angle,distance,hand=false){
 return c.gesture={kind:'spoon',start:c.time,goal:c.angle,reach:radius(distance,c.active),
    last:distance>c.active.radius*.16?angle:null,budget:0,started:false,done:false,
    ready:c.progress===1,hand}
}
export function moveSpoon(c,angle,distance){
 const g=c.gesture
 if(!g||g.kind!=='spoon'||g.done)return
 g.reach=radius(distance,c.active)
 if(distance<c.active.radius*.16){g.last=null;return}
 if(g.last===null){
    g.last=angle
    g.goal=c.angle+wrap(angle-c.angle)
    return
 }
 const delta=wrap(angle-g.last)
 if(!g.started){
    if(abs(delta)<.016)return
    g.started=true
    g.goal=c.angle+wrap(g.last-c.angle)
 }
 // Don't count crossing directly over the centre as a half turn.
 if(abs(delta)<1.626)g.budget=min(4,g.budget+abs(delta))
 g.goal+=delta
 g.goal=c.angle+clamp(g.goal-c.angle,-4.31,4.31)
 g.last=angle
}
export function advanceSpoon(c,dt){
 const g=c.gesture
 const difference=g.goal-c.angle
 const reached=abs(difference)<.004
 const arc=reached?difference:clamp(difference*(1-exp(-dt*46)),-dt*9.68,dt*9.68)
 const done=g.done&&reached
 c.angle+=arc
 c.motion=done?0:mix(c.motion,clamp(arc/(dt*5.447),-1.21,1.21),1-exp(-dt*28))
 c.stirRadius=mix(c.stirRadius||.47748,g.reach,1-exp(-dt*24))
 // Only the distance actually swept by the player earns cooking
 // progress. Reaching over to a pointer or holding still is free.
 const distance=min(g.budget,abs(arc))
 g.budget=reached?0:g.budget-distance
 if(done)c.gesture=null
 return distance
}

function inkSpot(e,cam,bowl){
 const at=bowl.localToWorld(new Vector3(0,drawingTop,0))
 const contact=atSurface(e.clientX/innerWidth,e.clientY/innerHeight,cam,{x:at.x,y:at.y-base,z:at.z})
 if(!contact)return
 const p=bowl.worldToLocal(at.add(new Vector3(contact.x,0,contact.z)))
 return {x:p.x,z:p.z,d:contact.length}
}
export function kitchenHands(r){
 const c=r.cooking
 let drag=null
 function ready(){
    if(!r.chef.inControl||c.tickets.open||!c.active||c.sample||c.offering||c.alpha<.896)return
    if(c.piping&&!c.piping.done&&c.age>=setTime)return c.active
    if(c.cutting&&(c.state==='select'||c.state==='slice'))return c.active
    if(c.current&&c.state==='stir'||canTouchPan(c))return c.active
 }
 function hit(e,engine){
    const site=ready()
    if(!site||!engine)return
    const cam=engine.subject().cam
    if(c.piping){
       const bowl=engine.crew.tools.platter.bowl
       const spot=inkSpot(e,cam,bowl)
       if(spot&&spot.d<drawingRadius+(e.pointerType==='touch'?.026:.017))return {kind:'decoration',site,cam,bowl,spot}
       return
    }
    if(c.griddle||c.braising)return panHit(r,e,engine,cam)
    const p=atSurface(e.clientX/innerWidth,e.clientY/innerHeight,cam,site)
    if(!p)return
    const margin=e.pointerType==='touch'?.023:.007
    if(c.cutting){
       if(abs(p.x)>site.w/2+margin||abs(p.z)>site.d/2+margin)return
       return {kind:'board',site,cam}
    }
    if(p.length<site.radius+margin)return {kind:'pot',site,p,cam}
    const offset=onHandle(e,engine,r,site)
    if(offset){
       const v=atSurface((e.clientX+offset.x)/innerWidth,(e.clientY+offset.y)/innerHeight,cam,site)
       if(v)return {kind:'pot',site,p:v,offset,cam}
    }
 }
 function press(e,engine){
    if(e.button!==0)return false
    const point=hit(e,engine)
    if(!point)return false
    const x=e.clientX,y=e.clientY
    let gesture
    if(point.kind==='decoration'){
       const {spot}=point,p=c.piping
       gesture=c.gesture={kind:'decoration',start:c.time}
       p.live=true
       drawingPoint(p,spot.x,spot.z,true)
    }else if(point.kind==='pan'){
       gesture=c.gesture=startPan(c,point,x,y)
    }else if(point.kind==='board'){
       gesture=c.gesture={kind:'board',start:c.time,x,swipe:false,cutting:false}
    }else{
       const {p}=point
       gesture=catchSpoon(c,p.angle-r.chef.a,p.length,!!point.offset)
       gesture.centre=!point.offset&&p.length<point.site.radius*.654
    }
    drag={point,gesture,x,y,id:e.pointerId,moved:false}
    return true
 }
 function valid(){
    return drag&&c.gesture===drag.gesture&&ready()===drag.point.site
 }
 function move(e){
    if(!drag||drag.id!==e.pointerId)return false
    if(!valid())return true
    const {point,gesture:g,x,y}=drag
    const dx=e.clientX-x,dy=e.clientY-y,pad=e.pointerType==='touch'?9:4
    if(hypot(dx,dy)>pad)drag.moved=true
    if(point.kind==='decoration'){
       const p=inkSpot(e,point.cam,point.bowl)
       if(p)drawingPoint(c.piping,p.x,p.z)
    }else if(point.kind==='pan'){
       movePan(r,drag,e,dx,dy)
    }else if(g.kind==='board'){
       if(g.cutting||c.chops||c.state!=='select')return true
       moveChoice(r,g,e,dx,dy)
       if(!g.swipe&&dy>15)g.cutting=true
    }else if(drag.moved){
       g.centre=false
       const {offset,cam,site}=point
       const p=atSurface((e.clientX+(offset?.x||0))/innerWidth,(e.clientY+(offset?.y||0))/innerHeight,cam,site)
       if(p)moveSpoon(c,p.angle-r.chef.a,p.length)
    }
    return true
 }
 function release(event){
    if(!drag)return
    const {gesture:g,moved}=drag
    const up=event?.type==='pointerup'&&event.pointerId===drag.id&&valid()
    if(c.gesture===g){
       if(drag.point.kind==='decoration'){
          if(c.piping)brushUp(c.piping,!up)
          c.gesture=null
       }else if(drag.point.kind==='pan')releasePan(r,g,up,moved)
       else if(up&&g.kind==='spoon'){
          // Finish a short remaining arc without carrying a large
          // backlog across a pause or an abrupt change of station.
          g.done=true;g.goal=c.angle+clamp(g.goal-c.angle,-.598,.598)
          if(!moved&&!g.started&&g.ready&&!g.hand)c.open(r)
       }else{
          if(up&&g.kind==='board'&&!g.swipe&&!g.cutting)c.open(r)
          if(g.kind==='spoon'){c.motion=0;c.stirRadius=0}
          c.gesture=null
       }
    }
    drag=null
 }
 function live(){
    return !!valid()
 }
 return {press,move,hit,release,live}
}
