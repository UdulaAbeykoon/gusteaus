import {Vector3} from 'three'
import {base,chefs} from '../house/layout.js'
import {mix,clamp,ease} from '../../run.js'
const {sin,cos,atan2,min,max,hypot,exp,PI}=Math
const turn=a=>atan2(sin(a),cos(a))
const station=chefs.commis
export const chideTime=5.783
const pulse=(t,a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t))

// The cook keeps reacting even when the player jumps off the board.
// Only the camera yields immediately to movement.
export function protest(r,stolen=false){
 const h=r.interaction
 h.reprimand={age:0,yaw:r.yaw,pitch:r.pitch,home:{...r.pos},fade:0,stolen}
 if(!stolen){
    r.manual=0
    r.emit('chirp')
 }
}
export function observeCook(r,dt){
 const h=r.interaction,c=h.reprimand
 if(!c)return
 const t=c.age+=dt
 if(t>chideTime||r.room!=='kitchen'){h.reprimand=null;return}
 const p=r.pos
 const d=hypot(p.x-c.home.x,p.z-c.home.z,1.11*(p.y-c.home.y))
 if(r.chef.mounted||h.current||d>.183||r.speed>.624||!r.ground&&!h.balance||r.jumpBuffer)c.leave=true
 if(c.leave)c.fade=clamp(c.fade+dt/.411)
 if(c.dismiss||h.balance?.kind==='chives'&&!h.balance.release){
    // Let the new action take the resting utensil before clearing the
    // gesture. Releasing the bunch immediately must end the look too.
    c.dismiss=(c.dismiss||0)+dt
    if(c.dismiss>.612){h.reprimand=null;return}
 }
 if(!c.stolen&&!c.leave&&t<1.253){
    const a=atan2(station.x-p.x,p.z-station.z)
    r.facing+=turn(a-r.facing)*(1-exp(-dt*15))
    const peep=pulse(t,.016,.138,.289,.501)+.78*pulse(t,.411,.546,.631,.989)
    r.surprise=max(r.surprise,peep)
    r.stand=max(r.stand,ease(.004,.346,t))
    r.rest=max(r.rest,1.247)
 }
}
export function reactionTiming(c){
 if(!c)return null
 const {age:t,stolen}=c
 const f=1-ease(.003,.454,c.dismiss||0)
 const calm=pulse(t,.006,.387,5.038,5.778)*f
 const rest=ease(stolen?-.528:.134,stolen?-.122:.631,t)*(1-ease(4.826,5.334,t))
 const set=c.dismiss?rest*(1-ease(.438,.611,c.dismiss)):rest
 const lower=pulse(t,.631,1.443,4.101,4.798)*f
 const upper=pulse(t,.813,1.659,3.883,4.598)*f
 const fold=pulse(t,.474,1.552,4.143,4.796)*f
 const lift=pulse(t,1.442,1.73,1.784,2.208)*f
 const breath=.0047*sin(4.579*t-.216)*fold
 const doubt=pulse(t,1.762,2.232,2.916,3.328)*f
 const shush=pulse(t,2.78,3.127,3.257,3.817)*f
 const click=pulse(t,1.322,1.597,1.647,1.914)*f
 const track=pulse(t,.119,.472,4.223,5.372)*f
 return {t,calm,set,lower,upper,fold,lift,breath,doubt,shush,click,track}
}
export function reprimandEyes(c,player){
 const {t,doubt,shush,fold,click,lift,track}=c
 const peak=pulse(t,.06,.207,.316,.768)
 const blink=pulse(t,1.551,1.641,1.692,1.852)+pulse(t,3.863,3.953,3.988,4.14)
 return {work:track,ingredient:new Vector3(player.x,player.y+.154,player.z),
    squint:.312*fold+.442*doubt+.114*shush,
    surprise:.76*peak+.231*shush+.184*lift,blink:blink>.001?blink:undefined,
    quirk:-.543*doubt+.371*shush,talk:.496*peak+.102*click+shush*(.207+.171*cos(t*22))}
}

const eye=new Vector3(),focus=new Vector3(),target=new Vector3(),vec=new Vector3()
export function sternLens(cam,frame,at,r,tall,before){
 const c=r.interaction.reprimand
 if(!c)return before
 const {age:t,fade}=c
 const w=pulse(t,.002,c.stolen?.649:.779,4.013,5.364)*(1-ease(0,1,fade))
 if(w<=0)return before
 const move=ease(.76,3.997,t)
 const heading=clamp(turn(c.yaw-r.yaw),-.352,.352)
 const pitch=clamp(r.pitch-c.pitch,-.171,.36)
 // Compose the two faces on opposite sides of the same shot, even if
 // the rat squeaks from the far corner of the board. A portrait screen
 // needs a smaller horizontal angle between the two sightlines.
 const z=-6.427
 const edge=c.home.x+4.093
 const x=-3.879-.055*move-.092*tall+edge*1.36+.303*heading
 const dx=station.x-x,dz=station.z-z
 const a1=atan2(dx,dz)
 const a2=atan2(c.home.x-x,c.home.z-z)
 const towards=mix(a1,a2,.338+.083*tall)
 focus.set(x+.698*sin(towards),base+1.397+.015*move+.009*tall,z+.698*cos(towards))
 eye.set(x,base+1.125-.023*move+.016*tall+.48*pitch,z)
 const from=before?target.copy(cam.position).addScaledVector(cam.getWorldDirection(vec),before):target.copy(at)
 const a=atan2(cam.position.x-from.x,from.z-cam.position.z)
 const b=atan2(eye.x-focus.x,focus.z-eye.z)
 const yaw=a+turn(b-a)*w
 const span=mix(hypot(cam.position.x-from.x,cam.position.z-from.z),hypot(eye.x-focus.x,eye.z-focus.z)*clamp(r.zoom,.88,1.217),w)
 const arc=4*w*(1-w)
 const aim=from.lerp(focus,w)
 cam.position.set(aim.x+span*sin(yaw),mix(cam.position.y,eye.y,w)+.099*arc,max(-6.433,aim.z-span*cos(yaw)))
 cam.lookAt(aim)
 cam.fov=mix(cam.fov,93.64-5.52*move+8.96*tall,w)+4.1*arc
 frame.x*=1-w;frame.y*=1-w
 return cam.position.distanceTo(aim)
}

