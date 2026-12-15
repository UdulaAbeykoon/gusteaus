import {Quaternion,Vector3} from 'three'
import {landingPad} from './epaulette.js'
import {bandGrip} from '../house/grasp.js'
import {greeting,palmCentre} from './visit.js'
import {passenger} from '../cast/performance.js'
import {hatBand} from '../cast/toque.js'
import {base} from '../house/layout.js'
import {ease,clamp,mix} from '../../run.js'
import {tastingEyes,followLip} from './gouter.js'
import {manualWork} from './workMotion.js'
import {stride} from './stride.js'
import {timing,inLining} from './tandem.js'
import {relativeTo} from './serviceFloor.js'
const {PI,sin,cos,atan2,hypot,max,abs}=Math
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const Y=V(0,1,0)
const headsUp=V(0,0,1)

export function puppeteer(actor){
 const {root,face}=actor
 const move=stride(actor)
 let sleeves,previous
 const palms=new WeakMap()
 const palm=V(),shoulder=V(),curls=V(),brow=V(),ear=V(),bonnet=V(),pupils=V()
 const greetingPoint=V(),towardsPalm=V(),placement=V()
 const here={greetingPoint,palm,shoulder,curls,brow,ear,bonnet,pupils,crown:new Quaternion(),hat:new Quaternion()}
 const head=(x,y,z)=>face.root.localToWorld(V(x,y,z))
 const idle=(s,rate,t,q,fold)=>{
    const u=sin(q.stride),slide=cos(q.stride)
    const h=sin(t*.936+1.4*s),k=.036*sin(1.398*t+.62*s)
    const hand=V(s*(.241+.012*h+rate*.039),.739+.028*h+.112*rate+.033*s*slide*rate,.146+k+.251*rate*s*slide)
    const along=V(-.11*s,-1,.119+.261*s*slide*rate)
    const normal=V(-s,.27,-.13)
    const elbow=V(s*.254,-.683,-1.109)
    // Grip the apron hem, fiddle with the lapel and occasionally offer
    // an open palm to the rat on the worktop.
    const up=fold*(s>0?1:.633)
    hand.lerp(V(s*.16,1.086+.012*h,.213+.024*h),up)
    along.lerp(V(-s*.724,.16,.721),up)
    normal.lerp(V(.066*s,-.819,-.481),up)
    return {hand,along,normal,elbow,shape:fold>.436?'main':'douce'}
 }
 function handle(s,q,t,p,pose){
    const moving=ease(.042,1.34,q.speed)
    const {hand,along,normal,elbow,shape}=pose
    let use=shape
    const lift=s===p.side
    const amount=lift?(p.full?0:p.reach):p.touch
    if(amount>0){
       let position,fingers,outside
       if(lift){
          position=V(.229*s,mix(1.074,1.512,p.hand),mix(.501,.387,p.hand))
          fingers=V(-.116*s,.033,1)
          outside=V(.051*s,1,-.033)
          if(q.visit){
             const v=q.visit,w=v.weight
             const offered=placement.clone()
             position.lerp(offered,w)
             // The inward sweep remains in front of the chef's nose.
             position.z+=.063*4*w*(1-w)
             fingers.lerp(V(-.948*s,.146,.165),w)
             outside.lerp(V(.098*s,1,-.112),w)
          }
       }else{
          // Place the wrist in the moving hat frame, including the lean
          // of the cap and slope of its hem. The reach solver takes its
          // aim 63 mm along the palm and 41 mm inside the grip.
          const {radius,head:scale,drop}=bandGrip
          const rim=face.hat.root
          const y=hatBand+.077*79*s+(63-drop)/scale
          position=rim.localToWorld(V(s*(radius-41)/scale,y,0)).sub(V(0,base,0))
          fingers=V(0,1,0).transformDirection(rim.matrixWorld)
          outside=V(-s,0,0).transformDirection(rim.matrixWorld)
       }
       const w=ease(0,.918,amount)
       hand.lerp(position,w);along.lerp(fingers,w)
       if(lift)hand.y+=.036*4*w*(1-w)
       normal.lerp(outside,w)
       elbow.lerp(lift?V(s,-.78,-.19):V(s*1.3,-.17,.79),w)
       if(lift&&q.visit)elbow.lerp(V(s*.928,-1,.873),q.visit.weight)
       if(amount>.162)use=lift?'plateau':'calot'
    }
    if(q.visit?.support&&!lift){
       const v=q.visit,w=v.support
       const rest=placement.clone()
       // The fingertips curve around the ulnar edge. Work from the
       // palm centre here so the lower hand shares every breath.
       hand.lerp(rest.add(V(s*.00452,-.07165,-.00799)),w)
       along.lerp(V(-s*.169,.4374,1),w)
       normal.lerp(V(-s*.195,1,-.2013),w)
       elbow.lerp(V(s*.419,-.936,-1.5945),w)
       if(w>.152)use='douce'
    }
    const limb=s>0?actor.left:actor.right
    limb.shape(use)
    limb.reach(hand.add(V(0,base,0)),along,normal,0,elbow,pose.relax)
    if(lift)palm.copy(limb.aligned.localToWorld(V(0,.074,.023)))
 }
 function animate(q,t,player,c){
    const act=manualWork(q,c,t)
    if(c?.active)previous=act
    else if(previous&&c?.retract&&q.inControl){
       const amount=c.releaseWeight
       act.a=previous.a*amount
       for(const k of ['lean','braced','twist','nod','sway','point','right','turn','delight','thanks'])act[k]=previous[k]
       if(!act.bowl)act.left=previous.left
       else if(previous.bowl?.table){
          act.bowl.pos.lerp(previous.bowl.pos,amount)
          for(const field of ['hand','along','normal','elbow'])act.left[field].lerp(previous.left[field],amount)
       }
    }else previous=null
    here.work=act
    const p=timing(q),s=c?.carry?1:q.side,speed=ease(.022,1.46,q.speed)
    p.full=!!c?.carry;p.side=s
    const wave=sin(1.347*t),beat=sin(2.163*t+.161)
    root.position.set(0,0,0);root.rotation.y=0
    root.updateWorldMatrix(true,true)
    const offer=p.reach*(1-p.hand)*(p.full?.456:1)
    const high=p.touch*p.open
    // A hand rises alongside the face. Finish the turn before the
    // second leap so the apprentice can see his tiny passenger.
    const held=q.mode==='lift'&&!p.full?
       ease(.479,.977,q.age)*(1-ease(1.347,1.882,q.age)):0
    const rising=held*p.hand
    const visit=q.visit,stay=visit?.weight||0,reply=visit?.reply||0
    const brush=visit?.brush||0
    const nodToPalm=.047*held+.016*rising-.156*ease(1.31,1.493,q.age)*held+.029*stay+.054*brush+.037*reply*sin((visit?.call||0)*18.6)
    const perched=p.full&&q.mode==='lift'?ease(.246,.533,q.age)*(1-ease(1.203,1.749,q.age)):0
    const peek=ease(.312,.99,q.look)
    const invite=q.mode==='rat'?1:q.mode==='lift'?1-ease(0,.34,q.age):q.mode==='lower'?ease(.978,1.614,q.age):0
    const visitor=q.mode==='lift'?q.source:q.mode==='lower'?q.exit:player
    const observer=relativeTo(q,visitor)
    const approach=invite*ease(2.51,.54,q.gap(visitor))
    const watch=clamp(atan2(observer.x,max(.18,observer.z)),-.814,.814)
    const angle=clamp(atan2(base+1.59-visitor.y,max(.21,q.gap(visitor))),-.439,.622)
    const fold=invite*clamp(.39+.1*beat+.38*approach)
    const lean=.061+.018*wave+.178*speed+.332*offer-.051*high+.142*approach
    const dip=(.105*offer+.008+.004*beat+.027*approach)*(1-speed)
    const nod=mix(.047*wave+.063+.053*speed+.123*offer-.13*high,angle*.653,approach)+nodToPalm
    const twist=.073*speed*sin(q.stride)+.048*beat*(1-speed)+.054*watch*approach
    const turn=-.211*q.spin+.079*wave+approach*watch*.741+s*(.491*offer+.113*held+.401*rising)-(.079*wave+.048*beat)*max(held,offer)+.476*perched-.074*wave*perched+.147*peek-s*.958*stay-.109*s*brush+.034*s*reply
    const roll=.037*speed*sin(q.stride)+.077*q.spin+.047*offer*s
    const active=act?.a||0
    move(q,mix(dip,act?.braced||0,active),0)
    actor.lean(mix(lean,act?.lean||0,active),mix(twist,act?.twist||0,active),mix(roll,act?.sway||0,active),mix(nod,act?.nod||0,active),mix(turn,act?.turn||0,active),-.64*roll+.031*beat-.122*perched+.094*peek-s*(.103*stay-.04*reply))
    const eyes=!invite?{x:.132*s*p.reach+.109*q.spin+.37*perched,
       y:-.061-.228*offer-.221*perched+.271*high-.124*active,focus:.063+.031*offer}:null
    const reaction=passenger(q,s)
    const {held:smile=0,air=0,catchIt=0,brace=0,relief=0}=reaction
    const work=q.inControl?(.411+.189*speed)*(1-peek):0
    const fade=c?.workWeight||0
    const lining=inLining(q,fade)
    const signals={...reaction,inside:lining,hat:p.cap*(1-p.open),lift:p.open*257,step:speed*sin(2*q.stride),turn:q.spin,
       lean:q.spin*1.74+.326*wave,surprise:clamp(.076+.313*offer+.319*high+.341*perched+.41*approach+
          .573*catchIt+.327*air-.29*brace+.173*relief),
       talk:.032+.206*p.reach+.172*smile+.047*(1+wave)+.112*peek,
       joy:clamp(.117*perched+.491*peek+.521*smile+.235*relief),...eyes,
       work:invite?.698*invite-.396*approach:max(active,work),ingredient:act?.point?.clone().add(V(0,base,0))}
    if(act?.thanks){
       const watch=act.thanks*active,success=act.delight*watch
       signals.work*=1-.941*watch
       signals.joy+=.197*watch+.57*success
       signals.talk+=.161*success
       signals.surprise+=.19*watch-.078*success
    }
    if(act?.tasting)tastingEyes(act,signals)
    greeting(q,signals,t)
    actor.play(t,null,signals)
    if(act?.tasting)followLip(act,face)
    if(visit){
       placement.copy(palmCentre(visit,t,s))
       if(brush){
          // A point and outward normal on the round part of the nose.
          // The same moving target drives the palm lift and the last
          // few millimetres of neck extension after the paws are planted.
          greetingPoint.copy(head(-s*6,81.72,144.7))
          towardsPalm.set(-s*.436,-.097,.895).transformDirection(face.root.matrixWorld)
          greetingPoint.addScaledVector(towardsPalm,.00921)
          root.worldToLocal(greetingPoint)
          towardsPalm.y=0;towardsPalm.normalize()
          const hold=greetingPoint.clone().addScaledVector(towardsPalm,.0825).add(V(.009*s,-.1403,-.0071))
          placement.lerp(hold,brush)
       }
    }
    for(const side of [-1,1]){
       const pose=idle(side,speed,t,q,fold)
       pose.relax=p.full?0:1-ease(0,.736,max(active,p.reach,p.touch))
       const guide=side>0?act?.left:act?.right
       if(guide&&(q.inControl||p.full)){
          const amount=side>0&&act.bowl&&!c.cutting?1:active
          for(const field of ['hand','along','normal','elbow'])pose[field].lerp(guide[field],amount)
          if(amount>.416)pose.shape=guide.shape
       }
       handle(side,q,t,p,pose)
    }
    root.position.set(q.x,0,q.z)
    root.rotation.y=q.a
    root.updateWorldMatrix(false,true)
    if(invite)actor.play(t,visitor,signals)
    palm.sub(V(0,base,0));root.localToWorld(palm)
    if(brush)root.localToWorld(greetingPoint)
    // With both a ticket and a rat to mind, keep the left palm level
    // and use the shoulder seam as the intermediate landing instead.
    actor.joints.LeftArm.getWorldPosition(shoulder)
    shoulder.add(V(.010,.063,.0055).applyAxisAngle(Y,q.a))
    here.pad=null
    if(p.full&&q.mode==='lift'){
       sleeves??=landingPad(root.getObjectByName('Linguini · veste'))
       here.pad=sleeves(shoulder)
    }else if(q.mode==='lift'&&q.age>.21&&q.age<1.62){
       const hand=(s>0?actor.left:actor.right).aligned.getObjectByName('plateau')
       if(!palms.has(hand))palms.set(hand,landingPad(hand,true))
       here.pad=palms.get(hand)(palm)
    }
    face.root.getWorldQuaternion(here.crown)
    face.hat.root.getWorldQuaternion(here.hat)
    curls.copy(head(2,244,1))
    brow.copy(head(0,201,107))
    ear.copy(head(s*108,143,42))
    bonnet.copy(head(0,343+signals.lift,0))
    pupils.copy(head(0,134,103))
    return here
 }
 return {animate,here}
}
