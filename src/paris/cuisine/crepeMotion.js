import {Vector3,Quaternion,Euler} from 'three'
import {ease,mix,clamp} from '../../run.js'
import {manchon} from '../house/grip.js'
import {relativeTo} from './serviceFloor.js'
import {batterTime,burnTime,flambé,windTime,flightTime,catchTime,foldTime,serveTime,trajectory,topY} from './crepes.js'
const {sin,cos,PI,min,max,abs,exp}=Math
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const Q=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'))
const hold=(t,a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t))
const grip=(hand,along,normal,elbow,shape)=>({hand,along,normal,elbow,shape})
const transform=(point,q,at)=>point.applyQuaternion(q).add(at)
const up=V(0,1,0)
export const stemAngle=.276,stemLift=.204
export const stemTurn=Q(stemLift,stemAngle,0)
export const handleCentre=V(0,0,-.412).applyQuaternion(stemTurn).add(V(0,.003,0))
export const baseOfCake=topY+.00144

// All metres in the saucier's own frame. The animation has one pivot
// for the wrist, pan and batter. Release separates the sheet from it.
export function panStroke(c){
 const {state,age,griddle:p,tossed:b}=c
 const pos=V(),q=Q()
 const toss=state==='toss',land=state==='settle',shake=state==='rescue'
 const pan={pos,q,sear:p.brown,fill:p.mix,flip:p.turned?1:0,
    tip:0,fold:p.folded?1:0,rim:p.rim?1:0,throw:0,air:0,aim:0}
 if(state==='ladleful'){
    pan.fill=ease(.196,.812,p.mix)
 }else if(state==='round'||state==='readyFlip'){
    const a=c.swirl,f=c.tip,w=abs(f)
    pos.set(.044*w*sin(a),.057*w,-.036*w+.031*w*cos(a))
    q.copy(Q(.103*sin(a)*w,.049*sin(a*1.187)*w,.14*cos(a)*f))
    pan.tip=f
 }else if(toss&&age<windTime){
    const u=clamp(age/windTime),draw=hold(u,0,.681,.677,1)
    const lift=ease(.636,1,u)
    pos.set(.017*lift-.036*draw,.052*draw+.163*lift,-.067*lift-.166*draw)
    q.copy(Q(.114*draw-.163*sin(lift*PI),.096*draw,.031*draw))
    pan.throw=.25*draw
 }else if(toss||land||state==='rim'||shake){
    const u=toss?clamp((age-windTime)/flightTime):1
    const recovery=shake?ease(.069,.812,age):0
    const lower=land?ease(.041,catchTime,age):toss?0:1
    const follow=b?.caught?ease(b.when,b.when+.199,u+(land?age/flightTime:0)):0
    const sideways=b?.aim||0
    const centre=trajectory(u,p.side)
    const returnTo=land&&!p.rim?ease(0,.276,age):0
    const aim=mix(mix(sideways,p.side,follow),p.side,returnTo)
    const absorb=.053*hold(age,0,.164,.169,.421)*Number(land)
    const sweep=sin(u*PI)
    const tap=shake?hold(age,.071,.337,.391,.772):0
    const glow=1-lower
    pos.set(glow*(.017+.073*aim*ease(.043,.933,u))+.069*tap,
       glow*(.163-.062*u-.058*sweep)-absorb+.073*tap,
       (-.065-.128*u-.067*sweep)*glow-.102*tap)
    const nod=land?.161*sin(age*17.31)*exp(-age*5.4):0
    q.copy(Q(-.13*sweep+nod+.127*tap,.117*aim*sweep,.17*sweep*aim+.286*p.side*tap))
    pan.throw=glow*(.45+.55*sweep)
    pan.flip=u
    pan.rim=land?Number(p.rim)*ease(0,.227,age):pan.rim*(1-recovery)
    pan.air=sin(u*PI)
    if(toss){
       pan.flying=V(centre.x,centre.y+baseOfCake,centre.z)
       pan.aim=aim
    }
    if(!toss){
       const offset=(1-p.side*aim)*.073
       const back=land?ease(.008,.263,age):1
       pan.slide=mix(offset,p.rim?.066*(1-recovery):0,back)
    }
 }else if(state==='fold'){
    pan.fold=clamp(age/foldTime)
    pos.y=.014*sin(PI*pan.fold)
    q.copy(Q(.031*sin(pan.fold*PI*2),0,-.044*sin(pan.fold*PI)))
 }else if(state==='flambe'){
    const w=hold(age,.014,.317,1.394,burnTime),start=hold(age,0,.171,.181,.457)
    const k=c.tip*w
    pos.set(.026*k,.031*w+.034*start,-.034*w-.035*start)
    q.copy(Q(-.062*start+.014*w*sin(6*age),.019*w,-.142*k-.023*w*sin(8*age)))
    pan.aim=k
 }else if(state==='finishCrepe'){
    const a=clamp(age/serveTime),rise=hold(a,.023,.318,.677,.956)
    pan.plate=ease(.397,.674,a)
    const tilt=hold(a,.143,.472,.655,.867)
    const pull=hold(a,.648,.797,.806,.961)
    pos.set(.07*rise-.117*pull,.267*rise,-.252*rise+.038*pull)
    q.copy(Q(-.073*tilt,-.052*tilt,-.717*tilt))
 }
 return pan
}

const interpolate=(from,to,k)=>{
   const pose={}
   for(const field of ['hand','along','normal','elbow'])pose[field]=from[field].clone().lerp(to[field],k)
   pose.shape=k<.43?from.shape:to.shape
   return pose
}
export const ladleHome=V(.307,.021,-.086)
export const turnerHome=V(.381,.008,.069)
export const plateHome=V(.568,-.021,-.226)
export const bowlAxis=V(.471,.537,-1).normalize()
export const turnerAxis=Q(-.204,-.336,0)
const dormant=grip(V(.292,1.104,.412),V(.019,-.371,1),V(-.312,-1,-.151),V(1,-.421,-.489),'douce')

// Hold a small copper measure at the end of a long wooden shaft. The
// liquid runs over the left corner of the lip as that edge tilts down.
function measure(c,origin,act){
 const {state,age}=c,glaze=state==='glaze'
 const t=state==='ladleful'?age/batterTime:glaze?age/1.819:0
 const turn=hold(t,.024,.496,.616,.966)
 const flow=hold(t,.187,.317,.661,.781)
 const scale=glaze?.641:1
 const into=hold(t,.043,.28,.723,.935)
 const target=V(.052+.022*sin(t*7.83),.203-.038*turn,-.061+.026*cos(9*t)).add(origin)
 if(glaze){
    target.x+=.037*sin(t*16)
    target.y-=.008+.034*sin(PI*t)
    target.z+=.037*sin(t*7.52)
 }
 const position=origin.clone().add(ladleHome).lerp(target,into)
 position.y+=.078*sin(PI*into)
 const swivel=Q(-.031,.237*sin(t*5.131),turn*1.333)
 const spout=transform(V(-.054*scale,.003,-.009*scale),swivel,position)
 const axis=bowlAxis.clone().lerp(V(.821,.513+.096*turn,-.953).normalize(),into).normalize()
 const along=V(-.067,.981,.462).cross(axis).normalize()
 const normal=axis.clone().cross(along).normalize()
 const cap=transform(V(.053*scale,0,0),swivel,position)
 act.cream={position,swivel,scale,spout,axis,cap,turn,t,glaze,flow,into}
 const gripPoint=cap.clone().addScaledVector(axis,.274)
 const weight=(glaze?ease(0,.104,t):1)*(1-ease(.891,1,t))
 return interpolate(dormant,grip(gripPoint,along,normal,V(1.1,-.76,-.5),'grip'),weight)
}
// Follow each hinge during the fold. Start under the edge of the
// sheet, then withdraw the blade as the overlapping layers settle.
function tuck(c,origin,act){
 const f=c.age/foldTime
 const first=f<.484
 const u=first?ease(.044,.442,f):ease(.512,.91,f)
 const a=PI*u
 const radius=first?.111:.109
 const axis=first?V(-1,0,0):V(0,0,-1)
 const centre=origin.clone().addScaledVector(axis,radius*cos(a))
 centre.y+=topY+.003+radius*sin(a)+(first?.009:.015)*u
 const reach=hold(f,first?.014:.483,first?.107:.559,first?.351:.823,first?.481:.976)
 const lifted=hold(f,.054,.161,.793,.954)
 const point=origin.clone().add(turnerHome).lerp(V(.132,1.116,.59),lifted).lerp(centre,reach)
 point.y+=.078*sin(reach*PI)
 const along=V(.345+.373*Number(first),.244+.13*sin(a),-.844).normalize()
 const q=Q()
 q.setFromUnitVectors(V(0,0,-1),along)
 q.multiply(new Quaternion().setFromAxisAngle(V(0,0,1),a*.17))
 q.slerp(turnerAxis,1-reach)
 act.foldTool={point,q}
 const wrist=transform(V(0,.025,-.338),q,point)
 return interpolate(dormant,grip(wrist,manchon.along.clone().applyQuaternion(q),manchon.normal.clone().applyQuaternion(q),V(1.3,-.236,-.89),'manche'),hold(f,0,.064,.962,1))
}
const dishReady=(t)=>V(.274,1.163+.004*sin(3.64*t),.367)
export function crepeMotion(q,c,t,balance){
 const s=c.active
 const {x,z}=relativeTo(q,s)
 const origin=V(x,s.y,z)
 const state=c.state
 const pan=panStroke(c)
 const center=origin.clone().add(pan.pos)
 const finish=state==='finishCrepe',release=state==='release'
 const action={a:c.alpha,lean:.349-.128*pan.throw,nod:.321-.276*pan.throw,
    braced:.057-.04*pan.air,twist:.051+.027*pan.tip,sway:.057*pan.aim,point:center.clone(),skillet:pan}
 if(pan.flying)action.point=origin.clone().add(pan.flying)
 if(pan.plate)action.point.x+=.143*pan.plate
 const pivot=transform(handleCentre.clone(),pan.q,center)
 const rotation=pan.q.clone().multiply(stemTurn)
 action.right=grip(pivot,manchon.along.clone().applyQuaternion(rotation),
    manchon.normal.clone().applyQuaternion(rotation),V(-1.146,-.19+pan.throw*.36,-.809),'manche')
 const rest=dormant
 if(state==='ladleful'||state==='batter'||state==='glaze'||state==='approach'&&!c.griddle.dish){
    action.left=measure(c,origin,action)
    action.twist-=.236*action.cream.into
    action.lean+=.079*action.cream.into
 }else if(state==='flambe'){
    const lift=hold(c.age,0,.267,1.278,burnTime)
    action.lean-=.224*lift
    action.nod-=.132*lift
    action.left=interpolate(dormant,grip(V(.348,1.302,.301),V(.097,.173,1),V(-.121,-1,.188),V(1,-.633,-.53),'douce'),lift)
    action.point.y+=.109*flambé(c.age)
 }else if(state==='fold'){
    action.left=tuck(c,center,action)
    action.lean+=.141
    action.twist-=.326
 }else if(finish||release){
    const ratio=finish?clamp(c.age/serveTime):1
    const plate=origin.clone().add(plateHome).lerp(V(.197,1.059,.605),ease(.113,.367,ratio)).lerp(dishReady(t),ease(.701,1,ratio))
    const turn=Q()
    action.bowl={pos:plate,q:turn,dish:release?c.carry:c.griddle.dish,meal:true,dessert:true,ready:pan.plate>=1||release}
    const steady=balance(plate,turn)
    action.left=interpolate(dormant,steady,ease(0,.126,ratio))
    action.lean+=.107*hold(ratio,.0,.115,.131,.354)-.103*(release?1:pan.plate||0)
 }else action.left=rest
 return action
}
