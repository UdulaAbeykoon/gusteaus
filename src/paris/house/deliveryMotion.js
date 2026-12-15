import {axes} from './grip.js'
import {plant} from './porteur.js'
import {v} from './posture.js'
import {walking} from './promenade.js'
import {passBell} from '../cuisine/stations.js'
import {placeSetting,progress,route} from '../cuisine/orders.js'
import {clamp,ease,mix} from '../../run.js'
const {sin,cos,PI}=Math

// The target comes from the actual rim position at both ends, not a
// memorised reach. The saucer stays level while the shoulders sway.
function toLocal(o,station){
 const dx=station.x-o.x,dz=station.z-o.z
 return v(dx*cos(o.yaw)-dz*sin(o.yaw),station.y,dz*cos(o.yaw)+dx*sin(o.yaw))
}
export function present(rig,p,signals){
 const {q,bend,lean,collect,lower,touch,grip,time:t,speed,stride,stance,look,smile}=p
 const bow=clamp(bend+lean)
 p.y-=.126*bend+.17*lean
 plant(rig,p,.023*bend+.018*lean)
 const waiting=(1-p.work)*(1-grip)*(1-bow)
 const torso=.053+.009*p.breath+.74*bend+.896*lean+.052*speed
 const turn=.061*stride*speed+.114*look+.08*waiting*sin(.823*t)
 const roll=.012*stance*p.work
 const gaze=.071*sin(t+.9)+.644*look-.062*speed+.419*waiting+.256*smile
 const nod=.11+.011*sin(t*2.1)+.464*bow+.035*speed*stride+.142*smile+.184*waiting*sin(t*.46+.3)
 rig.lean(torso,turn,roll,nod-torso,gaze-turn,.023*sin(2.2*t))
 const cup=v(0,1.139+.006*sin(t*2)+.082*p.y,.417+.009*stride)
 const pass=toLocal(p,passBell),destination=toLocal(p,p.site||placeSetting)
 cup.lerp(pass,collect).lerp(destination,lower)
 cup.y+=.167*sin(PI*lower)+.084*sin(PI*collect)
 p.cup=cup
 for(const arm of rig.arms){
    const s=arm.sign
    const walking=axes(v(s*.111,-.919,.394),v(-s,.077,.147)).q
    const holding=axes(v(-s*.108,.093,1),v(-s,.209,.009)).q
    const angle=walking.slerp(holding,grip)
    const outer=v(s*(.159+.046*(1-touch)),.042,-.105)
    const reach=cup.clone().add(outer)
    const goal=v(s*.258,.951+p.y+.057*speed*stride*stride,.063+.129*s*stride*speed)
    goal.lerp(reach,grip)
    const pole=v(s*.661,-1,-.51)
    arm.reach(goal,pole);rig.aim(arm.n+'Hand',angle)
    arm.quat=angle
 }
 const closed=(t+.94+.331*cos(t*.58))%4.39
 const blink=ease(.031,.118,closed)-ease(.141,.256,closed)
 const say=smile*ease(28.11,28.71,q)
 signals.set(blink,.097*p.stride+.171*waiting,-.318*bow-.134*grip,
    .033+say*(.42+.318*sin(t*12.533)),smile*.686)
}

export function runnerStep(actor,q,t,trip,step=q){
 const {root,rig,acting}=actor
 const p=Object.assign(walking(step,trip?.road?.route||route,t),progress(q),{q,site:trip?.road?.site})
 root.position.set(p.x,0,p.z);root.rotation.y=p.yaw
 root.updateWorldMatrix(true,false)
 rig.space()
 present(rig,p,acting)
 return p
}
