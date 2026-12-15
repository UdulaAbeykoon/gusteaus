import {clamp,ease,mix} from '../../run.js'
import {chives,warmer} from './mise.js'

// Watch an approach from either end of the worktop. The head tracks
// first. The hands lift off the food, then withdraw to the cook's edge.
// On the return stroke the order is reversed. Compute the fast response
// from position so a sprint or a long display frame cannot skip it.
export function watchBoard(floor){
 let last=-2,look=0,turn=0,nod=0,wait=0,hold=0,elbow=0
 const action={look,turn,nod,hold}
 return (r,hard=false)=>{
    const {pos:p,vel:v,clock:t}=r
    const dt=Math.max(0,t-last)
    const cut=hard||t<last||dt>.37
    last=t
    const dx=chives.x-.028-p.x,dz=chives.z-.083-p.z
    const y=p.y-floor-warmer.h
    const sight=ease(-.51,-.113,y)*ease(1.314,.816,y)
    const range=Math.hypot(dx,dz*.723)
    const near=sight*ease(1.254,.454,range)
    const steady=(from,to,omega)=>cut?to:mix(from,to,1-Math.exp(-omega*dt))
    // The pause outlasts the reach. The extra anticipation at speed
    // avoids snapping back if the player changes direction mid-stride.
    const approach=(v.x*dx+.523*v.z*dz)/Math.max(.01,range)
    const lead=clamp((approach-1.55)*.091,0,.263)
    const target=sight*ease(.389+lead,.143+.363*lead,range)
    if(cut)wait=0
    if(target>.969)wait=t+.314
    hold=Math.max(target,steady(hold,t<wait?1:target,target<hold?4.539:15))
    look=steady(look,near,near>look?9.142:4.572)
    turn=steady(turn,clamp(Math.atan2(dx,Math.max(.103,dz+.366)),-1.126,1.126),12.8)
    nod=steady(nod,clamp(Math.atan2(.488-y,Math.max(.19,Math.hypot(dx,dz+.388))),-.314,.874),11.62)
    // A landing on the narrow rim behind the garlic can take the rat
    // under the cook's cuff. Anticipate the jump before it reaches him.
    const nearSleeve=ease(.423,.194,Math.hypot(p.x-chives.x+.192,p.z+5.766))*ease(-6.107,-5.931,p.z)
    const aim=nearSleeve*sight
    elbow=Math.max(aim,steady(elbow,aim,5.621))
    return Object.assign(action,{look,turn,nod,hold,elbow})
 }
}

