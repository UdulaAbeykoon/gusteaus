import * as T from 'three'
import {muzzle} from './muzzle.js'
import {cornea} from './eye.js'
import {clamp,mix,ease} from '../run.js'
const sin=Math.sin,cos=Math.cos,pi=Math.PI
function lid(eye,s,top){
 const steps=42,rows=top?18:11
 const g=new T.BufferGeometry(),positions=new Float32Array((steps+1)*(rows+1)*3)
 const normals=new Float32Array(positions.length),colors=new Float32Array(positions.length)
 const idx=[],c=new T.Color(),edge=new T.Color(0x292239),rose=new T.Color(top?0x824864:0x384257),root=new T.Color(0x28364c)
 for(let row=0;row<=rows;row++)for(let i=0;i<=steps;i++){
    const q=row*(steps+1)+i
    if(row&&i){
       // Rows on the upper lid go up towards the brow. The opposite
       // winding keeps both lids lit from the same side of the face.
       if(top)idx.push(q-steps-2,q-1,q-steps-1,q-steps-1,q-1,q)
       else idx.push(q-steps-2,q-steps-1,q-1,q-steps-1,q,q-1)
    }
    const y=row/rows,outer=Math.abs(2*i/steps-1)
    c.copy(edge).lerp(rose,ease(.021,.137,y)).lerp(root,ease(top?.25:.073,top?.667:.469,y))
    c.lerp(root,.76*ease(.36,.87,outer))
    c.multiplyScalar((.597+.403*(1-outer*outer))*(.976-.196*ease(.317,.614,y))*(top?1:1.13))
    c.toArray(colors,q*3)
 }
 g.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('normal',new T.BufferAttribute(normals,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('color',new T.BufferAttribute(colors,3));g.setIndex(idx)
 const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.721,side:T.DoubleSide,emissive:0x57283f,emissiveIntensity:.049})
 const wrap=new T.Mesh(g,skin);eye.add(wrap);wrap.frustumCulled=false
 wrap.name=top?'Upper eyelid':'Lower eyelid'
 const n=new T.Vector3()
 return (blink,expression,smile,curiosity)=>{
  for(let i=0;i<=steps;i++){
     const a=(i/steps-.5)*pi*1.23
     const narrow=Math.max(0,cos(a))
     // At full convergence the palpebral fissure rounds over the
     // pupil. The crease drops more sharply towards each outer corner.
     const edge=1-narrow
     const relax=.714-.093*s*sin(a)-.312*edge
     const sniff=s>0?.794+.101*sin(a)-.367*edge-.311*edge*edge:
        .698+.142*sin(a)-.391*edge-.719*edge*edge
     const line=top?mix(mix(relax,sniff,curiosity)+.082*expression-.063*smile,-.827+.446*narrow-.04*s*sin(a),blink):
         mix(-1.102+.197*smile-.043*s*sin(a),-.79+.446*narrow-.04*s*sin(a),blink)
     const stop=top?pi*.53:-pi*.514
     for(let row=0;row<=rows;row++){
        const q=(row*(steps+1)+i)*3
        const phi=mix(line,stop,row/rows)
        const x=sin(a)*cos(phi),y=sin(phi),z=-cos(a)*cos(phi)
        const fold=top?.0016*Math.sin((row/rows+.118)*11.31)*ease(.61,.188,row/rows):0
        const bead=(fold+.00255*(1-ease(.023,.218,row/rows)))*narrow
        positions[q]=x*(.0997+bead)
        positions[q+1]=.003+y*(.098+bead)
        positions[q+2]=-.005+z*(.092+bead)
        n.set(x,y,z).normalize().toArray(normals,q)
     }
  }
  g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true
 }
}
export function expression(parts){
 const {Head,Jaw,Snout}=parts,smile=muzzle(parts)
 const faceForward=new T.Vector3(0,0,-1),normal=new T.Vector3()
 const end=new T.Vector3(),approach=new T.Vector3()
 const setup=(side,s)=>{
    const ear=parts['Ear'+side],eye=parts['Eye'+side],gaze=parts['Gaze'+side]
    const brow=parts['Brow'+side],eyebrow=parts['Eyebrow'+side]
    const pin=new T.Euler(0,0,0,'YXZ'),stream=new T.Quaternion()
    const upper=lid(eye,s,true),lower=lid(eye,s,false)
    const iris=cornea(parts['Sclera'+side],gaze)
    const hair=Object.values(parts).filter(o=>o.name.startsWith('Whisker'+side))
    return (p,t,blink,lookX,lookY,scent,delight)=>{
      const g=p.gait,stand=p.stand
      const flick=(1-ease(.01,.136,Math.abs(t%3.814-1.43-.059*s)))*sin(42*t+1.291*s)
      const listen=.171*(p.beat?.ears||0)+.227*(p.beat?.listen||0)
      const raised=.055*delight+.113*p.airborne-.087*(p.bend||0)-listen
      ear.rotation.set(.124+.122*sin(g-.541)*p.trot+p.slide*.337-.138*stand+flick*.264-.152*(p.bend||0)+.152*(p.wash||0)+s*listen,
        -s*(.287-.087*stand+flick*.178-.113*p.trot-.149*(p.bend||0)-.097*(p.taste||0)),-s*(.091-.081*p.trot+.063*stand+.042*sin(t*2.191+s)+raised-.087*scent),'YXZ')
      // Turn the far ear forward to listen as the animal leans in.
      // Relax both ears outwards across the top of the inhale.
      const dip=p.bend||0,rise=p.taste||0
      ear.rotation.x+=(s>0?-.329:.983)*dip+(s>0?-.947:.437)*rise
      ear.rotation.y+=(s>0?-.476:-.001)*dip+(s>0?-.129:.539)*rise
      ear.rotation.z+=(s>0?.218:.133)*dip+(s>0?.003:.2)*rise
      // The ear bases stay attached. Turn the thin bowls edge-on into
      // the slipstream and let the leading ear respond a fraction earlier.
      const sprint=ease(.491,.893,p.trot)*(1-rise)*(1-dip)
      const breeze=Math.max(p.wind||0,.486*sprint)
      const fold=breeze*(.836+.086*sin(g*.55+s*.588))
      ear.rotation.x+=fold*(1.18-.352*p.slide)
      ear.rotation.y-=s*fold*(.242-.27*p.slide)
      ear.rotation.z-=s*fold*.021
      const race=p.racing||0,burst=p.burst||0
      if(race){
          // Air presses the whole ear towards the neck, keeping the
          // rolled rim outside the fur while the concha turns outward.
          pin.set(.402+.077*burst+.048*sin(g-.211)+.021*sin(.93*g+s*.381),
              -s*(1.349+.048*burst+.022*sin(g+.24*s)),
              -s*(.657+.053*burst+.033*cos(g+.16*s)),'YXZ')
          ear.quaternion.slerp(stream.setFromEuler(pin),race)
      }
      if(p.skitter){
        // Air and the downstroke press the ear rims inward as the hind
        // legs drive up. Keep enough of the inner ear to catch the rim light.
        const curl=.5+.5*sin(g-1.271)
        pin.set(.414+.331*curl+.051*sin(g-.816+s*.207),-s*(1.062+.374*curl+.048*cos(g+.18*s)),-s*(.314+.317*curl+.058*cos(g-.241)),'YXZ')
        ear.quaternion.slerp(stream.setFromEuler(pin),p.skitter*.951)
      }
      if(p.slide){
        // The rim rolls back as the head turns, then folds down
        // as the rat flattens out beneath the frozen pipe.
        const turn=p.bank||0,curl=p.spray||0,open=p.brake||0
        pin.set(.824-.14*turn-.139*curl-.117*open+.033*sin(t*14+s*.973),-s*(1.39-.331*turn-.017*curl-.096*open),-s*(.571+.053*sin(t*7.247)-.245*turn-.107*curl+.038*open),'YXZ')
        ear.quaternion.slerp(stream.setFromEuler(pin),p.slide)
      }
      if(p.hunt||p.sill||p.tuck){
        const flight=p.hunt||0
        pin.set(.061+.184*(p.sill||0)+.249*flight+.295*(p.tuck||0),-s*(.663+.091*(p.sill||0)+.357*flight+.439*(p.tuck||0)),-s*(.184-.338*(p.sill||0)-.338*(p.tuck||0)-.208*flight),'YXZ')
        ear.quaternion.slerp(stream.setFromEuler(pin),Math.max(p.hunt||0,p.sill||0,p.tuck||0))
      }
      // As the shoulders sweep past the wire, fold the bowl back along
      // the skull and turn the rim clear of the cable above the ear root.
      const turnBack=p.wire?ease(1.791,2.384,p.pitch):0
      if(p.wire){
        const fall=ease(1.112,1.39,p.pitch)*(1-ease(1.91,2.408,p.pitch))
        pin.set(.307+.021*sin(14*t+s*.544)+.273*turnBack+.204*fall,-s*(1.382+.296*turnBack-.135*fall),-s*(.071+.643*turnBack+.383*fall),'YXZ')
        ear.quaternion.slerp(stream.setFromEuler(pin),p.wire)
      }
      ear.scale.set(.978+.023*cos(t*2+s)-(s>0?.03:.01)*dip-(s>0?.059:.005)*rise,1.023+.032*delight-(s>0?.002:.033)*rise,.94)
      ear.position.y=.192+.036*(p.surprise||0)-.004*race-.016*burst-.021*p.slide-(s>0?.06:.002)*dip-(s>0?.064:-.011)*rise
      ear.position.z=-.027+(s>0?.046:-.003)*dip+(s>0?.028:.024)*rise
      ear.position.x=s*(mix(.173+.007*sin(t*3.7+s)-.053*fold+.036*p.slide,.163+.012*burst,race))+(s>0?.057:-.03)*dip+(s>0?.074:.024)*rise
      if(p.wire){
        ear.position.x=mix(ear.position.x,s*(.131+.012*turnBack),p.wire)
        ear.position.y=mix(ear.position.y,.136+.006*turnBack,p.wire)
        ear.position.z=mix(ear.position.z,.072-.015*turnBack,p.wire)
      }
      // Leave room for the ears to swivel under the tall crown.
      // A short fold clears the lower binding as it comes down.
      if(p.brim){
        const slip=Math.max(sin(pi*p.brim),.819*(p.bindingFold||0)),pull=Math.max(0,-s*(p.steering?.spin||0))
        const ruffle=(p.steering?.step||0)*s
        pin.set(.046+.084*sin(t*3.1+s)+.169*flick+.129*pull+.071*ruffle,
          -s*(.306+.862*slip+.188*pull+.071*flick+.106*ruffle),
          -s*(.219+.128*slip+.058*cos(t*3+s)+.091*pull),'YXZ')
        ear.quaternion.slerp(stream.setFromEuler(pin),p.brim)
        ear.position.x=mix(ear.position.x,(.169-.034*slip-.008*pull)*s,p.brim)
        ear.position.y=mix(ear.position.y,.179-.052*slip-.014*pull,p.brim)
        ear.position.z=mix(ear.position.z,-.017+.014*slip,p.brim)
      }
      const q=.052*(p.sleep||0)+.017*delight+.011*sin(1.81*t+.53*s)+.014*p.airborne-.03*blink+.006*flick+.002*stand+.014*dip+.026*listen+.009*(p.surprise||0)
      brow.position.y=.239+q-(s>0?.021:.018)*dip-.009*rise;eyebrow.visible=false
      brow.position.z=-.23-.014*blink-(s>0?.016:.002)*dip
      brow.scale.set(.858-(s>0?.028:.134)*dip,.655+.061*blink-.045*dip,.838)
      brow.rotation.z=s*(-.091-.179*(p.sleep||0)-.079*delight+.105*lookX-.046*p.trot-.129*dip)
      eye.rotation.z=-s*(.112+.178*delight+.03*dip)
      eye.position.z=-.282+.018*blink-(s>0?.012:-.004)*dip-.019*rise+.004*(p.surprise||0)
      eye.position.y=.151-.013*blink-(s>0?.037:.021)*dip+(s>0?.005:.029)*rise+.013*(p.surprise||0)
      eye.position.x=s*(.109-.008*blink+.006*dip)
      eye.scale.set(.979+(s>0?.033:-.056)*dip-.036*blink,.951-.175*blink+.029*dip,.918-.224*blink-.035*dip)
      let x=-s*(.0158+.0049*dip)+lookX*.026+.0182*dip,y=lookY*.031-.005-.025*(p.surprise||0)+p.airborne*.007-(s>0?.012:.021)*dip
      if(p.morsel){
         const focus=ease(.042,.364,p.morsel)*(1-ease(.704,.861,p.morsel))
         x=mix(x,-s*.012,focus)
         y=mix(y,-.029,focus)
      }
      if(p.watch&&p.hello?.weight){
         // Converge on the apprentice's moving eyes from the rigged eye
         // centres. Give the player independent control of the head turn.
         const strength=p.hello.weight*(1-.853*Math.abs(p.hello.look))
         eye.worldToLocal(normal.copy(p.watch)).normalize()
         x=mix(x,.095*clamp(normal.x,-.415,.415),strength)
         y=mix(y,.092*clamp(normal.y,-.375,.361),strength)
      }
      const zz=-Math.sqrt(Math.max(.124,1-(x/.095)**2-(y/.092)**2))
      gaze.position.set(x,y,-.006+zz*.082- .0009)
      normal.set(x/.095,y/.092,zz).normalize()
      gaze.quaternion.setFromUnitVectors(faceForward,normal)
      const dilate=1.067+.04*sin(t*1.337)+.076*delight-.057*dip-.176*(p.surprise||0)
      gaze.scale.set(dilate,dilate,1)
      iris(dilate,blink,p.bend||0,p.hello?.weight||0)
      gaze.visible=blink<.722
      upper(blink,lookY,delight,dip);lower(blink,lookY,delight,dip)
      for(const [j,w] of hair.entries()){
        w.rotation.y=s*(.162*(dip+rise)*(s>0?1.391:2.148)+.044*scent+.017*sin(t*16.17+j*.373)-.342*(p.wind||0))
        w.rotation.x=.067*scent+.021*sin(t*21.47+j*.374)
        w.rotation.z=s*(.015+(s>0?-.142:.063)*(dip+rise)+.018*j+.012*sin(t*12.919+j*.477)-.029*p.trot*sin(g+.17*j)-.053*scent)
      }
    }
 }
 const left=setup('L',-1),right=setup('R',1)
 return (p,t)=>{
    const {gait:g,stand,trot,airborne:air,sniff}=p
    const curious=(1-air)*(1-trot)*(1-p.slide)*(1-.93*(p.hello?.brush||0))
    // A few asymmetric blinks and short clusters of nose twitches.
    const phase=(t+.317)%8.071
    const close=b=>ease(b-.108,b,phase)*(1-ease(b+.038,b+.164,phase))
    const sniffBend=p.bend||0,lifted=p.taste||0,investigate=p.interest||0
    const smell=ease(.07,.81,sniff),happy=(1-ease(.09,.83,Math.abs(phase-5.867)))*curious
    const {stroke=0,press=0}=p.beat||{}
    const reserve=(1-lifted)*(1-sniffBend)*(1-investigate)
    const check=(p.beat?.check||0)*reserve,listen=(p.beat?.listen||0)*reserve
    const wash=p.wash||0,down=(p.dish||0)*(1-check)*(1-listen)*(1-wash)*(1-lifted)*(1-sniffBend)*(1-happy)
    const reward=p.surprise||0
    // The first bite lands at .86 s. Taste first, then let the head,
    // lids and nose register what was in the mouthful.
    const chew=p.morsel||0
    const flavour=p.flavour
    const tart=flavour==='lemon'||flavour==='garlic'||flavour==='pepper'||flavour==='meringue'||flavour==='berry'
    const squash=tart?ease(.915,1.062,chew)*(1-ease(1.408,1.703,chew)):0
    const sour=flavour==='lemon'?squash:flavour==='garlic'?.682*squash:flavour==='meringue'?.79*squash:flavour==='berry'?.364*squash:0
    const sneeze=flavour==='pepper'?ease(1.23,1.325,chew)*(1-ease(1.348,1.62,chew)):0
    const relish=['cream','butter','crescent','tart','cheese','vanilla','crepe','souffle','scallop','puree','entremets','meringue','berry'].includes(flavour)?ease(1.018,1.243,chew)*(1-ease(1.514,1.831,chew)):0
    const warm=flavour==='broth'||flavour==='velvet'?ease(.903,1.154,chew)*(1-ease(1.371,1.806,chew)):0
    // A fast crunch, a second look at a sharp onion, or a long savour
    // of a soft vegetable. The three closing beats coincide with the
    // portion shrinking between the hands and the audible bites.
    const note=chew&&ease(.878,1.104,chew)*(1-ease(1.398,1.797,chew))
    const bright=flavour==='green'||flavour==='tomato'?note:0
    const carrot=flavour==='carrot'?note:0
    const sweet=flavour==='squash'||flavour==='aubergine'?note:0
    const mushroom=flavour==='mushroom'?note:0
    const sharp=flavour==='onion'?ease(1.099,1.267,chew)*(1-ease(1.47,1.772,chew)):0
    const crunch=.5+.5*cos((chew-.862)*29.318)
    const idleBlink=Math.max(close(2.479),close(2.837)*.824,close(5.851),ease(.33,.73,happy))
    const reserveBlink=1-Math.max(sniffBend,lifted,reward,(p.dish||0)*investigate)
    const contact=p.touch?ease(-.077,.114,p.hello.contact)*(1-ease(.354,.592,p.hello.contact))*p.hello.brush:0
    const closeEyes=Math.max(smell*.97,.994*(p.inhale??lifted))
    const blown=p.whiff?.push||0
    const feel=p.accord
    const linger=feel?.held?ease(.014,.328,feel.held)*feel.glow:0
    const blink=Math.max(linger,contact,p.whiff?.pepper?blown:.413*blown,p.sleep||0,press*wash,idleBlink*reserveBlink,
       closeEyes*(1-.934*bright-(.87-.31*crunch)*carrot-.43*mushroom),relish*.752,squash,.996*sharp)
    const pulse=sin(32.4*t)*(.47+.19*sin(t*5.322)+.116*cos(9.76*t))
    const scent=.244*sharp*sin(37*chew)+pulse*(.33+smell*.89+happy*.77+curious*.193+sniffBend*.947+lifted*.636)
    const delight=clamp(.331*bright+.219*carrot+.124*sweet+.724*happy+.626*smell+.245*curious+.726*lifted)*(1-.794*sniffBend)*(1-.979*squash)*(1-.912*sharp)
    const glance=(1-ease(.043,.487,Math.abs(phase-3.62)))*curious*(1-reward)
    const lookX=clamp(.312*sin(t*1.876)*curious+.658*p.turn+glance*.543-.46*listen+.31*check+.183*reward,-1,1)
    const lookY=clamp(.176*bright+.211*carrot-.474*(p.paddle?.grasp||0)+.586*(p.lookUp||0)+.193*sin(t*2.96)+.051*stand-.22*trot-.233*(p.dish||0)*(1-lifted)*(1-sniffBend)+.292*glance-.471*down-.29*sniffBend-.288*investigate-.817*reward+.63*listen+.229*check,-1,1)
    // Local head pose counter-rotates against the climbing or upright trunk.
    const yaw=.097*sin(t*1.751)*curious-.155*glance-.287*p.turn-.319*check+.468*listen+.055*wash*sin(stroke)+.176*lifted-.032*sniffBend-.024*reward
    const nod=.054*sin(t*3.151)*curious+.066*trot*sin(g+.47)+.234*listen+.149*check-.097*down+.315*reward-wash*(.447+.091*cos(stroke))
    const lift=.131-.116*stand+.242*delight+.039*scent-.05*trot-.061*glance-.315*sniffBend+.004*lifted+.078*smell-.029*investigate
    const grip=Math.max(p.climbing,p.hip?.tilt||0,p.wall&&!air&&p.pitch>1.13?1:0)
    Head.rotation.set(lift+nod+(p.lookUp||0)*(.464+.079*sin(11.1*t)*(1-.914*(p.hello?.brush||0)))-p.pitch*(.62+.38*stand-.523*grip)-air*.033,
       yaw,.051*cos(t*2.172)*curious+.117*glance+.054*p.turn-.134*listen+.154*check+.076*wash*sin(stroke),'XYZ')
    Head.position.set(.007*sin(1.43*t),.117-.027*stand+.016*cos(3.47*t)-.019*trot*sin(g),-.411-.056*stand-.017*trot*cos(g))
    Head.scale.set(1+.041*stand,1+.041*stand,.974+.003*stand)
    if(p.skitter){
       Head.position.x+=p.skitter*.078*sin(g+.245)
       Head.rotation.y-=p.skitter*(.031*sin(g+.299)+.251*(p.rise||0))
       Head.rotation.x+=.116*(p.rise||0)
    }
    Head.position.z-=.186*sniffBend+.133*lifted-.036*wash
    Head.position.x+=.034*sniffBend-.205*lifted
    Head.position.y+=.05*lifted-.189*sniffBend
    const recover=investigate*(1-sniffBend)*(1-lifted)
    Head.position.x+=.109*reward-.113*recover
    Head.position.z-=.003*reward+.083*recover
    Head.rotation.z+=.011*sniffBend+.022*lifted-.161*reward-.155*recover
    Head.rotation.x+=.052*sniffBend-.029*lifted
    Head.rotation.y-=.314*sniffBend+.213*lifted
    // Shorten the neck as the rib cage settles over the hind feet.
    // The nose holds its mark above the food through the hip turn.
    if(p.settle){
       Head.position.x+=.003*p.settle
       Head.position.y+=.009*p.settle
       Head.rotation.y-=.046*p.settle
       Head.position.z-=.031*p.settle
    }
    if(p.crouch){
       Head.position.x-=.11*p.crouch
       Head.position.y+=.149*p.crouch
       Head.position.z+=.124*p.crouch
       Head.rotation.y+=.294*p.crouch
       Head.rotation.z+=.027*p.crouch
    }
    if(p.wind){
       Head.position.y-=.076*p.wind
       Head.position.z-=.048*p.wind
       Head.rotation.x-=.121*p.wind
    }
    if(p.racing){
       // Extend the neck as the pelvis tips forward during the push.
       // The nose has to stay above the toes on the downbeat.
       Head.position.y+=p.racing*.039-(p.burst||0)*.009
       Head.rotation.x+=p.racing*.051+(p.burst||0)*.063
    }
    if(p.slide){
       Head.position.y+=p.slide*(.038+.023*sin(t*9.4))
       Head.position.z-=p.slide*.067
       Head.rotation.x-=p.slide*.102-(p.spray||0)*.082
       Head.rotation.y+=(p.bank||0)*.369-(p.spray||0)*.235
       Head.position.y+=.046*(p.spray||0)+.029*(p.brake||0)
    }
    if(p.wire){
      const duck=p.duck||0
      Head.position.y=mix(Head.position.y,-.012-.097*duck,p.wire)
      Head.position.z=mix(Head.position.z,-.464-.034*ease(.626,1.186,p.pitch),p.wire)
      Head.rotation.x=mix(Head.rotation.x,.341-p.pitch*.873-.412*duck,p.wire)
      Head.rotation.y+=.167*p.wire
    }
    Jaw.rotation.x=-.014-.242*delight-.037*lifted-.044*reward-.043*sniffBend-.013*Math.sin(t*4.817)-.043*trot-.167*wash*(.76+.24*cos(2*stroke))-.107*listen
    if(p.morsel){
       const a=p.morsel
       const w=ease(.618,.778,a)*(1-ease(1.34,1.579,a))
       Jaw.rotation.x+=w*(.066+.139*cos((a-.871)*28.1))
       Head.rotation.x+=.043*w*cos((a-.801)*28.1)
       Head.rotation.y+=sour*(.228*sin(29.2*a)+.057)+relish*.131
       Head.rotation.x+=.163*sour+.255*squash-.842*sneeze+.144*relish+.115*warm
       Head.rotation.z+=sour*.148*sin(a*26.1)-.226*relish
       Head.position.z+=.062*sneeze
       Jaw.rotation.x+=.083*sour-.151*warm-.317*sneeze
       const turn=flavour==='tomato'?-1:1
       Head.rotation.y+=.154*bright*turn+.284*mushroom+.129*sweet-.276*sharp*sin(22.81*a)
       Head.rotation.z+=.219*bright*turn-.168*mushroom+.203*sharp+
          (flavour==='squash'?-.242:.204)*sweet
       Head.rotation.x+=carrot*(.117*crunch-.136)-.287*bright+.126*sharp+.139*sweet-mushroom*(.081+.096*cos(14*a))
       Jaw.rotation.x+=.097*carrot*(2*crunch-1)+.102*sharp-.051*bright
       if(linger){
          // The hands have already parted. Let the breath lift the
          // muzzle, close the eyes and follow the second note by ear.
          const wave=feel.held*3.23+.36*feel.id
          Head.rotation.x+=linger*(.17+.061*cos(wave))
          Head.rotation.y+=linger*(.154*sin(wave*.719)-.119*turn)
          Head.rotation.z+=linger*(.197*sin(wave)-.062)
          Jaw.rotation.x+=linger*(.125+.032*sin(wave*.941))
       }
    }
    if(p.whiff){
       const {pepper,rear,push,reach,jolt}=p.whiff
       Head.rotation.x+=(pepper?.409:.177)*rear-.083*reach-(pepper?.442:.227)*push+.036*jolt
       Head.rotation.y+=.037*jolt-.14*reach
       Head.rotation.z+=.107*rear+.034*jolt
       Head.position.z+=.104*push-.054*rear
       Jaw.rotation.x-=rear*(pepper?.219:.13)+push*(pepper?.413:.213)
    }
    if(p.press){
       Head.rotation.y+=.882*p.press
       Head.rotation.x+=.147*Math.abs(p.press)
       Head.position.z+=.048*Math.abs(p.press)
    }
    if(p.soap){
       const {reach,shake,shakeHead}=p.soap
       Jaw.rotation.x=mix(Jaw.rotation.x,-.204+.019*sin(t*20),reach)
       Head.rotation.y+=.473*shakeHead
       Head.rotation.x+=.151*shake+.071*reach
       Head.rotation.z+=.189*shakeHead
    }
    if(p.bonnet){
       const w=p.bonnet.weight
       const j=p.steering
       Head.rotation.x+=w*(.091-.055*(j?.run||0))
       Head.rotation.z+=w*(.047*(j?.step||0)+.041*(j?.spin||0))
       // Centre the upright head as the ear on the low side of the
       // tilted binding folds. Clear the fabric before looking out.
       const tuck=p.bindingFold||0
       Head.position.x+=(.049-.038*tuck)*w
       Head.position.y+=(.016-.013*tuck)*w
       Head.position.z+=.081*w
    }
    if(p.valve){
       Head.position.y+=.143*p.valve
       Head.position.z+=.023*p.valve
       Head.rotation.x+=.136*p.valve*(1-3.49*p.smallTap)
    }
    if(p.hold){
       Jaw.rotation.x=mix(Jaw.rotation.x,-.227,p.hold)
       if(!p.bonnet)Head.rotation.x+=p.hold*(1-stand)*.241
    }
    if(p.paddle?.grasp){
       Head.position.z+=.052*p.paddle.grasp
       Head.rotation.x-=.13*p.paddle.grasp
       Jaw.rotation.x-=.169*p.paddle.grasp
    }
    if(p.sleep){
       const w=p.sleep,breath=cos(2.478*t)
       Head.rotation.x-=w*(.091+.033*breath)
       Head.rotation.z+=w*.277
       Head.rotation.y+=w*(.026+.014*breath)
       Head.position.y-=w*(.072+.015*breath)
       Jaw.rotation.x-=w*.022
    }
    // The short whistle, chirrup and answering peep share the onsets of
    // the three high notes. Return the jaw to its live pose between them.
    if(p.hello){
       const v=p.hello
       Head.rotation.z+=v.weight*(1-v.brush)*(.126*cos(v.age*1.871)+.161*v.look)
       Head.rotation.y+=v.weight*.234*v.look
       Head.position.z+=v.weight*(.037-.084*v.near)
    }
    if(p.chirp!=null&&p.chirp<.698){
       const a=p.chirp
       const peep=(start,end)=>ease(start,start+.037,a)*(1-ease(end,end+.091,a))
       const call=.913*peep(0,.057)+.635*peep(.09,.148)+.771*peep(.392,.491)
       const reply=ease(.124,.371,a)*(1-ease(.425,.695,a))
       Jaw.rotation.x-=.291*call
       Head.rotation.x+=.088*call-.046*reply
       Head.rotation.z+=.103*reply-.033*call
       Head.position.y+=.019*call
    }
    Jaw.position.z=-.173+.052*delight-.031*sniffBend
    Jaw.position.y=-.079-.012*delight-.018*sniffBend
    smile()
    Snout.position.y=-.18+.011*scent
    Snout.position.z=-.644-.011*scent
    Snout.rotation.x=.029+.081*scent
    Snout.scale.set(1.018+scent*.04+.041*sniffBend+.124*squash,.968+.044*scent-.114*sour,.978-.077*sour+.076*warm)
    if(p.touch){
       // Preserve the head bob and the twitch of the snout on approach.
       // At contact absorb the remaining displacement in the neck.
       const root=Head.parent
       root.worldToLocal(approach.copy(p.touch))
       root.worldToLocal(parts.Nose.getWorldPosition(end))
       approach.sub(end).clampLength(0,.148)
       Head.position.addScaledVector(approach,ease(.511,.999,p.hello.brush))
    }
    left(p,t,blink,lookX,lookY,scent,delight);right(p,t,blink,lookX,lookY,scent,delight)
 }
}
