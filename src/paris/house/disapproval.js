import {Vector3} from 'three'
import {chefs,base} from './layout.js'
import {axes} from './grip.js'
import {mix} from '../../run.js'
const {sin,PI}=Math
const V=(x,y,z)=>new Vector3(x,y,z)

// The lower hand goes under the opposite sleeve first. The hand above
// passes in front of it, settles onto the outside of that sleeve and
// is first to unfold. Solve in the unrotated frame of the chopping block.
export function foldSleeves(c,s,contact,fingers,normal){
 const upper=s>0,w=upper?c.upper:c.lower
 if(!w)return
 const {x,z}=chefs.commis
 const roll=sin(c.t*4.03)
 const height=c.breath+.007*c.lift-.011*c.click-.0041*c.shush
 const hand=upper?V(-.14048,1.14823+height,.18401):V(.12564,1.08659+height,.11589)
 const along=upper?V(-1,.2915+.042*roll,-.1458):V(1,.064,-.6688)
 const palm=upper?V(.0398,-1,-.1254):V(.6778,1,.9538)
 const q=axes(fingers,normal).q.slerp(axes(along,palm).q,w)
 contact.lerp(hand.add(V(x,base,z)),w)
 const arc=sin(w*PI)
 contact.x+=s*.038*arc
 contact.y+=arc*(upper?.074:.037)
 contact.z+=arc*(upper?.071:.095)
 fingers.set(0,1,0).applyQuaternion(q)
 normal.set(0,0,1).applyQuaternion(q)
 const pole=s<0?V(-1,.2,-.6):V(1,-.438,-1.113)
 return pole.lerp(upper?V(2.0938,-.558,.8058):V(-1.4627,-1.2181,.9486),w)
}
export function chinUp(c,body,yaw,pitch,turn,look,nod){
 const {fold,doubt,t,shush,lift,click,track}=c
 const turnTo=turn*look
 return {body:mix(body,-.057-.04*lift+.042*shush+.017*click,fold),
    yaw:mix(yaw,.06+.601*turnTo-.136*doubt+.169*shush,track),
    pitch:mix(pitch,.284+.363*nod-.04*doubt+.062*shush-.056*lift,fold),
    twist:.097*fold-.08*shush,roll:.014*sin(t*3.41)*fold-.038*doubt+.057*shush,
    cant:.174*doubt-.111*shush-.047*fold}
}

