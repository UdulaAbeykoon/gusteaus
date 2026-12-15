import {Raycaster,Vector3} from 'three'
import {clamp} from '../../run.js'
import {base,chefs,pastry,fungus} from '../house/layout.js'
import {chives,warmer,maple} from '../house/mise.js'
import {ladleMotion,pinMotion,potSeat} from './utensils.js'
import {capX,capZ} from './champignons.js'

const {sin,cos,min,max,hypot}=Math
const a=new Vector3(),b=new Vector3(),pick=new Raycaster()

function activity(r){
 const h=r.interaction,p=h.prompt,b=h.balance
 if(r.room!=='kitchen'||r.chef.mounted||r.broth.dive||r.ride||r.rope||
    r.cooking.following||r.cooking.tickets.open)return
 if(h.current)return h.current.type==='lesson'&&!h.mushrooms.finish?'slice':null
 if(b){
    if(b.release||b.returning||b.won)return
    if(b.kind==='chives')return 'pull'
    return b.kind==='ladle'?'spoon':'roll'
 }
 if(!r.ground)return
 if(p?.type==='lesson')return 'mushroom'
 if(p?.type==='chives')return 'chives'
 if(p?.type==='ladle')return 'ladle'
 if(p?.type==='flour'&&p.extra?.type==='rolling')return 'pin'
}

// Keep the hit volumes on the instrument, including the moving handle
// of the ladle and the line between Skinner's fingers and the rat's paws.
export function chefHit(r,ray,pad=0){
 const type=activity(r)
 if(!type)return
 const h=r.interaction,ride=h.balance
 const on=radius=>ray.distanceSqToSegment(a,b)<(radius+pad)**2
 const spot=radius=>ray.distanceSqToPoint(a)<(radius+pad)**2
 switch(type){
    case 'mushroom':case 'slice':{
       a.set(capX,base+fungus.y+.022,capZ)
       if(spot(.056))return type
       // During the lesson the whole block can be used to cue a cut.
       if(type==='slice'){
          a.set(fungus.x-.154,base+fungus.y+.021,fungus.z)
          b.set(fungus.x+.154,a.y,fungus.z)
          if(on(.145))return type
       }
       return
    }
    case 'chives':{
       const y=base+warmer.h+maple.h+.022
       a.set(chives.x-.192,y,chives.z+.097)
       b.set(chives.x-.009,y,chives.z)
       if(on(.043))return type
       a.set(chives.x+.077,y,chives.z-.056)
       if(spot(.063))return type
       return
    }
    case 'pull':{
       const m=ride.motion
       a.copy(ride.clasp||m.centre)
       b.copy(m.hand)
       if(on(.052))return type
       return
    }
    case 'ladle':case 'spoon':{
       const m=ride?.motion||ladleMotion(r.clock,r.broth.pans[potSeat].swim)
       const v=m.here,d=m.shaft
       a.set(chefs.elder.x-v.x,base+v.y,chefs.elder.z-v.z)
       b.set(a.x-.408*d.x,a.y+.408*d.y,a.z-.408*d.z)
       if(on(.024))return type
       a.copy(m.seat)
       if(spot(.057))return type
       return
    }
    case 'pin':case 'roll':{
       const m=ride?.motion||pinMotion(r.clock,r.clock-h.fixtures.flour)
       const x=.226*cos(m.yaw),z=.226*sin(m.yaw)
       a.set(pastry.x-x,base+m.y,m.z+z)
       b.set(pastry.x+x,base+m.y,m.z-z)
       if(on(pastry.radius+.005))return type
    }
 }
}

export function chefGestures(r,act){
 let hand=null
 function hit(e,engine){
    if(!engine||!activity(r))return
    pick.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},engine.subject().cam)
    return chefHit(r,pick.ray,e.pointerType==='touch'?.021:.004)
 }
 function press(e,engine){
    hand=null
    if(e.button!==0)return false
    const type=hit(e,engine)
    if(!type)return false
    const scale=clamp(min(innerWidth,innerHeight)*.189,58,126)
    hand={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:0,z:0,t:0,scale,type,
       threshold:e.pointerType==='touch'?11:5,moved:false,started:false}
    return true
 }
 function start(p){
    if(activity(r)!==p.type)return false
    if(p.type==='mushroom'||p.type==='chives'||p.type==='pin'||p.type==='ladle'){
       if(!act(p.type==='pin'))return false
       p.type=activity(r)
       if(!p.type)return false
    }else if(p.type==='slice'||p.type==='pull'){
       // Even if the finger lifts before the next animation beat,
       // remember a quick cut or tug just like a tap on the button.
       act(false)
    }
    p.started=true
    return true
 }
 function move(e){
    const p=hand
    if(!p||p.id!==e.pointerId)return false
    const dx=e.clientX-p.ox,dy=e.clientY-p.oy
    if(!p.moved&&hypot(dx,dy)<p.threshold)return true
    if((p.type==='mushroom'||p.type==='slice')&&!p.started){
       hand=null
       return false
    }
    if(!p.started&&!start(p)){hand=null;return true}
    p.moved=true
    p.x=clamp(dx/p.scale,-1,1)
    p.z=clamp(-dy/p.scale,-1,1)
    return true
 }
 function input(dt,override){
    const p=hand
    if(!p)return
    if(override||activity(r)!==p.type){hand=null;return}
    p.t+=dt
    if(!p.started&&(p.type==='chives'||p.type==='mushroom'||p.type==='slice'||p.type==='pull')&&p.t>=.184){
       if(!start(p)){hand=null;return}
    }
    if(p.type==='spoon'&&!p.moved&&!p.started&&p.t>.355&&r.interaction.prompt?.extra?.fromLadle){
       act(true);hand=null
       return
    }
    if(p.started){
       if(p.type==='slice')return {use:true}
       return {x:p.x,z:p.z,use:p.type==='pull'}
    }
 }
 function release(e){
    const p=hand
    hand=null
    // A cancel, pinch or keyboard action can never advance a recipe.
    if(!p||p.started||p.moved||p.id!==e?.pointerId||e?.type!=='pointerup'||activity(r)!==p.type)return
    if(hypot(e.clientX-p.ox,e.clientY-p.oy)>p.threshold)return
    act(p.type==='pin')
 }
 return {hit,press,move,input,release,live:()=>!!hand}
}
