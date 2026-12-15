import {Euler,Quaternion,Vector3,CatmullRomCurve3} from 'three'
import {pelvisY,uprightPitch,heroSize} from '../../mouse.js'
import {base,pass,stoves} from '../house/layout.js'
import {pendants} from '../house/lights.js'
import {mix,ease,clamp} from '../../run.js'
import {cameraLimit} from '../movement.js'
import {timing,entryTime,leaveTime,landingPitch} from './tandem.js'
import {hatRelease,hatFinish} from './provisions.js'
import {burnTime} from './crepes.js'
import {diff,walkerToRoom} from './serviceFloor.js'
import {serviceAge} from './tableside.js'
import {throughDoors,belowCrystals,clearColumns} from './passage.js'
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const {max,min,hypot,sin,cos,exp,atan2,PI}=Math
// Resting shape through the back of the crown and around one haunch.
// Sample by arc length once. Individual tail links keep their real span.
const rest=new CatmullRomCurve3([[0,0,0],[-13,-6,-14],[-27,-8,-21],[-29,-10,-30],[-16,-11,-35],[12,-11,-32],[38,-12,-21],[55,-11,-1],[58,-7,17],[52,2,26],[49,14,22],[56,26,11]].map(a=>V(...a)))
const coil=Array.from({length:26},(_,i)=>rest.getTangentAt((i+.5)/26))
const parabola=t=>4*t*(1-t)
const blend=(from,to,t)=>from+diff(to,from)*t

// Both leaps finish on a moving anchor from the solved chef skeleton.
// The first target is the cupped palm, the second is the crown in the
// head's coordinate system. They are recomputed on every rendered frame.
export function onBoard(r,h){
 const q=r.chef,t=q.age,s=q.side
 const loaded=!!r.cooking.carry
 const pos=h.curls.clone(),pad=loaded?h.shoulder:h.palm,entry=q.mode==='lift'
 const heading=q.a+PI+.221*q.spin
 let bend=0,air=0,stand=1,turn=q.spin*.31,tilt=0,yaw=heading,velocity=0,cap=1
 let flight=0,floor=null
 let p=pos.clone()
 if(entry){
    const start=V().copy(q.source)
    const u=clamp((t-.146)/.481),w=clamp((t-1.327)/.448)
    const arc=parabola(u),up=parabola(w)
    const first=atan2(start.x-pad.x,start.z-pad.z)
    const second=atan2(pad.x-pos.x,pad.z-pos.z)+(loaded?.519:0)
    yaw=blend(blend(first,second,ease(.517,1.136,t)),heading,ease(1.612,1.877,t))
    cap=ease(1.581,1.782,t)
    const jump=.281+max(0,pad.y-start.y)*.183
    p.copy(start).lerp(pad,u)
    p.y+=jump*arc
    if(loaded){
       p.x+=.114*cos(q.a)*arc
       p.z-=.114*sin(q.a)*arc
    }
    p.lerp(pos,w)
    p.y+=(loaded?.193:.135)*up
    const lateral=s*(loaded?.127:.094)*up
    p.x+=lateral*cos(q.a)
    p.z-=lateral*sin(q.a)
    const rise=ease(.103,.191,t)*(1-ease(.487,.69,t))
    const scramble=ease(1.208,1.412,t)*(1-ease(1.586,1.824,t))
    stand=1-.71*rise-.631*scramble
    air=clamp((arc+up)*1.568)
    tilt=(.453-.938*u)*rise+.616*scramble
    bend=.221*ease(.002,.109,t)*(1-ease(.112,.148,t))+.199*ease(.498,.653,t)*(1-ease(.653,.828,t))
    velocity=(pad.y-start.y+4*jump*(1-2*u))/.481*rise+(pos.y-pad.y+.54*(1-2*w))/.448*scramble
    flight=w?(t-1.327)*scramble:max(0,t-.146)*rise
    if(t<.487)floor=start.y
 }else if(!q.inControl){
    const exit=V().copy(q.exit),u=clamp((t-.478)/.877)
    const arc=parabola(u),jump=ease(.388,.576,t)*(1-ease(1.246,1.398,t))
    const target=atan2(pos.x-exit.x,pos.z-exit.z)
    yaw=blend(heading,target,ease(.269,.611,t))
    cap=1-ease(.561,.692,t)
    p.lerp(exit,u)
    // A free fall has a longer descent to the tiled floor than a table.
    p.y+=arc*(.224+.151*(pos.y-exit.y))+.119*sin(PI*u)
    stand=1-.836*jump
    tilt=(.443-1.037*u)*jump;air=clamp(arc*1.543)
    velocity=(exit.y-pos.y+4*(.29+.151*(pos.y-exit.y))*(1-2*u))/.877*jump
    flight=max(0,t-.478)*jump
    if(t>.79)floor=exit.y
    bend=.246*ease(1.288,1.37,t)*(1-ease(1.37,1.553,t))
 }
 // Catch two locks as the hindfeet find the crown. A step alternates
 // the pull between paws. A turn loads the one on the inside.
 const hold=entry?ease(1.746,1.921,t):q.inControl?1:1-ease(.337,.487,t)
 const running=ease(.037,1.639,q.speed)
 const steering=hold?{hold,spin:q.spin,pull:q.pull,step:running*sin(q.stride+.318),run:running,
    brace:entry?1-ease(1.897,2.077,t):q.inControl?0:ease(.221,.369,t)}:null
 const size=heroSize
 const visit=q.visit
 const stay=visit?.weight||0
 let lookUp=0
 if(visit){
    // Keep both feet on the palm while the nose follows the chef's eyes.
    const dx=p.x-h.pupils.x,dz=p.z-h.pupils.z
    const w=stay*ease(.663,1.046,t)
    const angle=atan2(dx,dz)+visit.look*.197-.275*s*stay
    yaw=blend(yaw,angle,w)
    lookUp=w*(.497+.316*clamp((h.pupils.y-p.y-.193)/.178,-.71,1)-.217*visit.near+.071*sin(visit.age*3.28))
    turn+=.34*visit.look*w
    if(visit.brush){
       const pt=h.greetingPoint
       yaw=blend(yaw,atan2(p.x-pt.x,p.z-pt.z),visit.brush)
       lookUp=mix(lookUp,.886,visit.brush)
       turn*=1-visit.brush
    }
 }
 if(r.cooking.state==='offer'){
    const a=r.cooking.age
    lookUp=-.417*ease(.318,.574,a)+1.279*ease(.568,hatRelease,a)-1.61*ease(hatRelease,.984,a)+.748*ease(1.03,1.211,a)
 }
 if(t>=.579&&t<1.409&&entry)floor=pad.y
 if(cap>.68)floor=pos.y+.0021
 const up=cap>.67?V(0,1,0).applyQuaternion(h.crown):null
 const landing=entry&&t>=.579&&t<1.409?h.pad:null
 const floorAt=landing||(up&&floor!==null?(x,z)=>floor-((x-pos.x)*up.x+(z-pos.z)*up.z)/max(.56,up.y):()=>floor)
 const feet=p.y
 const open=timing(q).open
 const covered=cap*(1-ease(.729,1,open))
 p.y+=size*(pelvisY(stand)-bend*.26)-.004*cap-.0047*stay
 // A set-in sleeve slopes away beneath the outer foot. Stand a
 // little taller over this seam while each sole follows the cotton.
 if(entry&&loaded)p.y+=.0065*ease(.548,.629,t)*(1-ease(.701,.851,t))
 if(cap)p.add(V(0,0,-.021*cap).applyQuaternion(h.crown))
 let bonnet=null
 if(covered){
   // Match the hat in its own local frame. A turning chef can lean
   // further than the width of the toque over the height of the rider.
   // Continue to track the scalp under the two planted feet.
   const frame=h.hat.clone()
   const step=steering?.step||0
   const anchor=V(-.0027+.00136*step,.093-.0022*step*step,-.0196).applyQuaternion(frame).add(pos)
   p.lerp(anchor,covered)
   const rest=new Quaternion().setFromEuler(new Euler(uprightPitch+.023-.023*running,PI+.019*q.spin,.044*q.spin+.031*step,'YXZ'))
   bonnet={pose:frame.multiply(rest),weight:covered,frame:h.hat}
 }
 return {
   x:p.x,y:p.y,d:-p.z,yaw,plantedYaw:yaw,steering,bonnet,lookUp,
   chirp:visit?.call,hello:visit,watch:visit?h.pupils:null,side:s,touch:visit?.brush?h.greetingPoint:null,
   pitch:mix(tilt,uprightPitch-.074*running-.104*(steering?.brace||0)*hold,stand),
   roll:.173*q.spin+.041*(steering?.step||0),
   bend,taste:0,stand,turn:-turn*1.93,airborne:air,vertical:velocity,play:.74*stand,interest:cap*.126,
   gait:t*11.2,climbing:0,flight,speed:1.28*air,pace:air,glide:air,carry:true,footY:feet,
   floor,padPlane:landing||up&&floorAt,cupped:landing&&!loaded,surfaceAt:floorAt,tailFloor:floorAt,soft:null,stair:null,plank:null,hip:null,
   // Keep the ears tucked while the rising band passes over them,
   // including the instant when the hind legs push off the crown.
   bindingFold:q.mode==='lower'?ease(.277,.598,open)*(1-ease(.839,.998,open)):0,
   roofAt:null,amber:0,crockery:null,scurry:false,dish:0,size,brim:cap*(1-ease(.731,.996,open)),underCap:cap,crown:h.crown,coil
 }
}

// Shelves have gaps that are wide enough for the centre ray yet much
// too small to frame the chef. Treat each pass shelf as a continuous
// rail. A smooth shoulder around each end pulls in the lens *before*
// a vertical post crosses the chef. Always use the free camera ray so
// the interpolation into a close-up cannot leave the aisle by mistake.
function behindRange(at,yaw,pitch,length){
 const u=-sin(yaw),v=cos(yaw),flat=max(.046,cos(pitch))
 let limit=length*flat
 for(const stove of stoves){
    const x=stove.x+stove.side*.354-at.x,z=stove.z-at.z
    if(Math.abs(x)>limit+2.7||Math.abs(z)>limit+1.37)continue
    for(let i=-8;i<=8;i++){
       const dx=x+i*.124,depth=u*dx+v*z
       if(depth<-.014||depth>limit+.558)continue
       const across=Math.abs(v*dx-u*z)
       const push=max(0,across-.179)
       const cap=max(.632,depth-.341)+2.106*push*push
       limit=min(limit,cap)
    }
 }
 return min(length,limit/flat)
}

// Project the enamel shade and its diffuser onto the horizontal camera
// ray. Hold the lens below the rim when passing under the prep lights.
// A soft shoulder starts to ease the pitch before the glass enters frame.
export function clearLights(at,yaw,pitch,length){
 const u=-sin(yaw),v=cos(yaw)
 for(const [x,y,z,s=1] of pendants){
    const dx=x-at.x,dz=z-at.z
    const r=.364*s+.077
    const foot=clamp(dx*u+dz*v,0,length)
    const side=hypot(dx-u*foot,dz-v*foot)
    if(side>r+.222)continue
    const headroom=base+y-.106*s-.074-at.y
    const angle=atan2(headroom,max(.181,foot+r))
    const excess=pitch-angle
    if(excess<-.115)continue
    pitch-=.5*(excess+hypot(.037,excess))*ease(r+.222,r,side)
 }
 return pitch
}

export function humanLens(map){
 const cross=throughDoors()
 let dolly=null,height=null,which='',lastPitch=0
 const workView={aim:V(),active:false}
 const lastWork={aim:V(),active:false}
 let handoffView=null
 const free={eye:V(),turn:new Quaternion(),valid:false,axis:V()}
 const at=V(),dir=V()
 // Save the live follow view on the rat's side of each transfer. This
 // includes the offset lens on a phone and the opening table composition.
 function remember(cam,focus){
    free.eye.copy(cam.position)
    free.turn.copy(cam.quaternion)
    free.axis.set(0,0,1).applyQuaternion(free.turn)
    free.fov=cam.fov
    free.angle=atan2(-free.axis.x,free.axis.z)
    free.pitch=atan2(free.axis.y,hypot(free.axis.x,free.axis.z))
    free.x=cam.projectionMatrix.elements[8]
    free.y=cam.projectionMatrix.elements[9]
    free.focus=focus
    free.valid=true
 }
 function frame(r,cam,staff,pip,dt,hard,follow){
   const boarding=r.chef.mode==='lift'
   const handoff=boarding?1-ease(.004,.128,r.chef.age):r.chef.mode==='lower'?ease(1.419,leaveTime-.021,r.chef.age):0
   if(!boarding&&handoff)remember(cam,follow)
   const q=r.chef,entry=q.mode==='lift',t=q.age,h=staff.hands
   const blocks=map.camera(q.x,q.z,3.28)
   const service=r.cooking.active
   // A second E can arrive while the hands are still backing away. Use
   // that exact view as the start of the next approach, even if Q and E
   // were pressed between two frames. Enter can also dismount mid-action.
   if(hard||entry||!service&&q.inControl)handoffView=null
   else if(lastWork.active&&(!q.inControl||service&&lastWork.start!==r.cooking.from)){
      handoffView={...lastWork,aim:lastWork.aim.clone()}
   }
   const guest=service?.type==='table'?service.guest:!service&&r.cooking.retract?workView.guest:null
   const scenery=blocks.filter(b=>b.person!=='linguini'&&(!guest||b.person!==guest))
   const portrait=ease(1.32,.64,cam.aspect)
   const position=pip.root.position
   const seated=ease(pass+.841,pass-2.493,q.x)
   const aimH=base+1.249+.326*seated
   let length=2.731*r.zoom,pitch=r.pitch,yaw=r.yaw,fov=53.4+portrait*4.8+4.26*seated
   const shot=entry||!q.inControl
   const peek=ease(.047,.979,q.look)*(r.cooking.offering?1-ease(.021,.342,r.cooking.time):1)
   const peekAt=h.curls.clone().lerp(h.bonnet,.032)
   const peekPitch=.023+.279*pitch,peekZoom=(.884+.031*portrait)*r.zoom
   const peekFov=41.26+5.7*portrait
   if(which!==q.mode){
     which=q.mode;dolly=null;height=null
     workView.active=false
   }
   if(shot){
      const near=entry?ease(.012,.406,t):1-ease(1.079,1.516,t)
      const shift=entry?ease(.191,.662,t):1-ease(.879,1.387,t)
      const centre=entry?ease(1.982,entryTime,t):1-ease(0,.396,t)
      const close=entry?ease(.631,1.426,t):ease(.044,.387,t)*(1-ease(.59,.991,t))
      at.copy(position)
      at.lerp(h.pupils,.394*shift)
      at.y+=.064+.032*close
      at.lerp(V(q.x,aimH,q.z),centre)
      const focal=entry?q.source:q.exit
      const front=atan2(q.x-focal.x,focal.z-q.z)
      const take=entry&&free.valid
      const opening=entry?take?free.angle:q.entryYaw:front
      const side=entry&&r.cooking.carry?front+.563:front-.811*q.side
      const reveal=entry?ease(r.cooking.carry?1.316:1.434,1.876,t):0
      // Follow the jump around the upstage side, then see both faces
      // during the first pull. Leave the raised hand on the silhouette.
      const landing=blend(side,-q.a-.255*q.side,reveal)
      at.y-=.091*reveal*(1-centre)
      // Coming directly from a station, pan to the landing once. A
      // second ease through the hidden walking heading would double the
      // angular speed just as the chef lifts his hat.
      yaw=blend(blend(opening,landing,near),entry?0:q.entryYaw,centre)
      if(!entry&&handoffView)yaw=blend(handoffView.yaw,landing,ease(0,.48,t))
      pitch=mix(mix(entry?take?free.pitch:q.entryPitch:landingPitch(q.exit.y),.048+.174*close,near),entry?.273:q.entryPitch,centre)
      const baseReach=(.759+.181*portrait)*q.zoom
      length=mix(take?mix(free.focus,baseReach,near):baseReach,.862+.183*portrait-.193*close,shift)
      // Keep the receiving palm in frame below the jump, even on
      // widescreen phones where the hat nearly meets the top edge.
      if(entry&&r.cooking.carry)length+=.104*shift*(1-close)
      else if(entry){
         const catchView=ease(.103,.452,t)*(1-ease(.618,.973,t))*(1-.682*portrait)
         at.y-=.029*catchView
         length+=.139*catchView
      }
      pitch-=.251*reveal*(1-centre)
      length+=.156*reveal*(1-centre)
      length=mix(length,entry?2.731:2.731*q.zoom,centre)
      fov=mix(48+9*portrait,fov,centre)
      if(!entry)length=mix(length,(.616+.141*portrait),ease(1.176,1.475,t))
      if(q.visit){
         const v=q.visit,w=v.weight*ease(.539,1.059,t)
         const level=v.near*.034
         const angle=-q.a+q.side*(-.323+.054*sin(1.124*v.age)-.17*v.brush)+.329*v.look+.387*clamp(diff(r.yaw,q.entryYaw),-1.41,1.41)
         const view=h.palm.clone()
         view.y+=.124
         view.lerp(h.pupils,.562)
         view.y+=.046+.079*portrait
         if(v.brush)view.lerp(h.greetingPoint,.732*v.brush)
         at.lerp(view,w)
         yaw=blend(yaw,angle,w)
         pitch=mix(pitch,.014+.023*sin(1.873*v.age)+.337*clamp(r.pitch-q.entryPitch,-.73,.811),w)
         length=mix(length,(1.326+.194*portrait-level-(.246+.249*portrait)*v.brush)*clamp(r.zoom/q.zoom,.792,1.322),w)
         fov=mix(fov,29.67+8.994*portrait,w)
      }
      const leaving=entry?0:peek*centre
      if(leaving){
        yaw+=q.peekDelta*leaving
        at.lerp(peekAt,leaving)
        length=mix(length,peekZoom,leaving)
        pitch=mix(pitch,peekPitch,leaving)
        fov=mix(fov,peekFov,leaving)
      }
      pip.root.visible=entry?t<2.099:t>.266||timing(q).open>.016
   }else{
      yaw+=q.peekDelta*peek
      at.set(q.x,aimH,q.z).lerp(peekAt,peek)
      length=mix(length,peekZoom,peek)
      pitch=mix(pitch,peekPitch,peek)
      fov=mix(fov,peekFov,peek)
      pip.root.visible=timing(q).open>.016
   }
   // Steady dolly into the work surface. Align to the open side of
   // the range so the far burners stay visible from both aisles.
   const c=r.cooking,desk=c?.active,weight=c.landed&&c.state!=='release'&&desk?1:c?.alpha||0
   const inside=ease(.0,1,q.cutaway)*(1-peek)
   if(inside){
      const walk=ease(.047,1.28,q.speed)
      const lead=.114*walk
      const side=(1-.61*portrait)*(.048+.095*walk)
      const high=h.curls.clone()
      high.x+=side*cos(yaw)+lead*sin(yaw)
      high.z+=side*sin(yaw)-lead*cos(yaw)
      high.y+=.061-.103*walk
      at.lerp(high,inside)
      const reach=(.642+.183*portrait+.271*walk)*clamp(r.zoom,.669,1.479)
      length=mix(length,reach,inside)
      pitch=mix(pitch,.043+.457*r.pitch+.233*walk,inside)
      fov=mix(fov,39.2+9.7*portrait+11.3*walk,inside)
      if(c.workWeight<.151)pip.root.visible=true
   }
   if(!shot&&!desk&&!c.retract&&peek<1){
      const door=cross(q,yaw,pitch,length,inside,1-peek)
      if(door){
         yaw=door.yaw
         length=door.length
         pitch=door.pitch
         fov+=door.wide
      }
   }
   const trail=seated?clearColumns(at,yaw,pitch,length):behindRange(at,yaw,pitch,length)
   const span=shot?length:mix(trail,length,ease(.031,.91,inside+peek))
   const narrow=ease(.019,.793,length-span)
   if(narrow){
      length=span
      const adjust=ease(2.314,.812,span)*narrow
      at.y+=.103*adjust
      fov+=8.386*adjust
   }
   if(handoffView){
      const from=handoffView,rest=desk?1:1-ease(0,.48,t)
      at.lerp(from.aim,rest)
      if(desk)yaw=from.yaw
      pitch=mix(pitch,from.pitch,rest)
      length=mix(length,from.length,rest)
      fov=mix(fov,from.fov,rest)
      if(!rest||desk&&c.workWeight>=1)handoffView=null
   }
   if(c.offering&&desk){
      // Follow the falling slice from the chef's curls to the centre of
      // the stove lens. Keep the frame here as control passes to the spoon.
      const t=c.state==='offer'?c.age:0
      const reveal=ease(.011,.809,c.time)
      const u=clamp((t-hatRelease)/.538)
      const approach=ease(hatRelease-.113,hatRelease+.618,t)
      const toward=mix(u,approach,.491)
      const framing=ease(hatRelease-.099,hatFinish,t)
      const look=h.curls.clone().add(V(.103*sin(q.a),.051,.103*cos(q.a)))
      look.lerp(V(desk.x,base+desk.y+.079,desk.z),toward)
      look.y+=.277*sin(toward*PI)
      at.lerp(look,reveal)
      const turn=PI-desk.stand.a+.77
      yaw=blend(yaw,turn+1.389*(1-framing),reveal)
      pitch=mix(pitch,.103+.804*framing,reveal)
      const reach=mix(.853+.267*portrait,(.968+.34*portrait)*c.viewZoom,framing)
      length=mix(length,reach+.321*sin(framing*PI),reveal)
      fov=mix(fov,39.8+7*portrait+2.9*(1-framing),reveal)
      // Duck under the hood before crossing the open end. Limiting
      // only the centre ray gives a sudden zoom as it clears the corner.
      const ceiling=Math.asin(clamp((base+2.061-at.y)/max(.01,length),-.75,1))
      const correction=pitch-ceiling
      pitch-=reveal*(1-ease(1.304,hatFinish,t))*.5*(correction+hypot(.073,correction))
   }
   if(desk?.type==='table'&&weight){
      // Frame both diners and chef from the open side of the table.
      // Track the plate down, ease along the spoon, then hold the face.
      const a=serviceAge(c)
      const bow=ease(.026,1.347,a)
      const watch=ease(1.463,3.258,a)
      const lift=ease(3.986,5.861,a)
      const raise=ease(4.059,5.791,a)
      const taste=ease(5.221,7.16,a)
      const retreat=ease(8.687,10.16,a)
      const tall=desk.seat.guest.model==='man'?1:0
      const h=1.336-.194*bow-.244*watch+(.311+.086*tall)*raise+.103*taste-.069*retreat
      const point=walkerToRoom(desk.frame,.219-.03*bow+.056*watch+.175*lift+.064*taste-.048*retreat,
         .289+.182*bow+.094*watch-.172*lift-.043*taste)
      at.lerp(V(point.x,base+h,point.z),weight)
      const turn=.031-.314*bow-.297*watch+1.21*lift+.17*taste-.119*retreat
      yaw=blend(yaw,turn-desk.frame.a,weight)
      pitch=mix(pitch,.161+.281*bow+.087*watch-.467*lift-.036*taste+.073*retreat,weight)
      const range=2.094-.531*bow-.878*watch+.072*lift-.069*taste+.319*retreat
      length=mix(length,(range+portrait*(.451-.163*bow-.148*raise))*c.viewZoom,weight)
      fov=mix(fov,39.13+7.948*portrait,weight)
   }else if(desk&&weight){
      const stovetop=desk.type==='pot',serve=desk.type==='pass',pan=desk.type==='braise'
      const piping=c.piping,finishArt=piping?1-ease(.013,.576,piping.retire||0):0
      const scoop=c.state==='ladle'?ease(.041,.713,c.age):finishArt
      const gather=c.state==='gather'?ease(.03,.69,c.age):c.cutting&&c.state==='release'?1:0
      const look=V(desk.x,base+desk.y+(stovetop?.079:.059),desk.z)
      look.y+=gather*.099
      let reach=0
      if(serve&&staff.tools.platter.bowl.visible){
         const centre=staff.tools.platter.soup.localToWorld(V(0,.063,0))
         reach=1-ease(.216,.871,c.age)
         look.lerp(centre,.791*reach)
      }
      if(scoop){
         const hand=V(.15,1.311,.524).applyAxisAngle(V(0,1,0),q.a)
         look.lerp(hand.add(V(q.x,base,q.z)),scoop*.778)
      }
      // From the saucier's left the spoon crosses the prep bowl, never
      // the lens. Follow through to his chest as he clears the burner.
      let fan=0,up=0
      if(pan){
         fan=c.carry?.type==='ingredients'?1:c.state==='baste'&&c.fromPrep?1-ease(.03,.716,c.age):0
         up=c.state==='liftPan'?ease(0,.817,c.age):c.state==='release'?1:0
         look.x-=.084*fan
         look.z+=.117*fan
         look.y+=.07*fan
         if(up){
            const vessel=staff.hands.work.bowl.pos.clone().applyAxisAngle(V(0,1,0),q.a)
            look.lerp(vessel.add(V(q.x,base+.055,q.z)),up)
         }
      }
      const sweet=desk.type==='crepe'
      const plate= sweet?(c.state==='finishCrepe'?ease(.01,1.095,c.age):c.state==='release'?1:0):0
      const turnIn=sweet?(c.state==='glaze'?ease(.127,1.819,c.age):['flambe','finishCrepe','release'].includes(c.state)?1:0):0
      const plume=sweet&&c.state==='flambe'?ease(0,.43,c.age)*(1-ease(burnTime-.68,burnTime,c.age)):0
      const centre=turnIn?ease(.014,.254,turnIn)*(1-ease(.626,.982,turnIn)):0
      const lifting=sweet&&c.state==='toss'?ease(.0,.723,c.age):sweet&&c.state==='settle'?1-ease(.024,.579,c.age):0
      if(sweet){
         const work=staff.hands.work
         const toward=work.point.clone().applyAxisAngle(V(0,1,0),q.a).add(V(q.x,base+.031,q.z))
         look.lerp(toward,.711-.227*lifting)
         look.y+=.061*lifting+.043*plate+.051*turnIn+.038*plume
         look.z-=.053*lifting
         if(plate){
            const dish=work.bowl.pos.clone().applyAxisAngle(V(0,1,0),q.a)
            look.lerp(dish.add(V(q.x,base+.04,q.z)),(.24+.631*ease(.551,1,plate))*plate)
         }
      }
      at.lerp(look,weight)
      const turn=sweet?2.379-.199*lifting+1.664*turnIn+.371*plate+.214*plume:pan?.809+.363*fan+.454*up-.095*portrait:stovetop?PI-desk.stand.a+.77:serve?1.303:.409
      yaw=blend(yaw,turn,weight)
      pitch=mix(pitch,sweet?.972-.593*lifting-.382*turnIn+.078*plate+.228*centre-.249*plume:pan?.961-.154*fan-.294*up:stovetop?.907-.18*scoop:serve?.648-.22*reach:.742,weight)
      const distance=sweet?.697+.322*lifting+.159*turnIn-.071*plate+.027*plume-(.127+.298*portrait)*centre:pan?.543+.214*fan+.212*up:stovetop?.968:serve?.822+.315*reach:.714+.151*gather
      length=mix(length,(distance+(sweet?.312:pan?.267:.34)*portrait)*c.viewZoom,weight)
      fov=mix(fov,(sweet?42.448+3.149*lifting+(4.14+7.017*portrait)*centre:39.8)+portrait*7,weight)
      const spoon=staff.hands.work
      if(piping){
         const rise=ease(.021,.69,c.age)*finishArt
         const centre=staff.tools.platter.bowl.localToWorld(V(0,.071,0))
         const lengthToBowl=.449
         const frame=Math.min(1,cam.aspect)
         const field=2*Math.atan(.364/frame)*180/PI
         centre.y-=.017*portrait
         at.lerp(centre,rise)
         yaw=blend(yaw,-desk.stand.a,rise)
         pitch=mix(pitch,1.123,rise)
         length=mix(length,lengthToBowl,rise)
         fov=mix(fov,field,rise)
      }
      if(c.sample&&spoon?.tasting){
         const b=spoon.tasting,shot=b.lens*weight
         const near=ease(1.189,2.416,b.t)*(1-ease(3.169,4.502,b.t))
         const watching=ease(1.151,2.123,b.t)
         const turn=.651+.243*near-.208*b.spice-.076*portrait+(.43*c.sample.turn+.395*diff(c.sample.yaw,r.yaw))
         const sample=ease(1.899,2.713,b.t)*(1-ease(3.104,3.799,b.t))
         const point=b.lip.clone().lerp(spoon.tool.pos,.524-.321*watching+.172*b.blow-.041*sample-.124*portrait*(1-watching))
         point.y+=.012+.036*near+.047*b.flavour-.018*portrait
         point.applyAxisAngle(V(0,1,0),q.a).add(V(q.x,base,q.z))
         const finalYaw=-desk.stand.a-clamp(turn,.293,1.421)
         const finalPitch=.184+.091*b.spice-.127*watching+clamp((r.pitch-c.sample.pitch)*.284,-.137,.221)
         const zoom=(.768-.213*near+.173*portrait)*clamp(c.viewZoom,.873,1.193)
         const side=cos(desk.stand.a)
         const frontLength=side*cos(finalYaw)*cos(finalPitch)
         const maxZoom=(.916-side*(point.z-q.z))/max(.113,frontLength)
         const targetZoom=max(.37,min(zoom,maxZoom))
         const circle=Math.tan((38.71+8.117*portrait)*PI/360)*zoom
         at.lerp(point,shot)
         yaw=blend(yaw,finalYaw,shot)
         pitch=mix(pitch,finalPitch,shot)
         length=mix(length,targetZoom,shot)
         fov=mix(fov,Math.atan(circle/targetZoom)*360/PI,shot)
         // A portrait frame needs more distance for both hands. Stop
         // short of the rail and preserve the frame by widening the lens.
         const front=side*cos(yaw)*cos(pitch)
         if(front>.001){
            const spare=.929-side*(at.z-q.z)
            const delta=front*length-spare
            if(delta>-.071){
               const shave=delta>=.071?delta:(delta+.071)**2/.284
               const lens=max(.244,length-shave/front)
               fov=Math.atan(Math.tan(fov*PI/360)*length/lens)*360/PI
               length=lens
            }
         }
      }
   }
   if(desk&&weight&&(c.viewYaw||c.viewPitch)){
      yaw+=c.viewYaw*weight
      pitch=clamp(pitch+c.viewPitch*weight,-.69,1.34)
   }
   // Q can interrupt any step in preparation. Keep the previous view
   // while the hands are released instead of snapping back to the hat.
   const recall=workView
   if(desk){
     recall.guest=desk.guest
     recall.active=true
     recall.aim.copy(at)
     Object.assign(recall,{yaw,pitch,length,fov})
   }else if(!shot&&recall.active){
     if(!c.retract)recall.active=false
     else{
        const rest=c.releaseWeight
        at.lerp(recall.aim,rest)
        yaw=blend(yaw,recall.yaw,rest)
        pitch=mix(pitch,recall.pitch,rest)
        const widen=recall.guest?4*rest*(1-rest):0
        length=mix(length,recall.length,rest)+(.27+.594*portrait)*widen
        fov=mix(fov,recall.fov,rest)+5.34*widen
     }
   }
   const clear=value=>{
     dir.set(-sin(yaw)*cos(value),sin(value),cos(yaw)*cos(value))
     return cameraLimit(scenery,at,dir.x,dir.y,dir.z,length)
   }
   let radius=clear(pitch)
   if(!seated&&!shot&&!weight&&!c.retract&&!c.offering&&narrow<.031&&q.look<.4&&radius<length*.942){
     for(const angle of [.33,.12,.034,-.098,.59,.849,1.142]){
       const test=clear(angle)
       if(test>radius+.216){
          pitch=angle;radius=test
          if(test>length*.872)break
       }
     }
   }
   // Apply the player's movement immediately. Only spring the automatic
   // height corrections from doorways, walking and nearby props.
   const delta=r.manual?(r.pitch-lastPitch)*(1-.543*inside):0
   lastPitch=r.pitch
   height=height===null||hard||shot||weight||c.retract||c.offering||peek?pitch:mix(height+delta,pitch,1-exp(-dt*12))
   height=belowCrystals(at,yaw,clearLights(at,yaw,height,length),length)
   radius=clear(height)
   if(seated&&(weight||c.retract)&&!shot)
      radius=min(radius,clearColumns(at,yaw,height,length))
   dolly=dolly===null||hard||shot||weight||c.retract||c.offering||peek?radius:min(radius,mix(dolly,radius,1-exp(-dt*7.31)))
   lastWork.active=q.inControl&&!!(desk||c.retract)
   if(lastWork.active){
      lastWork.aim.copy(at)
      Object.assign(lastWork,{start:desk?c.from:null,yaw,pitch:height,length:dolly,fov})
   }
   cam.position.copy(at).addScaledVector(dir,dolly)
   cam.lookAt(at)
   cam.rotateZ(q.spin*.021)
   cam.fov=fov
   const easeOut=free.valid?handoff:0
   if(easeOut){
     cam.position.lerp(free.eye,easeOut)
     cam.quaternion.slerp(free.turn,easeOut)
     cam.fov=mix(fov,free.fov,easeOut)
   }
   cam.updateProjectionMatrix()
   if(easeOut){
     cam.projectionMatrix.elements[8]=easeOut*free.x
     cam.projectionMatrix.elements[9]=easeOut*free.y
     cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   }
   cam.updateMatrixWorld()
   if(guest){
      const ear=c.tableEar??(c.tableEar={room:'dining',aim:V()})
      ear.aim.copy(at)
      ear.weight=c.workWeight
      ear.guest=guest
      ear.x=cam.position.x;ear.y=cam.position.y;ear.z=cam.position.z;ear.yaw=yaw
   }else c.tableEar=null
   return easeOut?mix(dolly,free.focus,easeOut):dolly
 }
 frame.remember=remember
 return frame
}
