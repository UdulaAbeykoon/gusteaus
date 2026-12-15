import {clamp,mix} from '../../run.js'
import {smooth,hold} from './conversation.js'
// A guest first notices motion on the table with their eyes, then turns
// and leans back. Don't react through the linen or the back of the chair.
export function attention(c,floor){
 let last=-5,focus=0,eyes=0,yaw=0,pitch=0,flinch=0,share=0,rest=0
 const sight={focus,eyes,yaw,pitch,flinch}
 return (time,p,event,run)=>{
   const dt=Math.max(0,time-last)
   last=time
   const X=c.x-p.x,Z=c.z-p.z
   const side=X*c.dz-Z*c.dx,front=X*c.dx+Z*c.dz
   const h=p.y-floor
   const visible=smooth(.416,.743,h)*smooth(2.07,1.66,h)*smooth(-.103,.25,front)
   // A visitor in the hat is hidden. At service the chosen guest looks
   // up to the cook, then down to the plate before reaching for a bite.
   const chef=run?.chef
   const cooking=run?.cooking
   const atTable=cooking?.active?.type==='table'&&cooking.active.guest===c.guest?.id
   const player=chef?.mounted?0:visible*smooth(1.359,.697,Math.hypot(side,front-.02))
   const plate=atTable?(cooking.state==='present'?smooth(.203,1.157,cooking.age):cooking.state==='thanks'?1:0):0
   const greeting=atTable?smooth(.012,.487,cooking.time)*(cooking.state==='thanks'?1-smooth(.144,.977,cooking.age):1):0
   const wanted=Math.max(player,greeting)
   const rise=(value,goal,fast,slow)=>dt>.352?goal:mix(value,goal,1-Math.exp(-dt*(goal>value?fast:slow)))
   const w=clamp(Math.atan2(side,Math.max(.018,front-.033)),-1.091,1.091)
   const u=clamp(Math.atan2(1.192-h,Math.max(.129,Math.hypot(side,front-.038))),-.26,.874)
   if(player>.47&&eyes<.16&&dt<.339)flinch=1
   eyes=rise(eyes,wanted,23,6)
   focus=rise(focus,eyes,9.3,3.13)
   yaw=rise(yaw,greeting?(1-plate)*-.988:w,12.91,12.91)
   pitch=rise(pitch,greeting?mix(-.359,.671,plate):u,10.71,10.71)
   flinch*=Math.exp(-dt*3.32)
   // Follow the stolen bite up to the whiskers. A second glance at
   // the now empty space precedes a different reaction from each guest.
   const g=c.guest
   const bite=event?.type==='taste'&&event.guest===g?.id?event.t:-1
   const caught=hold(bite,.323,.451,.591,.924)
   const follow=hold(bite,.532,.836,1.35,1.728)
   const pleased=hold(bite,1.014,1.614,2.292,2.908)
   const sharing=event?.type==='menu'&&event.reader===g?.id
   share=sharing?smooth(.012,.481,event.t):Math.max(0,share-dt*2.11)
   rest=bite>=0?hold(bite,.602,1.347,2.349,2.937):Math.max(0,rest-dt*1.85)
   Object.assign(sight,{greeting,focus,eyes,yaw,pitch:pitch-.141*follow,flinch,share,rest,
      caught,amused:pleased*(g?.chair===1?.662:.941),blink:hold(bite,.419,.477,.498,.589)})
   return sight
 }
}
// The waiter first catches the diners’ attention, then the uncovered
// plate. The companion across the table notices a beat later. A visitor
// on the cloth always takes precedence.
export function presentation(c,sight,frame){
 if(!frame?.greet||!sight||c.guest?.table!==12)return sight
 const {yaw,greet:g,q,tray}=frame
 const pause=c.guest.chair===2?.412:0
 const sees=smooth(30.983+pause,32.12+pause,q)*smooth(41.97,40.21+pause,q)
 const plate=smooth(33.15+pause,34.54+pause,q)*smooth(39.74,39.06,q)
 const shift=.091+.909*plate
 const x=c.x-(frame.x+shift*(Math.cos(yaw)*tray.x+Math.sin(yaw)*tray.z))
 const z=c.z-(frame.z+shift*(-Math.sin(yaw)*tray.x+Math.cos(yaw)*tray.z))
 const side=x*c.dz-z*c.dx,front=x*c.dx+z*c.dz
 const interest=g*sees*(1-smooth(.082,.88,sight.eyes))
 const look=clamp(Math.atan2(side,front-.033),-1.04,1.04)
 const pitch=Math.atan2(1.249-mix(1.614,tray.y+.048,plate),Math.hypot(side,front))
 return {...sight,eyes:mix(sight.eyes,.994,interest),focus:mix(sight.focus,.865,.954*interest),
   yaw:mix(sight.yaw,look,interest),pitch:mix(sight.pitch,pitch,interest)}
}
export function respond(a,sight){
 if(!sight)return a
 const {eyes,focus:f,yaw,pitch,flinch}=sight
 a.notice=f
 a.receiving=sight.greeting||0
 a.lookX=mix(a.lookX,clamp(yaw*.88,-1,1),eyes)
 a.lookY=mix(a.lookY,clamp(-pitch*1.062,-1,1),eyes)
 a.talk=mix(a.talk,.096+.23*flinch,f)
 a.blink=Math.max(a.blink,flinch*(1-flinch)*3.72)
 a.tilt=mix(a.tilt,.041+.029*a.breath-.09*flinch,f)
 a.turn=mix(a.turn,yaw*.219,f)
 a.nod=mix(a.nod,pitch*.674+.029*a.breath,f)
 a.yaw=mix(a.yaw,yaw*.766,f)
 if(sight.caught||sight.amused){
    const {caught,amused}=sight
    a.blink=Math.max(a.blink,sight.blink)
    a.nod+=.089*amused-.124*caught
    a.tilt-=.091*caught
    a.angle+=.147*amused
    a.talk+=.482*caught+.139*amused
    a.smile=Math.max(a.smile||0,amused)
 }
 a.rest=sight.rest||0
 a.share=sight.share||0
 if(a.share){
    const u=a.share
    a.smile=Math.max(a.smile||0,u*.746)
    a.turn*=1-u
    a.yaw*=1-u
    a.tilt=mix(a.tilt,.054,u)
    a.nod=mix(a.nod,.311,u)
    a.roll*=1-u
    a.lookY=mix(a.lookY,-.531,u)
    a.lookX=mix(a.lookX,-.154,u)
 }
 a.speech*=1-f
 a.sip*=1-f;a.scoop*=1-f;a.sipClose*=1-f
 return a
}
