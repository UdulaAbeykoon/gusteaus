import {axisPair} from '../controls.js'
import {clamp} from '../../run.js'
const {min,max,hypot}=Math

// Pick the projected path of a lock from the actual grip to the roots.
// A press near the hat, but outside the two curls, remains a camera orbit.
function closest(p,x,y,w,h,engine){
 const limit=clamp(min(w,h)*.033,p==='touch'?21:13,36)
 let best=limit,side=0
 for(const {side:sign,points} of engine.crew.curls.handles()){
    let a,b
    for(const point of points){
       const q=engine.screen(point)
       if(q.behind)break
       const i=q.x*w,l=q.y*h
       if(a!=null){
          const u=i-a,t=l-b
          const f=clamp(((x-a)*u+(y-b)*t)/max(.0001,u*u+t*t))
          const d=hypot(a+u*f-x,b+t*f-y)
          if(d<best){best=d;side=sign}
       }
       a=i;b=l
    }
 }
 return side
}

export function curlSteering(r){
 const ready=()=>r.chef.inControl&&r.chef.inside&&r.chef.cutaway>.66&&r.chef.look<.27&&!r.cooking.active&&!r.cooking.following
 let drag=null
 function release(){drag=null}
 function hit(event,e){
    return ready()&&e?closest(event.pointerType,event.clientX,event.clientY,innerWidth,innerHeight,e):0
 }
 function press(event,e){
    const side=event.button===0&&hit(event,e)
    if(!side)return false
    const span=clamp(min(innerWidth,innerHeight)*.125,39,113)
    drag={startX:event.clientX,startY:event.clientY,id:event.pointerId,span,side,x:0,z:0}
    return true
 }
 function move(event){
    if(!drag||event.pointerId!==drag.id)return false
    if(!ready()){release();return true}
    const dx=event.clientX-drag.startX,dy=drag.startY-event.clientY
    const [x,z]=axisPair(dx/drag.span,dy/drag.span,.074,1.136)
    if(!drag.active&&hypot(x,z)>.078){
       drag.active=true;r.emit('rustle',true)
    }
    drag.x=x;drag.z=z
    return true
 }
 function input(){
    if(!ready())release()
    return drag
 }
 return {press,hit,release,move,input}
}
