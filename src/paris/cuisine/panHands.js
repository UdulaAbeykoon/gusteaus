import {Ray,Vector3} from 'three'
import {clamp} from '../../run.js'
import {base} from '../house/layout.js'
import {stackAt} from './confitMotion.js'
import {pickStack,each} from './ratatouille.js'
import {stemTurn} from './crepeMotion.js'
import {crepeRadius} from './crepeShape.js'

const {sin,cos,abs,hypot,min,max,sign}=Math
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const up=V(0,1,0)
const flight=new Set(['batter','ladleful','round','readyFlip','toss','rim','filling','flambe'])
const copper=new Set(['fan','lay','baste'])
export function canTouchPan(c){
 if(c.gesture?.returning)return false
 return c.griddle?flight.has(c.state):c.braising&&copper.has(c.state)
}
// Resolve the ray against the moving cookware, including the inclined
// crêpe pan and its handle. During a toss the cake flies independently.
export function panHit(r,e,engine,cam){
 const c=r.cooking,site=c.active,q=r.chef,act=engine.crew?.hands?.work
 const here=V(site.x,base+site.y,site.z)
 const cursor=V(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,.5).unproject(cam)
 const ray=new Ray(cam.position,cursor.sub(cam.position).normalize())
 const pad=e.pointerType==='touch'?.029:.011
 const fromHand=v=>V(q.x+v.x*cos(q.a)+v.z*sin(q.a),base+v.y,q.z-v.x*sin(q.a)+v.z*cos(q.a))
 function hit(centre,radius,normal=up){
    const dot=ray.direction.dot(normal)
    if(abs(dot)<1e-6)return false
    const t=centre.clone().sub(cam.position).dot(normal)/dot
    return t>0&&ray.at(t,V()).distanceTo(centre)<radius+pad
 }
 const project=v=>{
    const p=engine.screen(v)
    return {x:p.x*innerWidth,y:p.y*innerHeight}
 }
 const wrap=(part,centre)=>({kind:'pan',part,site,aim:project(centre)})
 if(c.griddle){
    const pan=act?.skillet
    if(!pan)return
    if(pan.flying){
       const p=here.clone().add(pan.flying)
       if(ray.distanceToPoint(p)<crepeRadius+pad)return wrap('cake',p)
    }
    const centre=here.add(pan.pos),normal=up.clone().applyQuaternion(pan.q)
    const top=centre.clone().addScaledVector(normal,.028)
    if(hit(top,site.radius,normal)||hit(centre,site.radius,normal))return wrap('pan',top)
    const point=d=>V(0,0,-d).applyQuaternion(stemTurn).applyQuaternion(pan.q).add(centre)
    if(ray.distanceSqToSegment(point(.149),point(.533))<(.026+pad)**2)return wrap('handle',top)
    return
 }
 here.y+=.061
 if(c.state==='fan'&&act?.bowl){
    const bowl=fromHand(act.bowl.pos)
    bowl.y+=.055
    if(hit(bowl,.109)){
       let best=Infinity,index
       for(let i=c.fan.length/each;i<c.slots.length;i++){
          const top=fromHand(stackAt(c.slots[i]).add(act.bowl.pos))
          top.y+=.018
          const d=ray.distanceSqToPoint(top)
          if(d<best){best=d;index=i}
       }
       if(index!==undefined)return {...wrap('bowl',here),index}
    }
 }
 if(hit(here,site.radius))return wrap('pan',here)
 if(act?.tool?.kind==='palette'&&act.right){
    const tip=fromHand(act.tool.pos),wrist=fromHand(act.right.hand)
    if(ray.distanceSqToSegment(tip,wrist)<(.024+pad)**2)return wrap('paddle',here)
 }
}

export function startPan(c,point,x,y){
 if(point.part==='bowl'){
    pickStack(c,point.index)
    return {kind:'stack',index:point.index,start:c.time,u:0,returning:false}
 }
 const phase=c.state
 return {kind:'pan',phase,x,start:c.time,swipe:false,hold:false,axis:0,
    ready:c.progress===1,aim:phase==='flambe'||phase==='toss'}
}
export function moveChoice(r,g,e,dx,dy){
 if(abs(dx)>max(12,abs(dy)*1.143))g.swipe=true
 if(!g.swipe)return
 const stride=clamp(.109*min(innerWidth,innerHeight),32,93)
 const step=sign(e.clientX-g.x),c=r.cooking
 for(let i=0;i<6&&abs(e.clientX-g.x)>=stride&&sign(e.clientX-g.x)===step;i++){
    if(c.change(step))r.emit('select',c.griddle?c.flavour:c.cutting?c.selection:c.braising&&c.state!=='baste'?c.produce[c.lead]:c.spice)
    g.x+=step*stride
 }
}
export function movePan(r,drag,e,dx,dy){
 const {gesture:g,x,y,point}=drag
 if(g.kind==='stack'){
    // Project the drag onto the line from the picked stack to the pan.
    // A sideways miss should return the food to the bowl on release.
    const vx=point.aim.x-x,vy=point.aim.y-y
    const square=max(1,vx*vx+vy*vy)
    g.u=clamp((dx*vx+dy*vy)/square)
    g.off=abs(dx*vy-dy*vx)/square
    return
 }
 const c=r.cooking,w=clamp(min(innerWidth,innerHeight)*.17,41,153)
 if(g.aim){
    g.axis=clamp(dx/w,-1,1)
    return
 }
 if(g.phase==='rim'||g.flip)return
 if(g.phase==='readyFlip'&&!g.swipe&&-dy>max(17,w*.34)&&-dy>abs(dx)*.964){
    g.flip=true
    return
 }
 if(c.state==='round'||c.state==='ladleful'||g.hold){
    g.axis=clamp(dx/w,-1,1)
    return
 }
 moveChoice(r,g,e,dx,dy)
 // Begin basting, layering or pouring with a deliberate vertical drag.
 if(!g.swipe&&dy>16&&canHold(g))g.hold=true
}
function canHold(g){
 return g.phase==='batter'||g.phase==='round'||g.phase==='ladleful'||
    g.phase==='fan'||g.phase==='lay'||g.phase==='baste'&&!g.ready
}
export function panUse(c,g){
 if(g.kind!=='pan')return false
 if(!g.swipe&&canHold(g)&&c.time-g.start>.204)g.hold=true
 return g.hold
}
export function carryGesture(g,state){
 if(g?.kind==='stack')return state==='lay'
 if(g?.kind!=='pan')return false
 if(g.phase==='batter'||g.phase==='ladleful')return state==='ladleful'||state==='round'
 return g.hold&&(g.phase==='fan'||g.phase==='lay')&&copper.has(state)
}
export function releasePan(r,g,up,moved){
 const c=r.cooking
 if(g.kind==='stack'){
    if(!up||moved&&(g.u<.605||g.off>.52)){
       if(c.state==='lay'){g.returning=true;return}
       if(c.state==='fan')pickStack(c,g.index)
    }else if(c.state==='fan')c.open(r)
 }else if(up&&!g.hold&&!g.swipe){
    // A held swirl can never launch the crêpe or plate a dish. Each
    // hand-off needs its own deliberate tap or flick.
    const s=g.phase
    if(s==='toss'||s==='rim'||s==='filling'||s==='batter'||s==='fan'||s==='lay'||
       s==='readyFlip'&&(g.flip||!moved)||s==='baste'&&g.ready&&!moved)c.open(r)
 }
 c.gesture=null
}
