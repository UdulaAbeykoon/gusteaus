import * as T from 'three'
import {agaric} from './agaric.js'
import {dialLens} from './regulator.js'
import {fruitLook} from './basket.js'
import {bottleLook} from './push.js'
import {liftedRounds} from './round.js'
import {arcAt,pieceRadius} from './provisions.js'
import {crumbSurface} from './mouthful.js'
import {produce} from './market.js'
import {flavours} from './stations.js'
import {base} from '../house/layout.js'
import {ease,clamp,mix} from '../../run.js'
const {cos,sin,min,max,PI,abs,hypot,atan2}=Math
const angle=t=>atan2(sin(t),cos(t))
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
// Keep the player's free-look direction, without taking a shortcut
// through their head or around the back of the plate on a camera drag.
export function kitchenLook(aim,r,portrait,wide,dt){
 const I=r.interaction,c=I?.current
 if(!I||r.manual>0||r.chef.mounted||I.balance&&!I.balance.release)return
 const p=r.pos
 if(I.cupView){
    // Look over the near lip when the pot would hide the little cook.
    const w=ease(0,1,I.cupView)
    aim.tilt=mix(aim.tilt,max(aim.tilt,.521-r.pitch),w)
 }
 if(c?.type==='taste'){
    const t=c.t
    const w=c.collect?ease(.012,.518,t)*(1-ease(.712,c.duration,t)):ease(.012,.618,t)*(1-ease(1.271,1.881,t))
    const toward=c.angle+PI
    const side=angle(toward-r.yaw)>0?-1:1
    // Keep the nearer shoulder of the fruit in view as the rat takes a
    // bite, then ease up to eye level. Respect a manual camera override.
    const fresh=c.sourceKey&&c.peek==null
    const y=fresh?ease(.411,1.063,t):ease(.206,.91,t)
    const shoulder=fresh?1.739-.889*y:.464+.262*ease(.35,1.23,t)
    const target=c.peek??toward+side*shoulder
    const point=fresh?min(.116,hypot(c.x-p.x,c.z-p.z))*(.719-.357*y):.036
    const tilt=fresh?.816-.607*y:c.oven?.514-.34*y:.413-.32*y
    aim.angle+=angle(target-aim.angle-r.yaw)*w
    aim.tilt=mix(aim.tilt,tilt-r.pitch,w)
    aim.boom=mix(aim.boom,(fresh?.566+.043*y:.787-.169*y)+.148*portrait,w)
    aim.extra=mix(aim.extra,-4.4,w)
    aim.x=mix(aim.x,sin(c.angle)*point,w)
    aim.z=mix(aim.z,-cos(c.angle)*point,w)
    aim.y=mix(aim.y,fresh?-.049+.037*y:.018-.029*y,w)
    aim.focus=mix(aim.focus,.883,w)
 }else if(c?.type==='puff'){
    const {t,exhale,angle:a}=c
    const w=ease(.016,.439,t)*(1-ease(c.duration-.437,c.duration,t))
    const side=angle(a-r.yaw)>.032?1:-1
    const follow=ease(exhale-.014,exhale+.287,t)
    const target=a-side*(1.557+.199*ease(.449,.866,t)-.544*follow)
    const reach=min(.213,hypot(c.x-p.x,c.z-p.z))
    aim.angle+=angle(target-aim.angle-r.yaw)*w
    aim.tilt=mix(aim.tilt,.327-.124*(c.react?.rear||0)+.093*follow-r.pitch,w)
    aim.boom=mix(aim.boom,.593+.204*portrait+.211*follow,w)
    aim.extra=mix(aim.extra,-3.963,w)
    aim.x=mix(aim.x,reach*.436*sin(a)+.064*follow*sin(r.facing),w)
    aim.z=mix(aim.z,-reach*.436*cos(a)-.064*follow*cos(r.facing),w)
    aim.y=mix(aim.y,-.039+.032*(c.react?.rear||0),w)
 }else if(c?.type==='pitch'){
    const {t,site}=c
    const w=ease(.002,.372,t)*(1-ease(1.049,c.duration,t))
    const side=angle(c.angle-r.yaw)>.013?-1:1
    aim.angle+=angle(c.angle-1.157*side-aim.angle-r.yaw)*w
    const follow=ease(.396,.929,t)
    aim.tilt=mix(aim.tilt,.383+.371*follow-r.pitch,w)
    const k=(.316+.471*follow)*w
    aim.x+=(site.x-p.x)*k;aim.z+=(site.z-p.z)*k
    aim.boom*=1+w*(.116+.407*portrait-.369*follow)
    aim.y+=w*(.057-.144*follow+(.431+.494*follow)*(base+site.y-p.y))
 }else if(I.focus?.plant){
    bottleLook(aim,r,I.focus,portrait)
 }else if(I.focus?.basket){
    fruitLook(aim,r,I.focus,portrait)
 }else if(I.focus?.item){
    const {age:t,angle:a,item}=I.focus
    const dx=item.b.x-p.x,dz=item.b.z-p.z
    const side=angle(a-r.yaw)>.013?-1:1
    const turn=angle(a-.947*side-r.yaw)
    const w=ease(.002,max(.371,.226*abs(turn)),t)*(1-ease(.869,1.344,t))
    aim.angle+=angle(turn-aim.angle)*w
    aim.tilt=mix(aim.tilt,.487-r.pitch,w)
    aim.x+=dx*.429*w;aim.z+=dz*.429*w
    aim.boom*=1+w*(.201+.321*portrait)
    aim.y-=.054*w
 }
 // Identify the live shot so the rig can ease out if the action is
 // interrupted before its own closing animation gets to play.
 if(c?.type==='taste'||c?.type==='pitch'||c?.type==='puff')return c
 if(I.focus?.item||I.focus?.plant||I.focus?.basket)return I.focus
 if(I.cupView)return I
}
// Give the rat a view into the open appliance over the handle.
// Orbit from the live boom direction, so opening a drawer while perched
// on the worktop does not pass through the edge of the table.
const here=V(),aimed=V(),lens=V()
function drawerLens(cam,frame,target,r,tall){
 const I=r.interaction,f=I.drawerView
 if(!f)return 0
 const {site:s}=f
 const w=ease(0,1,f.weight)
 const {x,y,z,u,v}=s
 const p=r.pos,c=I.current
 const left=(p.x-x)*v-(p.z-z)*u
 const load=f.load||0,rest=c?.type==='nap'?c.rest:0
 const face=c?.jar?ease(.089,.783,c.t)*(1-ease(1.257,1.918,c.t)):0
 const shoulder=f.shoulder??1
 const turn=atan2(u,v)+(.328+.413*load+.091*face+(.559-.381*(c?.peek||0))*rest)*shoulder
 const tiltTo=1.063-.311*f.high*(1-load)-.475*face+.188*load-.281*rest-.133*rest*(c?.peek||0)
 const goal=(.671-.106*face-.098*load-.318*rest+tall*(.201-.113*rest))*clamp(r.zoom,.82,1.34)
 aimed.set(p.x-.024*u,Math.max(base+y+.066,p.y)+.056+.024*face,p.z-.024*v)
 aimed.x-=.173*left*v;aimed.z+=.173*left*u
 aimed.y-=.049*load
 if(rest)aimed.lerp(here.set(p.x+.094*u-.025*c.side*v,p.y+.053+.059*c.peek,p.z+.094*v+.025*c.side*u),rest)
 if(c?.jar)aimed.lerp(here.set(c.x,base+c.y+.06,c.z),.346*(1-face))
 const theta=atan2(cam.position.x-target.x,cam.position.z-target.z)
 lens.copy(cam.position).sub(target)
 const tilt=atan2(lens.y,hypot(lens.x,lens.z))
 const reach=mix(lens.length(),goal,w)
 const dir=theta+angle(turn-theta)*w,pitch=mix(tilt,tiltTo,w)
 here.copy(target).lerp(aimed,w)
 lens.set(sin(dir)*cos(pitch),sin(pitch),cos(dir)*cos(pitch))
 cam.position.copy(here).addScaledVector(lens,reach)
 cam.lookAt(here)
 cam.fov=mix(cam.fov,46.273+tall*10.147,w)
 frame.x*=1-w;frame.y*=1-w
 return reach
}
function washLens(cam,frame,target,r,tall,f){
 const {age,leave,shower:c}=f
 const w=ease(0,.569,age)*(1-ease(0,.368,leave))
 if(f.from&&age<.569&&!leave){
    cam.position.copy(f.from.eye);cam.fov=f.from.field;target=f.from.at
 }
 if(!w)return 0
 const side=c.hot?1:-1,flight=c.t-(c.flew??-20)
 const offset=max(ease(.143,.427,c.blow),1-ease(.119,.739,flight))
 const flying=ease(0,.206,flight)*(1-ease(.317,.814,flight))
 const forward=.033+.052*offset+.089*flying
 aimed.set(r.pos.x+forward*sin(c.angle),r.pos.y+.131+.014*flying,r.pos.z-forward*cos(c.angle))
 here.copy(target).lerp(aimed,w)
 lens.copy(cam.position).sub(target)
 const theta=atan2(lens.x,lens.z),tilt=atan2(lens.y,hypot(lens.x,lens.z))
 const facing=clamp(PI-c.angle+side*(1.093+.164*offset),-1.181,1.181)
 const turn=theta+angle(facing-theta)*w
 const pitch=mix(tilt,.193+.072*c.bath+.097*(1-c.sink.k),w)
 const goal=(.471+.047*offset+.109*flying+tall*(.117+.143*offset))*clamp(r.zoom,.83,1.39)
 const reach=mix(lens.length(),goal,w)
 lens.set(sin(turn)*cos(pitch),sin(pitch),cos(turn)*cos(pitch))
 cam.position.copy(here).addScaledVector(lens,reach)
 cam.lookAt(here);cam.fov=mix(cam.fov,42.44+tall*11.371,w)
 frame.x*=1-w;frame.y*=1-w
 return reach
}
function lessonLens(cam,frame,target,r,tall,m){
 const {weight:w,t,finish}=m
 const f=finish?t-finish:-1
 const showBoard=.671*ease(.948,2.081,f)
 const inClose=ease(.817,1.976,t)*(1-ease(.219,1.013,f))+showBoard
 const close=ease(.842,2.219,t)*(1-ease(.314,1.079,f))+showBoard
 // On a narrow screen, start in profile so the two faces line up.
 // Swing around the board as the cook takes the second step.
 const profile=tall*(1-ease(.684,1.752,t))
 const sweep=(.287+tall*.045)*(1-ease(.343,1.433,t))
 aimed.set(1.897-sweep+.022*close+tall*(.029+.012*close),base+1.246-.226*close-.029*showBoard,2.921+.145*close+.063*showBoard)
 if(profile){
    aimed.x=mix(aimed.x,1.733+.098*ease(.529,1.137,t),profile)
    aimed.y=mix(aimed.y,base+1.204,profile)
    aimed.z=mix(aimed.z,2.996,profile)
 }
 here.copy(target).lerp(aimed,w)
 lens.set(-.323+.142*close+tall*(.132-.082*close),.172+.107*close+.058*tall*close+.086*showBoard,.779-.377*inClose)
 if(profile){
    lens.x=mix(lens.x,.742,profile)
    lens.y=mix(lens.y,.126,profile)
    lens.z=mix(lens.z,.632,profile)
 }
 lens.multiplyScalar((1+tall*.346)*clamp(r.zoom,.861+.098*tall,1.243))
 const dist=lens.length()
 lens.add(aimed)
 cam.position.lerp(lens,w)
 cam.lookAt(here)
 cam.fov=mix(cam.fov,53.1-13.25*close+8.41*tall-10.755*profile,w)
 frame.x*=1-w;frame.y*=1-w
 return mix(cam.position.distanceTo(here),dist,w)
}
export function equipmentLens(cam,frame,target,r,tall){
 const lesson=r.interaction?.mushrooms
 if(lesson?.weight>0&&!r.chef.mounted&&r.room==='kitchen')return lessonLens(cam,frame,target,r,tall,lesson)
 const c=r.interaction?.current
 if(c?.type==='dial')return dialLens(cam,frame,target,r,tall,c)
 const f=r.interaction?.focus
 if(f?.shower)return washLens(cam,frame,target,r,tall,f)
 if(!f?.part)return drawerLens(cam,frame,target,r,tall)
 const {part:{site},age,leave,from}=f
 const {x,y,z,type,sink}=site
 const tap=type==='tap',oven=type==='oven'
 const u=site.u||0,v=tap?1:site.v
 const a=tap?(sink.k===1?1.163:.773):oven?.315:.346
 const side=tap?(site.hot?1:-1):Math.sign((from.x-x)*v-(from.z-z)*u)||1
 const top=from.y>base+y+.232
 const w=ease(.014,tap?.498:.713,age)*(1-ease(0,.371,leave))
 if(!w)return 0
 const dep=oven?.311:.208
 aimed.set(x+u*dep,base+y+(oven?.077:top?.221:.037),z+v*dep)
 if(tap){
    const away=ease(.54,1.167,age)
    const grip=1-away
    aimed.set(mix(sink.x,x,.272+.509*grip),base+.971+.118*sink.k,sink.spout+.021-.077*grip)
 }
 else if(oven||!top){
    const lateral=clamp(v*(from.x-x)-u*(from.z-z),-.25,.25)
    aimed.x+=.32*lateral*v;aimed.z-=.32*lateral*u
 }
 lens.copy(cam.position).sub(target)
 const len=lens.length()
 const theta=atan2(lens.x,lens.z),tilt=atan2(lens.y,hypot(lens.x,lens.z))
 const turn=theta+angle(atan2(u,v)+side*a-theta)*w
 const tiltTo=tap?(sink.k===1?.193:.32):oven?.326:top?.986:1.146
 const pitch=mix(tilt,tiltTo,w)
 const goal=tap?.475+.113*sink.k+.112*ease(.54,1.167,age):oven?1.216:top?.947:.872
 const reach=mix(len,(goal+tall*(tap?.144:oven?.347:.292))*clamp(r.zoom,.83,1.47),w)
 here.copy(target).lerp(aimed,w)
 lens.set(sin(turn)*cos(pitch),sin(pitch),cos(turn)*cos(pitch))
 cam.position.copy(here).addScaledVector(lens,reach)
 cam.lookAt(here)
 cam.fov=mix(cam.fov,(oven?43.5:tap?43.3:46.2)+tall*12.1,w)
 if(tap){
    const bookmark=f.scene??={eye:V(),at:V()}
    bookmark.eye.copy(cam.position);bookmark.at.copy(here);bookmark.field=cam.fov
 }
 frame.x*=1-w;frame.y*=1-w
 return mix(cam.position.distanceTo(r.pos),reach+(oven?.208:-.012),w)
}
export function tasting(parent,m,market,glaze){
 const root=new T.Group()
 root.name='Une bouchée';parent.add(root)
 const lifted=liftedRounds(root,glaze)
 const dry=crumbSurface(m,false),wet=crumbSurface(m,true)
 const nibble=new T.Mesh(produce(1,2),market)
 nibble.castShadow=nibble.receiveShadow=true
 const bits=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),m.light(new T.MeshStandardMaterial({roughness:.386})),21)
 bits.frustumCulled=false
 const dummy=new T.Object3D()
 nibble.name='Morceau'
 root.add(nibble,bits)
 let head=null,left=null,right=null
 const jaw=V(),a=V(),b=V(),where=V(),q=new T.Quaternion()
 const start=V(),spin=new T.Quaternion(),Z=V(0,0,1),Y=V(0,1,0)
 const settle=new T.Quaternion()
 let released=null
 return (r,pip,bite)=>{
    const {current:c,flight:f,provision:held}=r.interaction
    const taste=c?.type==='taste'&&c.t>.341&&c.t<1.525
    const pocket=held&&(r.room==='kitchen'||r.room==='dining')
    const piece=!!(pocket||f||taste&&(c.collect||c.fromMouth))
    root.visible=!!(f||pip.root.visible&&(taste||pocket&&!r.broth.dive))
    if(!root.visible)return
    if(!head){
       head=pip.root.getObjectByName('Head')
       left=pip.root.getObjectByName('FrontPawL')
       right=pip.root.getObjectByName('FrontPawR')
    }
    lifted()
    if(piece){
       const id=f?.food??held?.food??c.food
       const taking=taste&&c.collect,eating=taste&&c.fromMouth
       const t=c?.t||0
       const round=f?.round||held?.round||c?.round
       const size=round?.r??pieceRadius
       const radius=size*(taking?ease(.341,.416,t):eating?
          (1-.359*ease(.831,.928,t))*(1-.563*ease(1.061,1.142,t))*(1-ease(1.242,1.346,t)):1)
       const scale=radius/flavours[id].r
       const cap=f?.cap??held?.cap??c?.cap
       nibble.geometry=cap!==undefined?agaric(cap,cap+1):produce(id,2)
       nibble.material=market
       nibble.visible=radius>.0001
       if(round)nibble.scale.set(round.width,round.scale,round.scale).multiplyScalar(radius/size)
       else nibble.scale.set(.0071*6/flavours[id].length*radius/pieceRadius,scale,scale)
       // Pivot at the teeth. A turn or a landing swings the lower
       // edge without breaking contact between the peel and incisors.
       head.localToWorld(jaw.set(0,-.212,-.427))
       head.getWorldQuaternion(q)
       const flutter=.074*sin(10.7*r.clock)+.134*clamp(r.speed/2.71)*cos(29*r.clock)
       const tilt=.503+flutter+.379*clamp(r.speed)+.167*clamp(-r.vel.y)
       nibble.quaternion.copy(q)
       nibble.rotateY(1.561)
       nibble.rotateZ(tilt)
       where.set(0,-(cap===undefined?.932:.638)*radius,0).applyQuaternion(nibble.quaternion).add(jaw)
       nibble.position.copy(where)
       if(taking&&round&&bite){
          // Keep the same grip for tasting and carrying. Ease the cut
          // over to the incisors as the forepaws release it.
          const palms=1-ease(.614,.762,t)
          nibble.position.lerp(bite.position,palms)
          nibble.quaternion.slerp(bite.orientation,palms)
       }else if(taking){
          left.getWorldPosition(a);right.getWorldPosition(b)
          nibble.position.set(c.x,c.y+base+.006,c.z)
          nibble.position.lerp(a.lerp(b,.5),ease(.341,.569,t))
          nibble.position.lerp(where,ease(.369,.759,t))
       }
       if(f){
          if(f!==released){
             released=f
             start.copy(f.age<.073&&r.chef.mounted===f.fromHat&&where.distanceTo(f.source)<.321?where:f.source)
             spin.copy(nibble.quaternion)
             settle.setFromAxisAngle(Y,atan2(f.x,f.z))
             settle.multiply(q.setFromAxisAngle(Z,PI*.5))
          }
          const age=f.age/f.duration
          nibble.position.copy(arcAt(f,start))
          nibble.quaternion.copy(spin).slerp(settle,age)
          nibble.rotateX(age*2*PI)
          nibble.rotateZ(.351*sin(age*PI))
       }
       if(taking&&!c.taken&&(c.side||round||cap!==undefined))nibble.visible=false
       const plate=f?.plate||held?.plate||eating&&c.plate
       if(plate)lifted(plate,nibble,taking?ease(.412,.554,t):1,radius/pieceRadius)
       bits.visible=!!(eating&&t>=.863)
       if(!bits.visible)return
    }
    const t=c.t,food=flavours[c.food]
    const crumb=c.crumb
    if(!piece){
       if(!bite){root.visible=false;return}
       nibble.geometry=bite.geo
       nibble.material=bite.finish==='market'?market:bite.finish==='wet'?wet:dry
       nibble.visible=bite.scale.y>.0001&&(c.cap===undefined&&!c.round||c.taken)
       nibble.position.copy(bite.position)
       nibble.scale.copy(bite.scale)
       nibble.quaternion.copy(bite.orientation)
       jaw.copy(bite.point)
       bits.visible=t>=.863
       if(!bits.visible)return
    }
    bits.material.color.setHex(crumb?.color??food.flesh)
    for(let i=0;i<bits.count;i++){
       const dt=t-.827-.233*(i%3)-.042*sin(i*32.641)
       const u=i*2.398+24,v=.071+.013*(i%6)
       const size=dt<0?0:(.0006+.00147*abs(sin(24.4*u)))*(1-ease(.166,.248,dt))
       dummy.position.copy(jaw).add(V(sin(u)*v*dt,.112*dt-3.744*dt*dt-.008,cos(u)*v*dt))
       dummy.rotation.set(u,dt*14.,14.*dt)
       dummy.scale.set(size*1.291,size*.747,size);dummy.updateMatrix();bits.setMatrixAt(i,dummy.matrix)
    }
    bits.instanceMatrix.needsUpdate=true
 }
}
