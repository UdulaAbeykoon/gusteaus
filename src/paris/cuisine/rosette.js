// A drawing lives on the meal, in metres measured from the centre of
// the bowl. The pass, waiter's tray and every table will see the same
// strokes. Only the cook needs the input queue and the moving hand.
import {clamp,ease} from '../../run.js'
const {max,min,hypot,exp}=Math
export const drawingRadius=.0778
export const drawingTop=.071
export const drawingLimit=1352
export const setTime=.721
export const holdTime=.401
const bound=(x,z)=>{
 const f=drawingRadius/max(drawingRadius,hypot(x,z))
 return {x:x*f,z:z*f}
}
export function beginPiping(c){
 const art=c.carry.art={dots:[],spice:c.spice,version:0}
 c.piping={x:0,z:0,rest:0,done:false,queue:[],last:null,live:false,ink:0,
    stick:false,direct:false,park:0,stroke:0,art,force:0,sound:-5,until:-1}
 c.phase('pipe')
 c.pressed=false
}
export function clearDesign(c,r){
 const p=c.piping
 if(!p||p.done||c.state!=='pipe')return false
 p.art.dots.length=0;p.art.version++;p.done=false
 p.stroke=0;p.stick=false;p.last=null;p.queue.length=0
 p.live=false;p.ink=p.force=p.rest=0;p.until=-1;p.park=0;p.x=p.z=0
 c.gesture=null
 r.emit('erase')
 return true
}
export function drawingPoint(p,x,z,start=false){
 if(!Number.isFinite(x+z)||p.art.dots.length>=drawingLimit)return
 const target=bound(x,z)
 if(start&&p.park>0){
    p.x+=(-.103-p.x)*p.park;p.z+=(-.052-p.z)*p.park
    p.park=0
 }
 if(!start&&p.last&&hypot(target.x-p.last.x,target.z-p.last.z)<.00052)return
 if(p.queue.length>=362)return
 p.queue.push({...target,start})
 p.last=target
}
export function brushUp(p,abort=false){
 if(abort){
    p.queue.length=0;p.until=-1
 }
 p.last=null;p.live=false
}
function ink(p,c,r,point){
 const d=p.art
 if(d.dots.length>=drawingLimit)return false
 // Interruption while returning from the resting pose must not
 // leave the next keyboard stroke outside the porcelain lip.
 const {x,z}=bound(point.x,point.z)
 d.dots.push({x,z,line:p.stroke})
 d.version++
 p.until=c.age+.086
 if(c.age-p.sound>.116){
    r.emit('pipe',{x:point.x,spice:d.spice})
    p.sound=c.age
 }
 return true
}
function trace(p,c,r,to){
 const dx=to.x-p.x,dz=to.z-p.z,len=hypot(dx,dz)
 // Space droplets by distance travelled. A slow screen or a single
 // fast swipe must not turn the ribbon into a row of distant dots.
 const step=[.00349,.00163,.00267,.00446][p.art.spice]
 if(len>1e-9){
    let at=step-p.rest
    for(;at<=len;at+=step){
       if(!ink(p,c,r,{x:p.x+dx*at/len,z:p.z+dz*at/len}))break
    }
    p.rest=clamp(len-at+step,0,step)
 }
}
function paint(p,c,r,to,start){
 if(!start)trace(p,c,r,to)
 p.x=to.x;p.z=to.z
 if(start){
    p.stroke++;p.rest=0
    ink(p,c,r,to)
 }
}
export function keepDesign(c){
 if(!c.piping)return
 if(!c.piping.art.dots.length)delete c.carry.art
 c.piping=null;c.custom=false
}
export function pipeMeal(c,r,dt,input,pressed){
 const p=c.piping
 if(c.age<setTime){c.pressed=false;return}
 const x=input.x||0,z=-(input.z||0)
 const power=hypot(x,z)
 if(pressed)p.done=true
 if(!p.queue.length&&p.done){
    if(!p.retire){
       if(!p.art.dots.length)delete c.carry.art
       r.emit('plate',c.carry.title)
       c.gesture=null;c.pressed=false
    }
    p.retire=(p.retire||0)+dt
    p.force=0
    if(p.retire>=.586){
       keepDesign(c)
       c.finish()
    }
    return
 }
 if(p.live||p.queue.length){
    p.stick=false;p.direct=true
    // Resolve a fast flourish before the bowl leaves the stove.
    // A full drawing cannot leave a long series of queued moves.
    let available=p.done?Infinity:dt*.784
    while(available>0&&p.queue.length){
       const goal=p.queue[0]
       const dx=goal.x-p.x,dz=goal.z-p.z,gap=hypot(dx,dz)
       if(gap<=available){
          paint(p,c,r,goal,goal.start)
          p.queue.shift()
       }else{
          const next={x:p.x+dx*available/gap,z:p.z+dz*available/gap}
          if(goal.start){p.x=next.x;p.z=next.z;p.until=-1}
          else paint(p,c,r,next,false)
       }
       available-=gap
       if(p.art.dots.length>=drawingLimit){brushUp(p,true);break}
    }
 }else if(power>.072&&p.art.dots.length<drawingLimit){
    p.direct=false
    if(!p.stick)paint(p,c,r,p,true)
    const s=dt*.151/max(1,power)
    paint(p,c,r,bound(p.x+s*x,p.z+s*z),false)
    p.stick=true
 }else p.stick=false
 p.park=p.direct&&!p.live&&!p.queue.length&&p.art.dots.length?ease(.069,.382,c.age-p.until):0
 const wet=c.age<p.until?1:0
 p.ink+=(wet-p.ink)*(1-exp(-dt*(wet?60:29)))
 p.force=ease(.001,.958,p.ink)
 c.pressed=false
}
