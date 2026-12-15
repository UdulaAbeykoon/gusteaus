import {axes} from './grip.js'
import {v,rot} from './posture.js'
import {handScale,stemGrip,carteGrip} from './grasp.js'
import {cuillere} from './potage.js'
import {carte} from './carte.js'
import {flute} from './toast.js'
import {gloves} from './manchette.js'
const {sin,cos}=Math
const frame=(q,s=-1)=>q.clone().multiply(axes(v(0,0,1),v(-s,0,0)).q)
const seat=v(0,0,0)
export function manner(rig,guest,models,m){
 const {model:id,meal}=guest
 const size=handScale[id]
 const glass=meal==='dessert'?flute(rig.root,m,id):null
 const bar=meal==='menu'&&id==='business-woman'?carte(rig.root,m,size):null
 const spoon=id==='teacher'||guest.service?cuillere(rig,m,size,guest.service,id):null
 const [right,left]=rig.arms
 gloves(rig,id,models,m,guest.id,guest.service)
 function reach(a,point,angle,grip=seat,pole){
    const s=a.sign
    const from=v(-s*grip.x,grip.y,grip.z).multiplyScalar(size).applyQuaternion(angle)
    const goal=point.clone().sub(from)
    const qa=a.reach(goal,pole||v(s*.427,-1,-.618))
    rig.aim(a.n+'Hand',angle)
    const wrist=rig.point(a.n+'Hand')
    a.place=wrist.clone().add(from)
    a.bend=Math.acos(Math.min(1,Math.max(-1,wrist.sub(qa.mid).normalize().dot(v(0,1,0).applyQuaternion(angle)))))
    a.quat=angle
    return a.place
 }
 function settle(a,act){
    const s=a.sign
    const height=id==='teacher'?.767:id==='elderly-woman'?.721:.712
    const centre=v(s*.169,height+.007*act.breath,.116+.027*act.wave)
    const F=v(-s*.411,-.358,.89),N=v(-s*.153,-.89,.172)
    const savour=(act.hand||0)*(1-act.notice)
    const attitude=axes(F,N).q
    if(savour){
       // The palm comes to the brooch, on the inside of the table edge.
       // Present the fingers as the shoulders relax after the first taste.
       centre.lerp(v(.136,1.058+.009*act.breath,.209),savour)
       centre.x+=.076*sin(Math.PI*savour)
       centre.z+=.087*sin(Math.PI*savour)
       attitude.slerp(axes(v(-.646,.728,.093),v(-.319,.081,-.933)).q,savour)
    }
    reach(a,centre,attitude,seat,v(s*.467,-.432,-1.16))
 }
 function toast(t,a){
    const down=a.rest||0
    const b=a.raise*(1-a.notice*.51)*(1-down),man=id==='elderly-man'
    const theta=.284+.067*b+.054*a.wave+(man?.081:0)*a.notice
    const x=-.186+.072*b+.014*sin(t+guest.phase)-.087*a.notice-.026*down
    const y=.907+.011*a.breath+b*(man?.228:.181)+.151*a.notice-.152*down
    const z=.387+(man?.126:.071)*b+.02*a.speech-.051*a.notice-.035*down
    const roll=-.027-.065*b+.009*sin(2.46*t+guest.phase)
    const q=rot(roll,theta)
    const point=reach(right,v(x,y,z),frame(q),stemGrip,v(-.548,-1,-.539).lerp(v(-1.1,man?-.2:.1,-.6),a.notice))
    glass.group.position.copy(point);glass.group.quaternion.copy(q)
    glass.tilt.value=roll+.034*b*sin(t*7+guest.phase)
    settle(left,a)
 }
 function gesture(t,a){
    const strength=a.speech*(.19+.81*a.wave),active=a.listen*.23+strength
    const axis=id==='man'?.159:.116
    const x=-.164-.086*strength-.007*sin(t*1.913)
    const y=.836+.034*a.breath+axis*active
    const z=.247+active*.08
    const F=v(.514+.283*strength,.042+.365*strength,.851)
    const N=v(.719,-.15+.904*strength,-.47)
    reach(right,v(x,y,z),axes(F,N).q,seat,v(-.592,-1,-.559))
    settle(left,a)
 }
 function menu(t,a){
    const centre=v(.006+.013*sin(t),.927+.007*a.breath-.026*a.notice,.491+.009*a.wave-.18*a.notice)
    const basis=rot(.156+.022*a.breath-.472*a.notice,.054*sin(t*.873),.016*a.wave)
    if(a.share){
       centre.lerp(v(.002+.002*sin(t),.978+.0023*a.breath,.441+.002*a.wave),a.share)
       basis.slerp(rot(.34+.016*a.breath,.012*sin(t*.831),.013*a.wave),a.share)
    }
    bar.root.position.copy(centre);bar.root.quaternion.copy(basis)
    for(const arm of rig.arms){
       const s=arm.sign
       const side=bar.turn(s)
       const contact=v(bar.half*s,-.031+.023*(a.share||0),0).applyQuaternion(side).applyQuaternion(basis).add(centre)
       reach(arm,contact,frame(basis.clone().multiply(side),s),carteGrip,v(.122*s,-1,-.843).lerp(v(.32*s,-1,-2.31),a.notice*(1-(a.share||0))))
    }
 }
 return (t,a)=>{
    if(glass)toast(t,a)
    else if(spoon){spoon(right,reach,t,a);settle(left,a)}
    else if(bar)menu(t,a)
    else gesture(t,a)
 }
}
