import {base,work,serving} from './layout.js'
import {board,maple,trivet,warmer,byGlass} from './mise.js'
import {ease,mix} from '../../run.js'
// The controller stands on the support under its centre. The animated
// paws are up to a decimetre away, often on opposite sides of the ledge.
// Measure the actual rim, without the capsule's extra 33 mm of padding.
function rim(b,x,z){
 const dx=b.w*.5-Math.abs(x-b.x),dz=b.d*.5-Math.abs(z-b.z)
 return dx<0&&dz<0?-Math.hypot(dx,dz):Math.min(dx,dz)
}
const surfaces=[maple,trivet,board]
export function boardStride(r,heading){
 const p=r.pos
 if(!r.ground||p.y<base+.891||p.y>base+.97||r.walling||
     !['board','counter','prep'].includes(r.surface))return null
 let edge=-.319,B
 for(const b of surfaces){
    const d=rim(b,p.x,p.z)
    if(d>edge){B=b;edge=d}
 }
 if(!B)return null
 const level=base+(B===board?work.h:warmer.h)
 const floor=level+(B===board?0:.0005),top=level+B.h
 const h=top-floor
 const sx=Math.sin(heading),sz=-Math.cos(heading)
 const lead=rim(B,p.x+.105*sx,p.z+.105*sz),back=rim(B,p.x-.105*sx,p.z-.105*sz)
 const approach=Math.min(1,Math.max(0,(lead-back)/.135))*r.moving
 const align=ease(-.17,-.073,edge)*(1-ease(-.011,.139,edge))
 const amount=ease(-.122,.056,edge)
 const lift=h*amount+.0039*align*approach
 // Pitch up as the wrists meet the board, and keep the hind pads low
 // until the heels take the rim. The same field works in reverse.
 const pitch=Math.atan2(h*(ease(-.038,.063,lead)-ease(-.063,.018,back)),.207)
 return {
    height:floor+lift,pitch:1.17*pitch,
    rise:align*approach,
    // The wrist follows a continuous lift curve. Load the individual pads
    // against the sharp lip, since the front toes can already be over it.
    pad(x,z){return rim(B,x,z)>=-.000002?top:floor},
    near(x,z){return Math.abs(rim(B,x,z))<.19},
    // Shorten the last hind step to leave the heel on the wood, or
    // reach beyond the lip before taking weight on the steel. Decide
    // in world coordinates so the planted paw stays put throughout.
    place(q,lift){
       if(back<lead||lift>.81||r.pace<1.65)return
       const d=-rim(B,q.x,q.z)
       const adjust=d<.018?-Math.max(0,d+.005):Math.max(0,.032-d)
       const extent=adjust*ease(1.65,2.81,r.pace)*(1-ease(.07,.81,lift))
       q.x+=sx*extent;q.z+=sz*extent
    },
    surface(x,z,y){
       if(y<floor-.003||y>top+.00063)return y
       return floor+h*ease(-.044,-.019,rim(B,x,z))
    }
 }
}

// The centre-of-mass path and the feet are separate. Blend the rib cage
// over the three steps of the collision shape, then load each pad and
// nail against the actual porcelain and sliced vegetables.
export function plateStride(r,heading,dish){
 const p=r.pos
 if(!r.ground||r.walling)return null
 const b=p.z<0?byGlass:serving
 const floor=base+b.h+(b===byGlass?.0005:0)
 const dist=(x,z)=>Math.hypot(x-b.x,z-b.z)
 const reach=b.s*1.54+.153
 if(dist(p.x,p.z)>reach||p.y<floor-.001||p.y>floor+.062)return null
 if(!r.supportBlock?.precise&&!r.supportBlock?.narrowRim&&!['counter','prep'].includes(r.surface))return null
 const sx=Math.sin(heading),sz=-Math.cos(heading)
 function axis(s){
    const d=dist(p.x+s*sx,p.z+s*sz)/b.s
    return floor+b.s*(.174*ease(1.987,1.319,d)+.173*ease(1.367,.846,d)+.131*ease(.964,.371,d))
 }
 const lead=axis(.065),hind=axis(-.065),target=axis(0)*.57+(lead+hind)*.215
 const amount=ease(.021,.328,r.moving)
 // Leave space for the soft underside of the coat as the pelvis
 // passes the high point on the rolled edge of the platter.
 const edge=dist(p.x,p.z)-1.54*b.s
 const clear=.0019*ease(-.09,.002,edge)*(1-ease(.047,.069,edge))
 return {
    china:true,height:mix(p.y,target,amount)+clear,pitch:Math.atan2(lead-hind,.147)*amount*.674,
    rise:0,
    near(x,z){return dist(x,z)<reach+.022},
    pad(x,z,lower){return Math.max(floor,dish(x,z,lower))},
    place(q,lift){
       if(!amount)return
       const d=dist(q.x,q.z),gap=d-1.54*b.s
       if(gap<=-.006||gap>=.033)return
       // When the heel steps down just outside the plate, leave enough
       // space for the radius of the hock as well as the pad. Release
       // the adjustment on the high point of the return stroke.
       const amountOut=ease(-.006,.008,gap)*(1-ease(.013,.033,gap))
       const offset=.0095*amountOut*amount*(1-ease(.48,.998,lift))
       q.x+=offset*(q.x-b.x)/d
       q.z+=offset*(q.z-b.z)/d
    },
    surface(x,z,y){return y}
 }
}
