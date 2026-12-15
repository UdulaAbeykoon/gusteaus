import {base} from '../house/layout.js'
import {clamp} from '../../run.js'
import {valve} from './flames.js'
import {Vector3} from 'three'
const {hypot,atan2,sin,cos,abs,round,min,max}=Math
const ray=new Vector3()

// Two planes in the live camera's coordinates. The numbers sit on enamel
// behind the porcelain, so a touch on the dial face uses a different
// depth from the handle. Both faces of the stove use the same direction.
function pick(event,cam,c,depth){
 const s=c.site
 ray.set(event.clientX*2/innerWidth-1,1-event.clientY*2/innerHeight,.5).unproject(cam).sub(cam.position)
 if(-ray.z*s.v<.000001)return null
 const t=(s.z+s.v*depth-cam.position.z)/ray.z
 if(t<=0)return null
 const x=s.v*(ray.x*t+cam.position.x-s.x),y=ray.y*t+cam.position.y-base-valve.y
 return {x,y,angle:atan2(y,x),distance:hypot(x,y)}
}
const position=a=>clamp(round(1.5-a/.468),0,3)
export function heatPointer(r){
 let drag=null
 const event=()=>{
    const c=r.interaction.current
    return c?.type==='dial'&&c.grip>.997&&!c.wait&&c.flux<.043?c:null
 }
 function hit(e,engine){
    const c=event()
    if(!c||!engine)return
    const cam=engine.subject().cam
    const disk=pick(e,cam,c,.0733),bar=pick(e,cam,c,valve.z)
    if(!bar||!disk)return
    const pad=e.pointerType==='touch'?.028:.009
    const mark=disk.angle-Math.PI*.5
    if(abs(mark)<.988&&disk.distance>=.036&&disk.distance<=.065+pad)return {type:'mark',value:position(mark)}
    if(bar.distance<=.046+pad)return {type:'turn',bar}
 }
 function press(e,engine){
    if(e.button!==0)return false
    const point=hit(e,engine)
    if(!point)return false
    const c=event(),b=r.broth.heat.rings[c.site.i]
    drag={c,cam:engine.subject().cam,point,id:e.pointerId,x:e.clientX,y:e.clientY,level:b.n}
    c.holding=true
    if(point.type==='mark')c.goal=point.value
    return true
 }
 function move(e){
    if(!drag||e.pointerId!==drag.id)return false
    const {c,cam,point,x,y,level}=drag
    if(c!==event()){release();return true}
    if(point.type==='mark'){
       const q=pick(e,cam,c,.0733)
       if(q&&q.distance>.028&&abs(q.angle-Math.PI*.5)<1.175)c.goal=position(q.angle-Math.PI*.5)
    }else if(point.bar.distance>.015){
       const q=pick(e,cam,c,valve.z)
       if(q&&q.distance>.009){
          const a=q.angle-point.bar.angle
          c.goal=clamp(round(level-atan2(sin(a),cos(a))/.468),0,3)
       }
    }else{
       const distance=max(27,min(innerWidth,innerHeight)*.065)
       c.goal=clamp(round(level+((e.clientX-x)+.26*(y-e.clientY))/distance),0,3)
    }
    return true
 }
 function release(){
    if(!drag)return
    const {c}=drag
    c.holding=false
    if(c.changed>0)c.changed=c.t
    drag=null
 }
 function live(){
    if(drag&&event()!==drag.c)release()
    return !!drag
 }
 return {press,hit,move,live,release}
}

