import {cup as spoonBowl} from '../cuisine/cuilleree.js'
import {champignoniere} from './champignoniere.js'
import {teach,lessonLean,shiftStation,lessonEyes} from '../cuisine/cours.js'
import {ladleMotion,pinMotion} from '../cuisine/utensils.js'
import {reactionTiming,reprimandEyes} from '../cuisine/reprimand.js'
import {reactions} from '../cuisine/attention.js'
import {mix,ease} from '../../run.js'
import {handLight} from './cradle.js'
import {fingertips} from './fingertips.js'
import {MeshStandardMaterial,Color,Group,Bone,Vector3,Quaternion,Euler,Sphere,Matrix4} from 'three'
import {pastryCloth,dustBoard} from './pate.js'
import {dressSleeve,joinWrist} from './linen.js'
import {watchBoard} from './service.js'
import {herbTool,herbMotion} from './planche.js'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'
import {cuisineProps} from '../cuisine/service.js'
import {ringlets} from '../cuisine/ringlets.js'
import {puppeteer} from '../cuisine/puppet.js'
import {dress} from '../cast/tailor.js'
import {portraits} from '../cast/portraits.js'
import {warmer} from './mise.js'
import {axes,restHand,handle} from './grip.js'
import {pastry,chefs,base,work,stoves,pass} from './layout.js'
import {workshop,lathe,half} from './workshop.js'
import {random} from '../map.js'
const vec=(x,y,z)=>new Vector3(x,y,z),up=vec(0,1,0)
const Q=()=>new Quaternion(),worldP=o=>o.getWorldPosition(vec()),worldQ=o=>o.getWorldQuaternion(Q())
function rotate(o,global){
  o.quaternion.copy(worldQ(o.parent).invert().multiply(global))
  o.updateWorldMatrix(false,false)
}
// The kitchen action is authored in metres. Pivot an elbow around the
// shoulder-to-hand axis to keep the individual arm proportions in each GLB.
function arm(root,woman,s,scale,grips,skin,prep,m,palms){
 const name=s>0?'Left':'Right',joint=n=>root.getObjectByName(name+n)
 const shoulder=joint('Shoulder'),rest=shoulder.quaternion.clone()
 const a=joint('Arm'),b=joint('ForeArm'),hand=joint('Hand')
 // Track half of the humeral rotation at the sleeve crown. Interpolating
 // positions alone would flatten the shoulder whenever he raises the hat.
 const cap=new Bone(),zero=a.quaternion.clone(),socket=a.position.clone()
 cap.name=name+'Sleeve'
 cap.position.copy(a.position);cap.quaternion.copy(zero);cap.scale.copy(a.scale)
 a.parent.add(cap);cap.updateWorldMatrix(true,false)
 // A longer forearm and a narrow shoulder give the young cook his
 // loose-limbed silhouette and let the hand clear the top of the hat.
 if(palms){
    b.position.multiplyScalar(.351/worldP(b).distanceTo(worldP(a)))
    b.updateWorldMatrix(false,true)
    hand.position.multiplyScalar(.331/worldP(hand).distanceTo(worldP(b)))
    hand.updateWorldMatrix(false,true)
 }
 if(woman)dressSleeve(m,root,b,hand,skin,scale)
 const u=worldP(b).sub(worldP(a)),v=worldP(hand).sub(worldP(b))
 const l=u.length(),r=v.length()
 u.normalize();v.normalize()
 const q1=worldQ(a),q2=worldQ(b),qh=worldQ(hand)
 const inverse=restHand(qh,woman,s).q.invert().multiply(qh)
 // A reflected copy of the left-hand sculpture gives the right-hand grip.
 // Map metres into each GLB's wrist units before applying actor scale.
 const model=woman?(prep?s>0?'repos':'manche':'rouleau'):s>0?'anse':'cuillere'
 const aligned=new Group(),mesh=grips.getObjectByName(model).clone()
 aligned.quaternion.copy(inverse).invert()
 aligned.scale.setScalar(scale/hand.getWorldScale(vec()).x)
 aligned.scale.x*=s
 mesh.material=fingertips(m,mesh,skin,'actor');mesh.castShadow=mesh.receiveShadow=true
 const unions=new WeakMap()
 aligned.add(mesh);hand.add(aligned)
 const sets={grip:mesh}
 if(prep&&s<0){
    const open=grips.getObjectByName('repos').clone()
    open.name='Main au repos'
    open.material=fingertips(m,open,skin,'actor')
    open.castShadow=open.receiveShadow=true
    open.visible=false;aligned.add(open);sets.relaxed=open
 }
 if(palms)for(const pose of ['plateau','main','douce','parle','ligne','potage','calot']){
    const extra=palms.getObjectByName(pose).clone()
    extra.material=fingertips(m,extra,skin,'actor',pose==='plateau'||pose==='douce')
    extra.castShadow=extra.receiveShadow=true
    extra.scale.x*=-1
    if(pose==='calot')extra.position.x*=-1
    extra.visible=false
    aligned.add(extra);sets[pose]=extra
 }
 if(palms||woman&&!prep)for(const name of palms?['manche','repos']:s<0?['manche','repos']:['repos']){
    const extra=grips.getObjectByName(name).clone()
    extra.material=fingertips(m,extra,skin,'actor')
    extra.castShadow=extra.receiveShadow=true
    extra.visible=false
    aligned.add(extra);sets[name]=extra
 }
 let current=mesh
 function shape(name){
    const other=sets[name]||mesh
    if(other===current)return
    current.visible=false;other.visible=true;current=other
 }
 const state={error:0,margin:0},centre=vec()
 function reach(contact,fingers,normal,flair=0,elbow=null,relax=0){
   const grip=axes(fingers,normal)
   // Protract the clavicle towards the work as the wrist extends.
   shoulder.quaternion.copy(rest)
   const bend=worldQ(shoulder).premultiply(Q().setFromAxisAngle(up,-s*(woman?.392:s>0?.286:.134)))
   rotate(shoulder,bend)
   if(palms){a.position.copy(socket);cap.position.copy(socket)}
   const anchor=worldP(a)
   const precise=woman||current===sets.manche||current===sets.repos
   const start=contact.clone().addScaledVector(grip.along,-(precise?.058:.063)*scale).addScaledVector(grip.normal,-(precise?.033:.041)*scale)
   // His clavicles settle in and down when the arms hang loose.
   // Let them rise again before the reach is fully extended. The
   // cap of the jacket and the arm turn around the same socket.
   if(palms&&relax){
      const w=relax*ease(.008,.081,l+r-anchor.distanceTo(start))
      anchor.addScaledVector(vec(-s*.031,-.027,.008),w)
      a.position.copy(a.parent.worldToLocal(anchor.clone()))
      cap.position.copy(a.position)
   }
   const ray=start.clone().sub(anchor)
   const distance=ray.length()
   const d=Math.min(l+r-.00025,Math.max(Math.abs(l-r)+.0001,distance))
   ray.normalize()
   const pole=elbow||((prep)?(s<0?vec(-1,.2,-.6):vec(1,-.438,-1.113)):
      !woman&&s>0?(root.name==='Poissonnier'?vec(1.678,-1,-.42):vec(1.89,-1,.276)):
      vec(s*(.658+flair),-1,-.584))
   pole.addScaledVector(ray,-ray.dot(pole)).normalize()
   const mid=(l*l+d*d-r*r)/(2*d)
   const offset=Math.sqrt(Math.max(0,l*l-mid*mid))
   const dir=vec().copy(ray).multiplyScalar(mid).addScaledVector(pole,offset)
   const fore=vec().copy(ray).multiplyScalar(d).sub(dir)
   rotate(a,Q().setFromUnitVectors(u,dir.normalize()).multiply(q1))
   cap.quaternion.slerpQuaternions(zero,a.quaternion,.463)
   cap.updateWorldMatrix(false,false)
   rotate(b,Q().setFromUnitVectors(v,fore.normalize()).multiply(q2))
   if(!unions.has(current))unions.set(current,joinWrist(current,s,!woman))
   unions.get(current)(fore,grip)
   rotate(hand,grip.q.multiply(inverse))
   state.error=worldP(hand).distanceTo(start);state.margin=l+r-distance
   centre.copy(contact);hand.worldToLocal(centre)
 }
 function anchors(palm,wrist,elbow){
    hand.localToWorld(palm.copy(centre))
    hand.getWorldPosition(wrist);b.getWorldPosition(elbow)
 }
 return {reach,state,anchors,shape,hand,aligned}
}
function cook(parent,materials,grips,model,woman,third=false,palms){
 const prepHand=third&&woman
 const {x,z,size}=third?{x:0,z:0,size:prepHand?chefs.commis.size:1}:woman?chefs.baker:chefs.cook
 const root=new Group()
 parent.add(root);root.add(model)
 root.position.set(x,prepHand?-chefs.commis.shorten:0,z);root.scale.setScalar(size)
 root.name=prepHand?'Commis':third?'Poissonnier':woman?'Pâtissière':'Saucier'
 root.updateWorldMatrix(true,true)
 const role=prepHand?3:third?2:woman?1:0
 const color=new Color(portraits[role].skin)
  const skin=materials.light(new MeshStandardMaterial({roughness:.593,color,vertexColors:true}),'actor')
 const limb=s=>arm(root,woman,s,size,grips,skin,prepHand,materials,palms)
 const right=limb(-1),left=limb(1)
 const spine=['Spine02','Spine01','Spine','neck','Head'].map(name=>{
    const bone=root.getObjectByName(name)
    return {bone,q:worldQ(bone)}
 })
 let glance
 function lean(a,twist,roll,nod,yaw,tilt){
   if(glance){
      const k=glance.head
      nod=mix(nod,glance.pitch-a,k)
      yaw=mix(yaw,glance.yaw-twist,k)
      tilt=mix(tilt,glance.twist-roll,k)
   }
   const set=(i,p,y,r)=>rotate(spine[i].bone,Q().setFromEuler(new Euler(p,y,r,'YXZ')).multiply(spine[i].q))
   set(0,a*.639,twist*.452,roll*.517)
   set(1,a*.841,twist*.712,roll*.853)
   set(2,a,twist,roll)
   set(3,a+nod*.48,twist+yaw*.49,roll+tilt*.574)
   set(4,a+nod,twist+yaw,roll+tilt)
 }
 const fitted=dress(materials,root,role,size,color)
 return {lean,right,left,...fitted,
    setReaction(value){glance=value},
    play(t,player,p){fitted.play(t,player,p,glance)}
 }
}
function moving(parent,m,name,build){
 const k=workshop(parent,m,name)
 k.group.position.y=0
 build(k)
 k.close()
 k.group.traverse(o=>{o.userData.architecture=false})
 return k.group
}
function pastryBoard(parent,m){
 const {x,z,w,d,h}=pastry,y=work.h+h
 const rng=random(8931)
 const board=dustBoard(m)
 const press=pastryCloth(parent,m,pastry,y)
 moving(parent,m,'Fleur de farine',k=>{
    k.shade(x,work.h,z,w*1.29,d*1.35,true)
    k.edge(0xffe1b1,x,y-.5*h,z,w,h,d,board)
    for(let a of [-1,1])k.edge(0xaa5525,x+a*(w*.5-.014),y-.014,z,.015,.029,d-.005,m.wood)
    k.shade(x,y,z,.416,.435)
    for(let j=0;j<863;j++){
       const a=j*2.399914,r=.097+Math.sqrt(rng())*.105
       const X=x+Math.cos(a)*r*1.39,Z=z+Math.sin(a)*r*.922
       const R=.00027+.00211*rng()**3
       if(Math.hypot((X-x)/.156,(Z-z)/.14)<1)continue
       k.lump(0xfff7df,X,y+.0001,Z,R*1.31,R*.436,R,m.flat)
    }
    {
      const {x,z,size}=chefs.commis
      const H=.316*size
      for(const s of [-1,1])for(const j of [-1,1]){
         k.edge(0xb27044,x+s*.226,(H-.044)*.5,z+j*.152,.047,H-.043,.05,m.cherry)
         k.shade(x+s*.226,.0001,z+j*.152,.212)
      }
      k.edge(0xc5844d,x,H-.032,z,.562,.064,.421,m.wood)
      for(let s of [-1,1]){
         k.edge(0xbd7439,x+s*.226,.127,z,.027,.039,.315,m.cherry)
         k.edge(0xca844c,x,.127,z+s*.152,.469,.041,.028,m.cherry)
      }
      k.shade(x,.001,z,.899,.731)
    }
    for(const {x,z,stance,sign=1} of Object.values(chefs))for(const s of [-1,1]){
       if(x===chefs.cook.x||x===chefs.baker.x)continue
       k.shade(x+s*stance,x===chefs.commis.x?chefs.commis.size*.316:.001,z+sign*.029,.336,.487)
       k.shade(x+s*stance,.001,z+sign*.018,.593,.918)
    }
 })
 const shoes=[-1,1].map(s=>moving(parent,m,'Ombre du sabot',k=>{
    k.shade(0,.001,0,.336,.487)
    k.shade(0,.001,-.011,.593,.918)
 }))
 return (zMove,angle,lesson)=>{
    press(zMove,angle)
    for(const s of [-1,1]){
       const shoe=shoes[s>0?1:0],foot=s>0?lesson?.left:lesson?.right
       const scale=1+(foot?.y||0)*3.18
       shoe.position.set(x+chefs.baker.stance*s+(foot?.x||0),0,chefs.baker.z+.029+(foot?.z||0))
       shoe.scale.set(scale,1,scale)
    }
 }
}
function pinShape(k){
 const {m,put,ring}=k
 const roller=lathe([[0,-.164],[.029,-.164],[.035,-.161],[.037,-.156],[.037,.156],[.035,.161],[.029,.164],[0,.164]],40)
 put(roller,0xffd3a1,0,0,0,1,1,1,m.wood,[0,0,-half])
 for(const s of [-1,1]){
   const handle=lathe([[0,0],[.016,0],[.016,.009],[.022,.022],[.022,.073],[.017,.083],[.018,.087],[.021,.09],[.022,.096],[.018,.101],[.014,.102],[0,.102]],24)
   put(handle,0xffc178,s*.163,0,0,1,1,1,m.cherry,[0,0,-half*s])
   ring(0xce8647,s*.158,0,0,.037,.037,m.gold,[0,half,0])
 }
}
function spoonShape(k){
 const spoon=lathe([[0,.036],[.011,.043],[.008,.067],[.009,.168],[.014,.289],[.014,.391],[.016,.416],[.014,.424],[.01,.429],[0,.429]])
 k.put(spoon,0xe5bf8e,0,0,0,1,1,1,k.m.wood)
 spoonBowl(k)
 k.ring(0xf4c883,0,.391,0,.014,.014,k.m.gold)
 k.ring(0xf4c883,0,.399,0,.014,.014,k.m.gold)
}
const look=(t,start,width,rise=.56)=>Math.max(0,Math.min(1,(width-Math.abs(t-start))/rise))
const smooth=a=>a*a*(3-2*a)
export function brigade(scene,m,saucier,baker,grips,palms){
 const group=new Group()
 group.name='Brigade';group.position.y=base;scene.add(group)
 const station=new Group()
 station.position.set(chefs.elder.x,0,chefs.elder.z);group.add(station)
 const elder=cook(station,m,grips,clone(saucier),false,true)
 const ladle=moving(station,m,'Louche',k=>{
    k.drum(0xe5c7a1,0,.107,0,.0076,.216,m.inox)
    k.orb(0xdcad69,0,.003,0,.009,.009,.009,m.gold)
    k.bowl(0x992d14,0,.313,0,.0142,.202,m.cherry)
    for(const y of [.218,.226,.392,.401])k.ring(0xeac081,0,y,0,.0144,.0144,m.gold,undefined,2)
 })
 const cup=moving(station,m,'Consommé',k=>{
    // The brass ferrule meets the pressed steel bowl at its back edge.
    // Keep liquid level in the bowl as the cook tilts the shaft.
    k.put(lathe([[0,-.032],[.014,-.03],[.028,-.024],[.038,-.015],[.043,-.007],[.045,0],[.043,.001],[.041,-.006],[.036,-.014],[.027,-.022],[.013,-.028],[0,-.03]],36),0xe6d4cd,0,0,0,1,1,1,m.inox)
    k.ring(0xf4c184,0,0,0,.044,.044,m.inox,undefined,0)
    k.drum(0xc84216,0,-.006,0,.041,.004,m.water)
    for(let i=0;i<9;i++){
       const r=.0065*Math.sqrt(i+1)
       k.lump([0xc45219,0xd19b53,0x527536][i%3],r*Math.sin(i*2.4),-.004,r*Math.cos(i*2.4),.0031,.0018,.006,k.m.china,[0,i,0])
    }
 })
 const planche=new Group()
 planche.position.set(chefs.commis.x,0,chefs.commis.z);group.add(planche)
 const chives=cook(planche,m,grips,clone(baker),true,true)
 const tool=moving(planche,m,'Ciboulette',herbTool)
 const pastryChef=cook(group,m,grips,baker,true),chef=cook(group,m,grips,saucier,false,false,palms)
 const marionette=puppeteer(chef)
 const spoon=moving(group,m,'Cuillère',spoonShape),pin=moving(group,m,'Rouleau',pinShape)
 const tools=cuisineProps(group,m,{knife:moving(group,m,'Émincer',herbTool),spoon:moving(group,m,'Remuer',spoonShape)})
 const press=pastryBoard(group,m)
 const caps=champignoniere(group,m,tools.market,moving)
 const stepAside=shiftStation(pastryChef)
 const {x,z}=pastry
 const pot=vec(stoves[0].x+.969,1.116,stoves[0].z-.451)
 function roll(t,dust,pause=0,ride,lesson){
    const {lift,glance,beat,f,yaw,z:Z,y,hold}=pinMotion(t,dust,pause,ride,lesson?.settle)
    stepAside(lesson)
    press(Z-z,yaw,lesson)
    pin.position.set(x,y,Z)
    pin.rotation.set((Z-z)/pastry.radius,yaw,0,'YXZ')
    const lean=[.331-.137*lift+.103*f+.026*hold*Math.max(f,0)+.017*Math.sin(beat+.22),yaw*.74,.029*Math.sin(1.27*t),.287-.389*glance+.173*lift+.022*Math.cos(beat)-.131*hold,
        -.579*glance*(dust<2.736?.23:1)+.072*Math.sin(.816*t)+hold*(ride?.hx||0)*.268,
        .038*Math.sin(1.31*t)+hold*(.073+.056*Math.sin(t*2.01))]
    if(lesson)lessonLean(lesson,t,lean)
    pastryChef.lean(...lean)
    for(const s of [-1,1]){
      const reach=s>0?pastryChef.left:pastryChef.right
      const pos=vec(.208*s,0,0).applyQuaternion(pin.quaternion).add(pin.position);pos.y+=base
      const fingers=vec(Math.sin(yaw),-.141-.049*f,Math.cos(yaw)),palm=vec(0,-1,0)
      if(lesson)teach(pastryChef,caps.knife,lesson,t,s,pos,fingers,palm)
      else reach.shape('grip')
      reach.reach(pos,fingers,palm,.262)
    }
 }
 function support(cook,point,counter){
    const {x,y,z,angle}=handle(counter)
    point.add(vec(x,base+y,z))
    cook.left.reach(point,vec(Math.sin(angle),-.032,Math.cos(angle)),vec(0,-1,0))
 }
 function gripSpoon(cook,contact,axis,turn,u,w){
    const forward=vec(1,0,0).cross(axis).normalize().applyAxisAngle(axis,turn)
    const normal=axis.clone().cross(forward)
    cook.right.reach(contact,forward,normal,0,vec(u,-1,w))
 }
 function stir(t){
    const glance=smooth(look(t%15.3,5.2,1.439,.72))
    const a=2.02*t+.398*Math.sin(1.398*t)+.311*Math.cos(1.167*t)
    const u=Math.sin(a),v=Math.cos(a)
    const dx=.072*Math.cos(.89*t),dy=.008*Math.sin(2.36*t)
    chef.lean(.199+.037*v+.021*Math.sin(t),.081+.044*u,.032*u,.216+.021*v-.297*glance,.087+dx+.67*glance,-.032*u-.104*glance)
    spoon.position.copy(pot).add(vec(.077*u,.018+.006*Math.sin(a*2),.064*v))
    const line=vec(-.113-.029*u,.233+dy,-.286-.032*v).normalize().add(vec(.12,.263,-.027)).normalize()
    spoon.quaternion.setFromUnitVectors(up,line)
    spoon.rotateY(.249+.327*u)
    const contact=spoon.position.clone().addScaledVector(line,.335)
    contact.y+=base
    gripSpoon(chef,contact,line,.449,-.836,-.029)
    support(chef,vec(pot.x,stoves[0].h+.016,pot.z),false)
 }
 // Solve in counter-local space, then turn the entire workstation to
 // face the windows. Both the ladle and the wrist use that same frame.
 function taste(t,alarm=0,ride){
    station.rotation.y=0
    const {u,v,pause,glance,shaft,here,cup:bowl,lift,recoil,shock}=ladleMotion(t,alarm,ride)
    const X=chefs.elder.x, Z=chefs.elder.z
    const centre=vec(X-warmer.x,warmer.h+.228,Z-warmer.z)
    const lean=lift*(.051-.086*shock)-.047*recoil
    elder.lean(.216+.028*v+.017*Math.cos(1.47*t)+lean,.062-.147*glance,.015+.032*u,
       .281-.129*glance-lift*.136-shock*.144-.303*recoil,
       -.139+.148*u-.236*glance+lift*(.41-(ride?.hx||0)*.238)-.819*recoil,
       -.084*glance+.016*Math.sin(t)+.179*shock-.177*recoil)
    ladle.position.copy(here)
    cup.position.copy(bowl)
    ladle.quaternion.setFromUnitVectors(up,shaft)
    const pos=ladle.position.clone().addScaledVector(shaft,.296).add(vec(X,base,Z))
    gripSpoon(elder,pos,shaft,.399-.072*pause,-.879+.441*pause,-.051+.142*pause)
    support(elder,vec(X+centre.x,warmer.h+.041,Z+centre.z),true)
    station.rotation.y=Math.PI
 }
 const watch=watchBoard(base)
 const states=[chef.right,chef.left,pastryChef.right,pastryChef.left,elder.right,elder.left,chives.right,chives.left].map(hand=>hand.state)
 return {
    hands:marionette.here,shade:handLight(chef),linguini:chef,tools,curls:ringlets(m,chef.face.root),
   pose(t,cue,player,actorState,cooking,broth,fixtures,notices=[],ride,reprimand,mushrooms){
       const lesson=mushrooms?.position
       caps.set(mushrooms)
       const cross=reactionTiming(reprimand)
       const lifting=ride?.kind==='ladle'?ride.motion:null
       const rolling=ride?.kind==='rolling'?ride.motion:null
       const bunch=ride?.kind==='chives'?ride:null
       ;[chef,pastryChef,elder,chives].forEach((actor,i)=>actor.setReaction(i===2&&lifting||i===1&&(rolling||lesson)||i===3&&(bunch||cross)?null:notices[i]))
       spoon.visible=!actorState
       if(actorState)marionette.animate(actorState,t,player,cooking)
       else {
          chef.root.position.set(chefs.cook.x,0,chefs.cook.z)
          chef.root.rotation.y=0;chef.root.updateWorldMatrix(false,true)
          chef.left.shape('grip');chef.right.shape('grip')
          stir(t);chef.play(t,player)
       }
       const alert=broth?.pans[5]?.swim||0
       roll(t,t-(fixtures?.flour??-95),notices[1]?.stop,ride,lesson)
       taste(t,alert,ride)
       const pause=notices[3]?.stop
       const reaction=pause?{...cue,hold:Math.max(cue?.hold||0,pause)}:cue
       herbMotion(planche,chives,tool,t,reaction,bunch,cross)
       const powder=fixtures?.dust||0
       pastryChef.play(t,player,lesson?lessonEyes(lesson,t,worldP(pin),player,powder):rolling?{powder,ingredient:worldP(pin).add(vec(rolling.run,.216*rolling.hold,0)),work:.96,
          joy:rolling.hold*(.712+.114*Math.sin(4.1*t)),surprise:rolling.hold*(.442+.347*rolling.lift),
          talk:rolling.hold*(.182+.167*Math.sin(12.331*t)),blink:rolling.lift>.25?rolling.lift:undefined}
          :{powder,ingredient:worldP(pin),work:.911})
       elder.play(t,player,lifting?{ingredient:worldP(cup).add(vec(0,.173*lifting.lift,0)),work:1,
          surprise:.688*lifting.shock+.277*lifting.lift+.513*lifting.recoil,talk:.734*lifting.shock+.563*lifting.recoil,
          blink:lifting.recoil>.1?lifting.recoil:undefined,joy:.329*lifting.lift*(1-lifting.shock)*(1-lifting.recoil)}:{ingredient:worldP(cup),work:.776})
       if(cross&&player)chives.play(t,player,reprimandEyes(cross,player))
       else if(bunch){
          const {peep,lean,shock,lurch,shake,chew,sneeze}=bunch.motion
          chives.play(t,player,{
             ingredient:vec().copy(player).add(vec(0,.151,0)),work:.93,
             squint:peep*(.318+.612*lean+.552*lurch)*(1-shock),
             talk:peep*(.14+.183*bunch.thrust+.712*shock+lurch*(.369+.261*shake)+.331*chew),
             blink:sneeze>.028?sneeze:undefined,
             surprise:peep*(.213+.751*shock-.18*lurch+.272*chew)})
       }else chives.play(t,player,{ingredient:worldP(tool),work:.908})
       for(const {face} of [chef,pastryChef])face.hair?.step(face.root,t)
       m.crew.move(0,chives,tool)
       m.crew.move(1,pastryChef,pin,caps.knife)
       return states
    },
    update(r,visible=true,hard=false){
       const p=r.pos
       const stationView=visible&&p.x>pass-3.26
       const inHall=r.chef?.x<pass+1.56&&p.x<pass+4.5
       group.visible=(stationView||inHall)&&p.y>11.6&&p.y<24.3&&Math.abs(p.z)<16.5&&p.x<12
       station.visible=planche.visible=pastryChef.root.visible=pin.visible=stationView
       if(group.visible){
          const notices=reactions(r)
          this.pose(r.clock,watch(r,hard),r.pos,r.chef,r.cooking,r.broth,r.interaction?.fixtures,notices,r.interaction?.balance,r.interaction?.reprimand,r.interaction?.mushrooms)
          if(r.cooking)tools.update(r,marionette.here.work)
       }
    }
 }
}
