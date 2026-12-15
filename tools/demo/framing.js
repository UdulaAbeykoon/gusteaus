// Apply a lead-in and a small focal-length change directly to the game's
// perspective camera. Keep the original poses, player movement and timing.
import * as T from 'three'
import {base} from '../../src/paris/house/layout.js'
const clamp=t=>Math.min(1,Math.max(t,0))
const lerp=(a,b,x)=>a+(b-a)*x
const ease=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const gate=(v,a,b,c,d)=>ease(a,b,v)*(1-ease(c,d,v))
const a=new T.Vector3(),b=new T.Vector3()
// Shoot the ladle from just above the stove instead of jumping to a
// second, nearly identical over-the-shoulder angle. Follow the real
// trajectory of the spoon as it crosses from the pot to the dish.
const Y=new T.Vector3(0,1,0)
function ladle(cam,r,staff,k,tall){
  const q=r.chef,{tool,bowl}=staff.hands.work
  if(!tool?.pos||!bowl?.pos)return 0
  const cross=ease(1273,1314,k),pan=ease(1249,1343,k)
  const at=tool.pos.clone().lerp(bowl.pos,.102+.417*cross)
  at.y+=.019+.001*cross
  const side=.335-.037*pan,high=.149+.024*pan,front=.222-.038*pan
  const eye=at.clone().add(new T.Vector3(side,high,front).multiplyScalar(tall?1.024:1))
  const space=v=>v.applyAxisAngle(Y,q.a).add(a.set(q.x,base,q.z))
  space(eye);space(at)
  cam.position.copy(eye);cam.lookAt(at)
  cam.fov=tall?78.8:49.8
  cam.updateProjectionMatrix()
  return cam.position.distanceTo(at)
}
// Keep a point on the soup steady while trucking around the pot.
// The very last move settles almost directly above the finished design.
function arc(cam,distance,yaw,lift){
   const at=cam.getWorldDirection(a).multiplyScalar(distance).add(cam.position)
   const delta=b.subVectors(cam.position,at).applyAxisAngle(Y,yaw)
   const pitch=Math.asin(delta.y/distance)+lift
   delta.y=0;delta.setLength(distance*Math.cos(pitch))
   delta.y=distance*Math.sin(pitch)
   cam.position.copy(at).add(delta)
   cam.lookAt(at)
}
export function shot(cam,r,pip,staff){
  const shot=window.filmAt||{},k=shot.k||0,name=shot.take
  const tall=cam.aspect<1
  let relative=1,x=0,y=0,u=.5,v=.5
  const roof=name==='bridge'||name==='run'||name==='tilt'
  const crown=name==='bridge'?k-696:name==='chef'?k-14:name==='cook'?k-63:0
  const kitchen=roof?ease(507,533,k):1
  const jump=name==='eat'||name==='jump'
  const kitchenLens=name==='cook'&&k>548
  let size=.006+.003*kitchen,eyes=0,detail=0
  if(jump){
    const landing=ease(22,74,k),look=ease(89,168,k)
    relative=1+.063*landing+.083*look
    x=landing*.013
    y=tall?(.039*ease(2,27,k)-.079*landing+.037*look):-.014
    eyes=landing
    size=.0051+.0029*landing+.0028*look
  }
  if(roof){
    const fly=gate(k,317,354,402,433),cable=gate(k,361,398,441,466)
    const ride=gate(k,166,232,290,321),dive=gate(k,431,478,507,525)
    const near=gate(k,560,624,669,723)
    const rush=gate(k,24,78,113,182)
    // Gain sky on the ridge. Hold the vanishing point in the upper half
    // of the shot and widen out as the avenue comes into view.
    relative+=.065*rush-.056*fly-.026*ride+.104*dive+(tall?.123:.139)*near
    y+=.035*gate(k,6,39,158,208)+.015*fly-.072*dive+.039*near
    size=.00312+.0022*rush+.0019*fly+.001*ride+.0026*dive+.0073*near+.0053*kitchen*(1-near)
    eyes=near
    if(!tall)y-=.009*ride
    if(cable>.001)y+=.026*cable
  }
  if(crown>0&&!kitchenLens){
    const contact=gate(crown,3,80,165,219)
    const toil=crown-(name==='cook'?354:305)
    const opening=gate(toil,-45,-22,2,18)
    const turn=gate(toil,46,80,99,123)
    const exit=gate(toil,95,108,122,139)
    if(toil<=142){
      relative+=contact*(tall?.018:.128)+opening*(tall?.28:.22)+.036*turn-.084*exit
      y+=contact*(tall?.012:.036)+opening*(tall?.063:.112)+.126*exit+(tall?.005:.026)*turn
      x-=contact*(tall?.006:.019)
    }
    if(!tall){
       const crownRoom=gate(toil,16,25,33,46)
       relative-=.036*crownRoom
       y+=.037*crownRoom
    }
    eyes=Math.max(eyes,contact*.77,gate(toil,9,25,93,113)*.92)
    size=.0052+contact*.008+gate(toil,10,26,92,130)*.0048
  }
  if(r.cooking.active){
     const s=r.cooking.state
     if(['select','slice','gather'].includes(s)||s==='approach'&&name==='bridge'){
        const beat=(name==='bridge'?k-1166:k-555)
        const close=gate(beat,-32,44,134,184)
        relative+=close*(tall?.239:.17)
        y-=close*.054
     }
     if(name==='cook'){
       if(s==='pour'||s==='stir'){
          const pan=ease(913,1098,k)
          const rise=ease(937,968,k)
          const push=ease(971,1084,k)
          const f=tall?1.308:.968
          arc(cam,f,-.117+.264*pan,-.039+.061*pan)
          y-=tall?.009:.061*(1-rise)+.016
          relative+=.048+(tall?.094:.123)*pan
          detail=f-(.055+.012*rise)*(1-ease(983,1013,k))-.019*push
       }
       if(s==='ladle'&&k>=1248&&k<1337)detail=ladle(cam,r,staff,k,tall)
       if(s==='pipe'&&k>=1377&&k<=1525){
          const up=ease(1361,1528,k)
          arc(cam,.449,.042*(1-up),up*.276)
          relative+=(tall?.05:.081)+up*(tall?.082:.106)
          y-=(tall?.009:.023)
          detail=.447
       }
     }
     if(name==='crepe'){
       const toast=gate(k,975,1045,1163,1204)
       relative+=toast*(tall?.378:.283)
       y-=toast*.139;x-=toast*(tall?.094:.041)
     }
     size=s==='ladle'?.0123:s==='pipe'?.0086:.00672
  }
  if(name==='dive'){
    size=.0042;eyes=gate(k,166,186,346,388)*.95
  }
  if(name==='glass'||name==='tilt'){
    const t=name==='tilt'?k-561:k
    relative+=.121*gate(t,75,129,173,210)
  }
  const p=cam.projectionMatrix.elements
  p[0]*=relative;p[5]*=relative
  p[8]=relative*(p[8]+2*u-1)-(2*u-1)-2*x
  p[9]=relative*(p[9]+1-2*v)-(1-2*v)+2*y
  cam.fov=Math.atan(1/p[5])*360/Math.PI
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  cam.updateMatrixWorld()
  const rays=window.rays||1
  return {rays,iris:size*(window.iris??1),eyes,kitchen,detail}
}
export function pullFocus(frame,cam,pip,focus,r){
  const {eyes}=frame
  if(frame.detail)return frame.detail
  const d=a.copy(pip.root.position).applyMatrix4(cam.matrixWorldInverse)
  if(r.chef.mode==='rat'&&!r.interaction.current&&!r.broth.dive&&d.z<-.075)focus=lerp(focus,-d.z,.74)
  if(eyes>.001){
     const l=pip.root.getObjectByName('ScleraL'),right=pip.root.getObjectByName('ScleraR')
     if(l&&right){
        const eye=-l.getWorldPosition(a).lerp(right.getWorldPosition(b),.5).applyMatrix4(cam.matrixWorldInverse).z
        if(eye>focus*.46&&eye<focus*1.57)focus=lerp(focus,eye-.004,eyes)
     }
  }
  return focus
}
export function lightSet(camera,r,sky,moon,bounce,fill,rim,q){
  const cold=1-q.kitchen
  moon.intensity*=1.093
  sky.intensity*=.91
  fill.intensity*=.86+cold*.245
  // Low, cool edge light from the winter panes. The warmer bounce is
  // motivated by the worktop, the gold lamp trims and the marquee.
  rim.intensity*=1.283+.237*cold
  bounce.intensity*=1.072+.091*cold
  if(cold>.5){
    sky.groundColor.lerp(aColor,.38)
    sky.color.lerp(moonlight,.169)
  }
}
const aColor=new T.Color(0x536b96),moonlight=new T.Color(0x8ed4ff)

