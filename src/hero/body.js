import {cordRadius,grasp} from '../paris/trapeze.js'
import * as T from 'three'
import {clamp,ease,mix} from '../run.js'
import {flexors,palmContact} from './paws.js'
import {footPhase} from './gait.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const down=V(0,-1),up=V(0,1)
// Solve in torso coordinates. The knee chooses the bend plane. Upper and lower
// meshes remain rigid except for a small length correction at full extension.
function twoBone(a,b,c,foot,pole,L,M,maxStretch=1.18,flex=0){
 const line=V().subVectors(foot,a.position)
 const reach=Math.max(.0001,line.length())
 line.multiplyScalar(1/reach)
 // A loaded arm retains a small flexion through the elbow. Both
 // segments gain the same fraction of length and the hand stays put.
 const extension=clamp(reach/((L+M)*Math.cos(.5*flex)),1,maxStretch)
 const distance=clamp(reach,Math.abs(L-M)+.003,(L+M)*extension-.0004)
 const d=(distance*distance+(L*L-M*M)*extension*extension)/(distance*2)
 const rise=Math.sqrt(Math.max(.000001,L*L*extension*extension-d*d))
 pole.addScaledVector(line,-pole.dot(line)).normalize()
 const mid=b.position.copy(a.position).addScaledVector(line,d).addScaledVector(pole,rise)
 const wrist=c.position.copy(a.position).addScaledVector(line,distance)
 orientLimb(a,b,c,L,M)
}
function orientLimb(a,b,c,L,M){
 const upper=V().subVectors(b.position,a.position),lower=V().subVectors(c.position,b.position)
 a.scale.y=upper.length()/L;b.scale.y=lower.length()/M
 a.quaternion.setFromUnitVectors(down,upper.normalize())
 b.quaternion.setFromUnitVectors(down,lower.normalize())
}
// Limit translation of the scapula to the rib cage. At full reach the arm
// straightens. Translating the root to meet a remote wrist detaches it.
export function seatShoulder(p){
 const z=clamp(p.z,-.331,-.067)
 const extent=1-.177*ease(.079,.332,-z)
 const u=p.x/.23,v=(p.y-.039)/.255
 const f=Math.min(1,extent/Math.max(.001,Math.hypot(u,v)))
 p.x=f*p.x;p.y=.039+f*(p.y-.039);p.z=z
}
export function locomotion(root,parts){
 const limbs=[]
 for(const [name,fore] of [['Front',true],['Back',false]])for(const [label,s] of [['L',-1],['R',1]]){
    const upper=parts[name+label],lower=parts[name+'Elbow'+label],hand=parts[name+'Paw'+label]
    const l=Math.abs(lower.position.y),m=Math.abs(hand.position.y)
    root.add(lower);root.add(hand)
    limbs.push({s,fore,upper,lower,hand,origin:upper.position.clone(),l,m,
      arm:parts[name+'Arm'+label],sleeve:parts[name+'Sleeve'+label],
      rotatePalm:palmContact(hand,fore),flexPaw:flexors(hand,fore),locked:false,contact:V()})
 }
 // Test the articulated pad against the pitched roof after the toes flex.
 // The wrist centre can clear the eave while a nail still crosses the slope.
 const candidates=[],outward=V(),advance=V(),centre=V()
 const clearRoof=(hand,solid)=>{
    hand.updateWorldMatrix(false,true)
    centre.setFromMatrixPosition(hand.matrixWorld)
    candidates.length=0
    for(const plane of solid.planes){
       const d=centre.dot(plane.n)-plane.level
       if(d>.047)return false
       if(d>-.047)candidates.push(plane)
    }
    if(!candidates.length)return false
    advance.set(0,0,0)
    let lo=.00012
    hand.traverse(o=>{
       if(!o.isMesh)return
       const a=o.geometry.attributes.position
       for(let i=0;i<a.count;i++){
          test.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
          let gap=-Infinity
          for(let j=0;j<candidates.length;j++){
             const plane=candidates[j],d=plane.n.dot(test)-plane.level
             if(d>gap){
                gap=d
                if(d>=lo)break
                outward.copy(plane.n)
             }
          }
          if(gap<lo){lo=gap;advance.copy(outward)}
       }
    })
    if(lo>=.00012)return false
    centre.addScaledVector(advance,Math.min(.021,.00012-lo))
    return true
 }
 const sole=new T.Quaternion(),inverse=new T.Quaternion(),q=new T.Quaternion()
 const goal=V(),stance=V(),test=V(),local=V()
 // Sample pad and nail vertices in world space. A second wrist solve
 // anchors each paw independently across a sloping edge of the dish.
 const settle=(hand,p,trough=false,rim=null)=>{
    hand.updateWorldMatrix(false,true)
    const ceiling=rim?.pad?.ceiling
    let gap=Infinity
    hand.traverse(o=>{
       if(!o.isMesh)return
       const a=o.geometry.attributes.position
       for(let i=0;i<a.count;i+=trough?(p.soft?5:17):1){
          test.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
          if(ceiling&&test.y-gap>=ceiling(test.x,test.z))continue
          const y=rim?rim.pad(test.x,test.z,test.y-gap):trough?p.surfaceAt(test.x,test.z):p.dishAt(test.x,test.z,test.y-gap)
          gap=Math.min(gap,test.y-y)
       }
    })
    return gap
 }
 // On uneven snow the intermediate joint may touch the slope before
 // the toes do. Rotate the elbow around the hip-to-paw axis. This keeps
 // both bone lengths and the planted wrist, even on a rolled shoulder.
 const line=V(),radial=V(),centreline=V(),vertical=V(),toward=V()
 const gapUnder=(o,p)=>{
    o.updateWorldMatrix(true,false)
    const a=o.geometry.attributes.position
    let gap=Infinity
    const stride=p.plank?.china?1:5
    for(let i=0;i<a.count;i+=stride){
       test.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
       const y=p.plank?.china?p.plank.pad(test.x,test.z,test.y-gap):(p.plank?.pad||p.soft||p.surfaceAt)(test.x,test.z)
       if(y!==null)gap=Math.min(gap,test.y-y)
    }
    return gap
 }
 const rollElbow=({arm,sleeve,lower,hand,upper,l,m},p)=>{
    for(let it=0;it<(p.plank?.china?7:4);it++){
       const gap=Math.min(gapUnder(arm,p),gapUnder(sleeve,p))
       if(gap>.0015)break
       line.subVectors(hand.position,upper.position).normalize()
       centreline.copy(upper.position).addScaledVector(line,radial.subVectors(lower.position,upper.position).dot(line))
       radial.subVectors(lower.position,centreline)
       vertical.copy(up).applyQuaternion(inverse)
       toward.copy(vertical).addScaledVector(line,-vertical.dot(line))
       const projected=toward.length()
       const angle=radial.angleTo(toward)
       const length=radial.length()
       if(angle<.032||projected<.006||length<.0001)break
       const q=(.00231-gap)/(length*projected*p.size)
       const newAngle=Math.acos(clamp(Math.cos(angle)+q,-1,1))
       const turn=Math.min(.583,angle-newAngle)
       toward.crossVectors(radial,toward).normalize()
       lower.position.copy(centreline).add(radial.applyAxisAngle(toward,turn))
       orientLimb(upper,lower,hand,l,m)
    }
 }
 return (p,t)=>{
    const {trot,gait,airborne:air,turn,slide,stand,grab,glide,climbing,size}=p
    root.updateMatrixWorld(true)
    p.pulling?.lift?.(parts.Head)
    const bite=p.bite
    bite?.align(parts.Head,root)
    inverse.copy(root.quaternion).invert()
    const floor=Number.isFinite(p.floor)
    // The forelegs fold on the ascent. At the apex the hocks follow,
    // then the palms reach forward as the body turns toward the landing.
    const duration=p.flight??.314,vy=p.vertical??0
    const upstroke=air*ease(-.127,4.161,vy)
    const fall=air*ease(.716,5.977,-vy)
    const brace=air*fall*(1-ease(.061,.487,p.clearance??1))
    const stretch=air*(1-ease(.051,.258,duration))
    const leap=air*ease(.001,.097,duration)
    const dive=air*Number(!!p.dive)
    const hunt=p.hunt||0
    const tuck=p.tuck||0
    const sail=(p.wind||0)*air*(1-(p.wire||0))*(1-p.climbing)
    for(const limb of limbs){
       const {s,fore,upper,lower,hand,l,m,flexPaw,origin}=limb
       const morsel=fore&&bite&&(s<0?bite.left:bite.right)
       // Bound in opposed pairs at speed. At lower speeds the feet alternate.
       const pace=p.pace??p.speed
       const {contact,reach,lift,angle:cycle,extension,running}=footPhase(pace,gait,fore,s,p.scurry)
       const taste=p.taste||0,bend=p.bend||0,wash=fore?p.wash||0:0
       // Keep the hind pads planted while the shoulders twist towards the
       // dish. The torso pitches forward, but the hocks never take a step.
       const braced=!fore&&bend>1e-5&&p.plantedYaw!=null
       const footYaw=braced||p.roller?p.plantedYaw:p.yaw
       // At the last few percent of a crouch the wrists settle flat.
       // Use one blend for palm rotation, wrist height and pad pressure.
       const relax=stand*ease(.009,.087,stand)
       const hind=braced?clamp(stand+.69*bend):stand
       const swipe=wash?.5+.5*Math.sin(p.beat.stroke+s*.272):0
       const step=ease(0,.426,pace)*(1-stand)*(1-slide)*(1-air)
       const sway=.021*turn*(fore?-1:1)
       const cable=fore&&p.wire?p.wire:0
       const steering=fore&&p.steering,catchHair=steering?.hold||0
       const pull=fore&&p.pulling,grabChive=pull?.grab||0
       const picked=pull&&pull.grips[s>0?1:0]
       const claspHair=ease(.234,.991,Math.max(catchHair,pull?.plant?0:grabChive))
       const finger=steering?Math.max(0,-s*(steering.pull||0)):0
       const tug=steering?Math.max(finger,-s*steering.spin):0
       // An opposed kick counters the roll as the toes trail the swing.
       const drive=!fore&&p.wire?ease(.348,.884,p.pitch)*(1-ease(2.042,2.577,p.pitch)):0
       const swing=drive*Math.sin(p.pitch*3.96+(s>0?1.65:-1.49))
       const reaching=cable&&p.catchGap!=null
       const d=reaching?p.catchGap:0,close=reaching?ease(.037,0,d):1
       const rollGrip=cable?grasp.angle+p.pitch-Math.PI*.5:0
       const grip=fore&&s>0&&!p.wire?grab:0
       upper.position.copy(origin)
       upper.position.x+=sway+(fore?.007:.018)*Math.sin(cycle)*step
       upper.position.z-=step*(fore?.106:.104)*reach
       upper.position.y+=.018*step*Math.sin(cycle)+.006*Math.sin(t*3.29)
       // The stance foot follows the support plane while the airborne paw
       // sweeps through the return arc. Grip and climbing rotate that plane.
       const stride=extension/size*step*(1-.163*s*turn)
       let x=(fore?.178:.241+.02*step+.014*lift)*s+sway,forward=(fore?.235:-.312)+reach*stride+.204*bend*Number(fore)
       if(!fore){
          // Clear the haunch on toe-off. The heel folds up before the
          // ankle swings back underneath the pelvis for the next landing.
          const kick=running*lift*step
          const tuckIn=(p.burst||0)*(.327+.673*kick)
          x+=s*(.062*kick-.116*tuckIn-(p.skitter||0)*(.019+.016*kick))
          // The heel recovers under the haunch after toe-off. Open the
          // knee for the passing foot, then draw it back in for support.
          const passing=ease(-.23,.512,reach)*ease(.094,.73,kick)
          const inward=(p.skitter||0)*(1-passing)*(.062+.066*ease(.044,.486,kick))
          x-=s*inward
          upper.position.x-=s*.239*inward
          // The low pile spreads around a folded hock. The feet have
          // independent transforms so the toes retain their true length.
          lower.scale.x=1+.161*(p.skitter||0)
          lower.scale.z=1+.21*(p.skitter||0)
          upper.position.z+=.069*kick
          upper.position.x+=s*(.029*kick-.069*tuckIn-.022*(p.skitter||0)*kick)
          // On the quick return the hind foot clears the broad hip before
          // sweeping forward. Stance still comes from the planted paw.
          const trailing=(p.skitter||0)*kick
          forward-=trailing*(.229+.101*s)
          upper.position.z+=.044*trailing
          forward=mix(forward-.191*kick,.069-.031*(p.dish||0),hind)
       }
       if(!fore){
          x=mix(x,.243*s,hind)
          if(p.onRim){
             x+=.022*p.onRim
             forward=mix(forward,.092,p.onRim)
          }
       }
       goal.set(x,climbing>.1?-.352+lift*.149*step:-.38+lift*.149*step,-forward)
       if(air){
          const asym=s*Math.sin(t*6.831+.38)
          if(fore){
            stance.set(s*(.232+.093*glide+.102*dive-.078*upstroke+.019*asym),
              -.279-.045*upstroke+.182*fall-.237*brace+.041*asym,
              -.447+.183*upstroke-.193*fall+.059*brace+.042*asym)
            upper.position.z-=leap*(.055+.043*fall)
            upper.position.x+=s*leap*(.013+.075*dive)
          }else{
            stance.set(s*(.228+.033*glide+.054*dive+.012*asym),
              -.29+.195*stretch+.069*fall-.143*brace+.091*asym,
              .579+.192*stretch+.107*upstroke-.273*brace+.069*asym)
            upper.position.z+=.063*leap*(.916+asym)
            upper.position.y-=.043*leap*(1-stretch)
          }
          // Draw the feet back as the head drops over a gap. Extend both
          // arms beside the ears on the approach to a high cable.
          if(fore){
             stance.lerp(test.set(.453*s,-.056+.018*s,-.668-.021*s),hunt)
             stance.lerp(test.set(.278*s,-.372,-.37+.097*s),tuck)
             if(p.sill)stance.lerp(test.set(.513*s,-.146,-.388+.014*s),p.sill)
             upper.position.z-=.069*hunt
          }else{
             stance.y-=(.161-.062*brace)*sail-.213*hunt
             stance.z+=.208*hunt
             stance.x+=s*.066*hunt
             if(p.sill)stance.lerp(test.set(.22*s,-.208,.998+.023*s),p.sill)
             stance.x*=1-.103*sail
             stance.lerp(test.set(.226*s,-.442,.684+.074*s),tuck)
          }
          goal.lerp(stance,leap)
       }
       let streamLift=0
       if(slide>.01){
          // Outstretched forepaws brake against the icy walls. Sample the
          // downhill cross section under each palm, including on a bank.
          const bank=p.bank||0,spray=p.spray||0,brake=p.brake||0
          const slant=Math.sin(8.514*t+.537*s)
          // Fan out in the corner, kick the inside hock up over the ice,
          // then use the momentum of the dip to raise the chest and arms.
          const inside=s<0
          const span=fore?.442+.025*bank+(inside?.161:.021)*spray+.138*brake:
              .403+(inside?.129:.318)*bank+(inside?.202:-.007)*spray+(inside?.04:.151)*brake
          const toe=fore?-.563+.203*bank+(inside?-.056:.139)*spray-.156*brake:
              .637+(inside?.218:-.02)*bank+(inside?-.012:.153)*spray+(inside?.192:.011)*brake
          streamLift=fore?.0475*brake+spray*(inside?.067:.004):
             (inside?.045:.001)*bank+(inside?.023:.002)*spray+(inside?.003:.021)*brake
          streamLift+=.0014*(1+slant)+.009*(1-Math.max(bank,spray,brake))*(.5+.5*Math.sin(t*11.047+s*1.27))
          stance.set(s*(span+.017*slant)+sway,-.281+.032*slant,toe+.023*slant)
          if(!fore){
            upper.position.y+=.081*slide*Math.max(0,s*(p.carve||0))
            upper.position.z+=.058*slide
            upper.position.x+=s*(.021+.029*bank)*slide
          }
          if(floor){
             root.localToWorld(stance)
             if(p.bankLimit)stance.x=p.bankLimit(stance.x,stance.z,fore?.719:.656)
             const y=p.surfaceAt(stance.x,stance.z)
             if(Number.isFinite(y)&&(p.trough||Math.abs(y-p.floor)<.115))
               stance.y=y+.00517+streamLift+(fore&&s>0?.00115*spray:0)
             root.worldToLocal(stance)
          }
          goal.lerp(stance,slide)
       }
       const planted=floor&&air<.08&&climbing<.12
       if(planted&&(!fore||stand<.998)){
          // World targets keep toe height independent of chest bob and lean.
          stance.set(x*size,0,-forward*size).applyAxisAngle(up,footYaw).add(root.position)
          if(!fore&&p.cupped)stance.set(s*.0217,0,.022).applyAxisAngle(up,footYaw).add(root.position)
          if(!fore&&p.roller){
             const q=p.roller,wave=Math.sin(q.step)*s
             const run=.0098+.011*wave*q.sway
             stance.set(s*.0312,0,run).applyAxisAngle(up,footYaw).add(root.position)
          }
          if(!fore&&p.onRim){
             stance.x+=p.x-root.position.x
             stance.z+=-p.d-root.position.z
          }
          if(p.plank&&(!fore||p.plank.salver))p.plank.place(stance,lift)
          const sample=p.surfaceAt(stance.x,stance.z)
          const top=Number.isFinite(sample)&&Math.abs(sample-p.floor)<.043?sample:p.floor
          const offset=fore?.03242:.0339
          const height=offset+lift*step*(fore?.172+.074*running:.182+.082*running)
          stance.y=top+height*size
          if(p.roller&&!fore)stance.y+=.018*p.roller.moving*Math.pow(Math.max(0,-s*Math.cos(p.roller.step)),1.28)
          if(p.hip){
             // A steep surface changes the horizontal stride as well as
             // its height. Work in its tangent frame for all four feet.
             stance.set(x*size,height*size,-forward*size)
               .applyQuaternion(p.hip.q).add(p.hip.pivot)
          }
          if(p.stair){
             const st=p.stair,handUp=fore?Math.max(0,st.traversal):Math.max(0,-st.traversal)
             const side=fore?.032:.013
             // Reach over the leading corner with a flexed wrist and fold
             // the trailing limb under the body before the next landing.
             const reach=ease(.16,.662,st.phase)*(1-ease(.771,1,st.phase))*handUp*st.active
             stance.y+=st.hop*st.active*(handUp*.011+.003)*size/.125
             stance.y=mix(stance.y,Math.max(stance.y,st.base+st.step+.014),reach)
             const end=st.face(stance.y-.008)
             const d=(end-stance[st.axis])*st.sign
             if(d<side&&d>-.13)stance[st.axis]-=st.sign*(side-d)
          }
          if(!contact||p.hard||step<.42||p.speed>3.74||p.stair?.hop>.037)limb.locked=false
          else{
             if(!limb.locked)limb.contact.copy(stance)
             limb.locked=true
             const d=stance.distanceTo(limb.contact)
             stance.lerp(limb.contact,1-ease(.014,.035,d))
          }
          root.worldToLocal(local.copy(stance))
          goal.lerp(local,1-slide)
       }else limb.locked=false
       if(fore&&stand){
         // Relax the elbows and let the wrists hang forward during an idle.
         stance.set(s*(.177+.017*Math.sin(t*3.18+s)),-.043+.013*Math.sin(3.213*t+s*.6)+p.sniff*.053,
           -.34-.021*Math.sin(3.04*t+s*.57)-p.sniff*.068)
         stance.x-=.016*taste-.047*(p.surprise||0)
         stance.z-=((s>0?-.011:.014)+.008*Math.sin(t*4.7+.66*s))*taste
         stance.y+=(s>0?.137:.167)*taste
         stance.applyAxisAngle(up,p.yaw).applyQuaternion(inverse)
         goal.lerp(stance,relax)
         if(bend){
            // Carry the paws ahead of the shoulders to brace on the rim.
            // The inside paw arrives slightly before the other one.
            const inside=s>0
            const crouch=p.crouch||0
            const reach=mix(inside?.674:.791,inside?.602:.702,crouch)
            const lateral=mix(inside?.234:-.036,inside?.074:-.264,crouch)
            stance.set(lateral,-.518+(inside?.072:.083)+.072*crouch,-reach)
            stance.applyAxisAngle(up,p.yaw).applyQuaternion(inverse)
            goal.lerp(stance,bend)
            upper.position.z-=(.142+.054*crouch)*bend
            upper.position.y-=.049*bend
            upper.position.x-=.041*bend
         }
         upper.position.x-=.029*taste
         upper.position.y-=.027*taste
         if(p.hello){
            const v=p.hello,call=v.call
            const wave=ease(0,.094,call)*(1-ease(.497,.734,call))
            const raised=s*p.side<0?wave:.149*wave
            const reach=.583*v.brush+.523*raised
            stance.set(s*(.126+.104*raised+.046*raised*Math.sin(call*19.4)),
               -.031+.132*v.brush+.273*raised+.037*raised*Math.cos(20.1*call),
               -.379-.14*reach)
            stance.applyAxisAngle(up,p.yaw).applyQuaternion(inverse)
            goal.lerp(stance,v.weight)
            upper.position.z-=.053*v.weight*reach
         }
         if(p.roller){
            const q=p.roller,flap=q.moving*Math.cos(q.step+s*.329)
            stance.set(s*(.386+.032*flap),.015+.129*s*q.side+.084*flap-.06*q.sway,-.283-.089*flap*s)
            stance.applyAxisAngle(up,p.yaw).applyQuaternion(inverse)
            goal.lerp(stance,q.hold*(1-.821*bend))
         }
         if(catchHair){
            // Close each hand around a vertical lock. Keep shoulder and
            // wrist targets in a level frame as the body banks.
            const {step,run,brace}=steering
            stance.set(s*(.324+.041*tug+.031*finger+.018*run+.009*Math.sin(t*3.89+s)),
              -.141+.267*tug+.033*finger+.107*s*step-.131*brace+.028*run+.019*Math.sin(t*3.91+s*1.431),
              -.418+.089*tug+.054*s*step+.031*run-.023*brace)
            if(p.bonnet){
               const {weight,frame}=p.bonnet
               local.copy(stance).multiplyScalar(.823).applyAxisAngle(up,Math.PI).applyQuaternion(frame)
               stance.applyAxisAngle(up,p.yaw).lerp(local,weight)
            }else stance.applyAxisAngle(up,p.yaw)
            stance.applyQuaternion(inverse)
            goal.lerp(stance,catchHair)
            upper.position.z-=.061*catchHair*tug
         }
         if(morsel){
            goal.lerp(morsel.point,bite.amount)
            upper.position.z-=.112*bite.amount+.058*bite.reach
            upper.position.y-=.034*bite.amount+.052*bite.reach
         }else if(p.morsel){
            const age=p.morsel
            const amount=ease(.341,.677,age)*(1-(p.collect?ease(.744,1.062,age):ease(1.269,1.556,age)))
            test.set(s*.127,-.354-.016*Math.cos(age*29.318),-.413)
            parts.Head.localToWorld(test)
            root.worldToLocal(test)
            goal.lerp(test,amount)
            upper.position.z-=.109*amount
            upper.position.y-=.038*amount
         }
         if(wash){
            // Wipe over the whisker pads. Move the targets in the head
            // frame so a nod does not pull the nose through the fingers.
            const u=swipe,wide=1-(1-u)**2.32
            test.set(s*(.139+.139*wide),-.216+.177*u,-.438+.087*u)
            parts.Head.localToWorld(test)
            root.worldToLocal(test)
            goal.lerp(test,wash)
            upper.position.z-=.078*wash
            upper.position.y-=.046*wash
         }
       }
       if(grip>.01&&p.anchor){
          root.worldToLocal(test.copy(p.anchor))
          test.sub(upper.position).normalize().multiplyScalar(l+m).add(upper.position)
          goal.lerp(test,grip)
       }
       // Let the scapula slide over the rib cage as the extended paw is
       // loaded. This removes the last few millimetres of foot float.
       if((planted||climbing>.1)&&(!fore||stand<.34||bend>.08)){
         const reach=upper.position.distanceTo(goal)
         const extra=clamp(reach-(l+m)*1.033,0,.146)
         if(extra>0)upper.position.lerp(goal,extra/reach)
       }
       const pole=V(s*(fore?.427:.318),-.221,fore?1:-1)
       // Brace sideways with the elbows slightly ahead of the wrists.
       // Fold the hind legs into the opposite side of the reach.
       if(p.sill)pole.lerp(test.set(s*(fore?.713:.476),fore?.484:-.293,fore?-.267:-.782),p.sill)
       if(fore)pole.lerp(test.set(s*((.379-.196*taste)+.827*wash),-.157-.296*wash-.246*taste,.868-.659*wash),stand)
       if(cable){
          // Both shoulders rise and rotate forward as the paws wrap over the
          // wire. The world-space grips stay fixed around the swing axis.
          upper.position.lerp(stance.set(s*.211,-.063,-.364),cable)
          pole.lerp(stance.set(s*.31,-.118,-1),cable)
          if(p.held||reaching&&d<.086){
             const wy=-grasp.y*Math.cos(rollGrip)+grasp.z*Math.sin(rollGrip)
             const wz=-grasp.z*Math.cos(rollGrip)-grasp.y*Math.sin(rollGrip)
             stance.set(p.x+s*p.gripWidth,p.anchor.y+wy*p.size,p.anchor.z+wz*p.size)
             if(reaching){
                // Travel over the wire with the palm open. Roll each digit
                // under it as the base pad settles onto the insulation.
                const lift=ease(0,.022,d)
                stance.y+=.0109*lift+.344*Math.max(d-.028,0)
                stance.z+=Math.max(d-.019,0)-.00146*lift
             }
             root.worldToLocal(stance)
             if(reaching)stance.lerp(test.set(s*.249,-.042,-.963),ease(.047,.086,d))
          }else stance.set(s*.249,-.042,-.963)
          goal.lerp(stance,cable)
       }else if(!fore&&p.wire){
          stance.set(s*(.334+.053*Math.cos(t*9.146+s)+.031*swing-.011*drive),-.101+.224*Math.cos(t*11.36+s)-.093*swing,.821-s*.068-.115*swing)
          goal.lerp(stance,p.wire)
          pole.x-=s*.207*drive
       }
       if(grabChive){
          root.worldToLocal(stance.copy(picked.wrist))
          goal.lerp(stance,grabChive)
          pole.lerp(test.set(s*.948,-.694,.261),grabChive)
          upper.position.z-=.061*grabChive
       }
       if(p.paddle){
          // The leading wrist scoops down and back while the opposite
          // hock pushes. Close both paws just below the jaw for a bite.
          const {stroke,weight,push,grasp}=p.paddle
          const a=stroke+(s<0?Math.PI:0)+(fore?0:2.77)
          const beat=Math.sin(a),kick=Math.cos(a),force=.667+.379*push
          if(fore){
             stance.set(s*(.251+.063*beat),-.253-.109*force*beat,-.284-.244*force*kick)
             stance.lerp(test.set(s*.112,-.192,-.686),grasp)
             pole.lerp(test.set(s*.669,-.272,.734),weight)
          }else{
             stance.set(s*(.241+.028*beat),-.229-.128*force*kick,.461+.251*force*beat)
             pole.lerp(test.set(s*.481,-.221,-.747),weight)
          }
          goal.lerp(stance,weight*(1-grabChive))
       }
       if(fore)seatShoulder(upper.position)
       const span=fore?Math.max(1.18+.784*grabChive,1.18+.788*cable,1.18+.587*hunt,1.18+.333*(p.sill||0),1.272+.648*bend+.191*wash,1.18+.195*slide):1.18+.068*slide+.297*(p.sill||0)
       const flex=fore?bend*(s>0?.666:.538):0
       twoBone(upper,lower,hand,goal,pole,l,m,span,flex)
       if(cable===1&&(p.held||reaching&&d<.03)&&hand.position.distanceToSquared(goal)<.012**2){
          hand.position.copy(goal)
          orientLimb(upper,lower,hand,l,m)
       }
       if(planted){
         if(p.hip)sole.copy(p.hip.q)
         else if(!fore&&p.padPlane){
            root.localToWorld(stance.copy(hand.position))
            const {x,z}=stance,d=.005
            const sample=p.padPlane
            test.set(sample(x-d,z)-sample(x+d,z),2*d,sample(x,z-d)-sample(x,z+d))
            test.clampLength(0,.021).lerp(local.copy(up).multiplyScalar(2*d),.164).normalize()
            sole.setFromUnitVectors(up,test).multiply(q.setFromAxisAngle(up,footYaw))
         }else sole.setFromAxisAngle(up,footYaw)
         hand.quaternion.copy(inverse).multiply(sole)
         hand.rotateX((-lift*step*(.913+(fore?0:(p.skitter||0)*(.732+.391*ease(-.192,.327,reach))*ease(.166,.736,lift))))*(1-stand))
         if(fore){
            hand.rotateZ(-s*(relax*.157+step*.024))
            hand.rotateX(relax*(-1.243-.141*Math.sin(t*3.131+s*.54)+.181*p.sniff)*(1-bend))
            hand.rotateY(s*relax*.257*(1-.77*bend))
            hand.rotateX((- .178+.106*s)*taste)
            hand.rotateZ((-.022+.214*s)*taste-.272*s*(p.surprise||0))
            if(catchHair){
               q.setFromEuler(new T.Euler(-.089+.073*tug,p.yaw+s*(.339-.202*tug),-s*1.494,'YXZ'))
               hand.quaternion.slerp(q.premultiply(inverse),catchHair)
            }
            if(wash){
               q.setFromEuler(new T.Euler(.218+.037*swipe,s*(.048+.527*swipe),-s*1.331*swipe,'YXZ'))
               q.premultiply(parts.Head.quaternion)
               hand.quaternion.slerp(q,wash)
            }
         }else{
            if(p.roller){
               const turn=.011*p.roller.sway*Math.sin(p.roller.step)*s
               hand.rotateX(Math.atan2(turn,.037))
            }
            hand.rotateY(-s*(.11+(p.skitter||0)*lift*mix(.729,.252,ease(-.612,.439,reach))))
            hand.rotateZ(-s*.126*(p.skitter||0)*lift)
         }
       }else if(climbing>.1&&!air)hand.rotation.set(-.49*lift,0,-s*.08)
       else if(air){
          const twist=.061*Math.sin(3.194*t+s*1.37)
          hand.rotation.set(fore?leap*(-.741+.804*fall+.164*brace+twist):leap*(-1.854-.626*stretch+.183*s+1.504*brace),
             s*(fore?-.074-.187*fall:.091+.274*hunt)*leap,s*(fore?.304+twist:.161+.097*fall)*leap)
          if(p.sill){
             hand.rotation.x=mix(hand.rotation.x,fore?-.623:-2.767,p.sill)
             if(fore)hand.rotation.y=mix(hand.rotation.y,-s*.248,p.sill)
          }
       }else hand.rotation.set(fore?.52:-.27,0,s*(fore?.374:.22))
       if(grabChive)hand.quaternion.slerp(q.copy(picked.q).premultiply(inverse),grabChive)
       if(fore&&hunt){
          q.setFromEuler(new T.Euler(.238,-s*.193,-s*.116))
          hand.quaternion.slerp(q,hunt)
       }
       if(cable){
          q.setFromAxisAngle(stance.set(1,0,0),rollGrip)
          q.premultiply(inverse)
          hand.quaternion.slerp(q,cable)
       }
       if(!fore&&p.wire){
          q.setFromEuler(new T.Euler(-2.393+.204*Math.cos(t*11.61+s)-.537*swing,s*(-.27+.693*drive+.441*swing),s*(.161+.16*swing),'YXZ'))
          hand.quaternion.slerp(q.premultiply(inverse),p.wire)
       }
       if(slide>.01){
          // Derive the local normal beneath the articulated wrist, since
          // the outer hand and the centreline can have very different slopes.
          const float=ease(.003,.042,streamLift)
          const twist=p.yaw-s*(fore?.964-.432*float:2.446-.159*float)
          q.setFromAxisAngle(up,twist)
          if(p.trough){
             root.localToWorld(stance.copy(hand.position))
             const {x,z}=stance,d=.006
             test.set(p.surfaceAt(x-d,z)-p.surfaceAt(x+d,z),2*d,p.surfaceAt(x,z-d)-p.surfaceAt(x,z+d))
             test.lerp(local.copy(up).multiplyScalar(2*d),float*.49).normalize()
             q.premultiply(sole.setFromUnitVectors(up,test))
          }
          q.multiply(sole.setFromAxisAngle(stance.set(1,0,0),float*(fore?.632:.219)))
          q.multiply(sole.setFromAxisAngle(stance.set(0,0,1),-s*float*(fore?.397:.284)))
          hand.quaternion.slerp(q.premultiply(inverse),slide)
       }
       if(grip){
          q.setFromUnitVectors(down,test.sub(upper.position).normalize())
          hand.quaternion.slerp(q,grip)
       }
       if(p.paddle){
          const {weight,stroke,grasp}=p.paddle
          const beat=s*Math.sin(stroke)
          q.setFromEuler(new T.Euler(fore?-.842+.57*beat:-1.941-.671*beat,
             s*(fore?.425+grasp*.412:-.142),s*(fore?.251-grasp*.847:.126),'YXZ'))
          hand.quaternion.slerp(q,weight*(1-grabChive))
       }
       if(morsel)hand.quaternion.slerp(morsel.frame,bite.amount)
       const free=fore?relax*(1-bend):0
       const load=planted?(1-(p.paddle?.weight||0))*(1-free)*(1-step*lift)*(1-ease(.0005,.007,streamLift)):0
       const clasp=grip+1.24*cable*close
       const liftToe=lift*step
       const flexBase=fore?-.196*free-.805*clasp-.187*upstroke*(1-cable)-.183*liftToe+.103*wash+.079*taste:-.16*liftToe-.048*air
       const hook=fore?-.296*free-.546*clasp-.216*upstroke*(1-cable)-.118*liftToe+.073*wash:-.286*liftToe-.154*air
       const fan=mix(1-.321*free-.286*clasp+.154*air+.128*liftToe+.061*load-.278*(p.skitter||0)*liftToe+.214*slide,grasp.spread,cable)
       const table=(!morsel||bite.amount<.14)&&(fore&&bend>.247||!fore&&p.onRim&&(!p.plank?.china||stand>.967||bend>.071))&&planted&&!wash&&p.dishAt
       const toes=limb.rotatePalm(p,table?(fore?ease(.639,.92,bend):p.onRim):0)
       const gripForm=cable||claspHair?{...grasp,pressure:cable?cable*close:claspHair,radius:cordRadius/p.size}:null
       if(pull?.plant){
          flexPaw(mix(fan,1.07,grabChive),mix(flexBase,0,grabChive),mix(hook,0,grabChive),0,grabChive,toes)
       }else if(morsel){
          const w=bite.pinch
          flexPaw(mix(fan,.821,w),mix(flexBase,-.24,w),mix(hook,-.387,w),0,load*(1-w),toes)
       }else flexPaw(mix(fan,grasp.spread,claspHair),flexBase,hook,free*(.053*Math.sin(t*3.8+s*.41)+.033),load,toes,gripForm)
       if(!fore&&(p.roller||p.padPlane)&&planted){
          // A flat heel alone would let the claws sink through the top
          // of the barrel. Respect the arc at every articulated digit.
          const q=p.roller
          const up=q?.018*q.moving*Math.max(0,-s*Math.cos(q.step))**1.28:0
          const gap=settle(hand,p,false,{pad:p.surfaceAt})
          stance.setFromMatrixPosition(hand.matrixWorld)
          stance.y+=.000163+up-gap
          root.worldToLocal(goal.copy(stance))
          const reach=upper.position.distanceTo(goal)
          if(reach>(l+m)*span-.001)upper.position.lerp(goal,1-((l+m)*span-.001)/reach)
          pole.set(s*.338,-.217,-1)
          twoBone(upper,lower,hand,goal,pole,l,m,span,flex)
          if(q)rollElbow(limb,p)
       }
       if(p.hipSolid&&clearRoof(hand,p.hipSolid)){
          root.worldToLocal(goal.copy(centre))
          pole.set(s*(fore?.427:.318),-.221,fore?1:-1)
          twoBone(upper,lower,hand,goal,pole,l,m,span,flex)
       }
       if(p.plank&&planted&&!table&&(!fore||stand<.24||p.plank.china)){
          root.localToWorld(stance.copy(hand.position))
          if(p.plank.near(stance.x,stance.z)){
             const gap=settle(hand,p,false,p.plank)
             if(contact&&(!fore||stand<.24)||gap<.00011){
                stance.y+=clamp(.00013-gap,-.037,.037)
                root.worldToLocal(goal.copy(stance))
                // The forepaw may be loaded just short of the step
                // with the shoulder already rising above it. Keep the
                // planted paw fixed while the scapula or hip follows.
                const reach=upper.position.distanceTo(goal),extra=clamp(reach-(l+m)*span+.001,0,.081)
                if(extra>0)upper.position.lerp(goal,extra/reach)
                pole.set(s*(fore?.427:.318),-.221,fore?1:-1)
                twoBone(upper,lower,hand,goal,pole,l,m,span,flex)
                // A rounding displacement as small as 0.05 mm could
                // put a nail on the opposite side of the sharp lip.
                if(goal.distanceToSquared(hand.position)<.005**2){
                   hand.position.copy(goal)
                   orientLimb(upper,lower,hand,l,m)
                }
             }
             rollElbow(limb,p)
          }
       }
       if(p.soft||p.trough&&floor){
          const gap=settle(hand,p,true)
          const target=p.soft?.00053:.00053+.00077*ease(.116,.347,Math.abs(p.carve||0))
          const firm=p.soft&&planted&&(!fore||stand<.34)&&contact&&gap<.012
          if(gap<target||firm){
            stance.setFromMatrixPosition(hand.matrixWorld)
            stance.y+=Math.min(p.soft?.048:.057,target-gap)
            root.worldToLocal(goal.copy(stance))
            pole.set(s*.421,-.2,fore?.986:-.99)
            twoBone(upper,lower,hand,goal,pole,l,m,span,flex)
          }
       }
       if(p.soft||p.trough&&floor&&!fore)rollElbow(limb,p)
       if(table){
          const gap=settle(hand,p)
          const w=fore?(gap<0?ease(.247,.521,bend):ease(.734,.971,bend)):p.onRim
          if(w>.001){
            stance.setFromMatrixPosition(hand.matrixWorld)
            stance.y+=w*clamp(.00013-gap,-.035,.036)
            root.worldToLocal(goal.copy(stance))
            pole.set(s*.421,-.2,fore?.986:-.99)
            twoBone(upper,lower,hand,goal,pole,l,m,span,flex)
          }
       }
    }
 }
}
