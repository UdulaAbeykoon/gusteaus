import {visit} from './visit.js'
import {base,pass} from '../house/layout.js'
import {clamp,mix,ease} from '../../run.js'
import {startCook,rendezvous,diff,cookBounds,furniture,serviceTraffic,landing,walkAround,relativeTo,walkerToRoom} from './serviceFloor.js'
const {cos,sin,hypot,atan2,max,min,exp,abs,PI}=Math
export const entryTime=2.43,leaveTime=1.623
export const landingPitch=y=>y<base+.467?-.153:-.102
export const signed=(x,z)=>atan2(x,z)
// The ear and camera enter the crown together.
export const inLining=(q,fade=0)=>ease(.143,.899,q.cutaway)*(1-ease(.07,.863,q.look))*(1-ease(.006,.146,fade))
export function timing(q){
 const enter=q.mode==='lift',out=q.mode==='lower',t=q.age
 const raised=q.inControl||out?q.look:0
 const free=1-(q.visit?.free||0)
 // The raised palm pauses while the rat jumps to the curls. The second
 // hand takes the brim, making enough room to slide underneath it.
 return {
    reach:enter?ease(.01,.318,t)*(1-ease(1.603,2.347,t)):out?ease(0,.487,t)*(1-ease(1.028,1.613,t)):0,
    hand:enter?ease(.66,1.363,t):out?1-ease(.646,.951,t):0,
    touch:enter?free*ease(.534,1.139,t)*(1-ease(2.076,2.41,t)):max(out?ease(0,.264,t)*(1-ease(.919,1.464,t)):0,ease(.029,.516,raised)),
    open:enter?free*ease(1.07,1.48,t)*(1-ease(1.781,2.164,t)):max(out?ease(.228,.523,t)*(1-ease(.618,.983,t)):0,ease(.418,1,raised)),
    cap:enter?ease(1.847,2.223,t):out?1-ease(.221,.396,t):Number(q.mode==='cook')
 }
}

function begin(r,q,mode){
 if(r.interaction?.balance)r.interaction.interrupt(true)
 q.mode=mode;q.age=0;q.action=q.visit=null
 q.source={...r.pos};q.entryYaw=r.yaw;q.entryPitch=r.pitch;q.zoom=r.zoom
 q.stride=0;q.speed=q.vx=q.vz=q.spin=0
 q.inside=false;q.pull=0
 if(mode==='lift')q.cutaway=0
 q.exitLook=q.look=mode==='lower'?q.look:0
 if(!q.exitLook)q.peekDelta=0
 r.vel.x=r.vel.y=r.vel.z=0
 r.speed=r.pace=r.turn=r.moving=r.landing=r.rest=r.fallTime=0
 r.taste=r.sniff=r.look=r.bend=r.wash=r.savour=r.inhale=r.surprise=r.atDish=r.smellAge=0
 r.opening=r.atWindow=r.trolleyView=r.jumpBuffer=r.noseTurn=0
 r.ground=true;r.stand=1;r.walling=false;r.wall=null;r.diving=r.sliding=false
 r.rope=null;r.rail=null;r.atTray=r.onPass=false;r.manual=0;r.supportBlock=null
}
export class Tandem{
 constructor(map){
   this.traffic=serviceTraffic()
   this.map=map;this.solids=[...furniture(map),...this.traffic.lanes]
   this.place=cookBounds(map)
   this.reset()
 }
 reset(){
   Object.assign(this,startCook,{mode:'rat',visit:null,vx:0,vz:0,spin:0,speed:0,look:0,peekDelta:0,stride:0,age:0,side:1,action:null,held:false,inside:false,cutaway:0,pull:0})
   this.place(this)
 }
 dismount(){
   this.mode='rat'
   this.vx=this.vz=this.spin=this.speed=this.look=this.age=this.stride=0
   this.held=false;this.action=this.visit=null;this.inside=false;this.cutaway=this.pull=0
   this.place(this)
 }
 toggleInside(r){
   if(!this.inControl||r.cooking.active||r.cooking.following)return false
   this.inside=!this.inside
   r.emit('rustle',this.inside)
   return true
 }
 // Keep the lens choice between stations. A lifted toque, close
 // preparation shot, or handoff always has its own framing.
 hatView(r,dt,input){
   // Keep the walking camera's offset during cooking. The work camera
   // can then move directly from the hat to the hands, in both directions.
   const on=this.inside&&this.inControl&&!r.cooking.following
   this.cutaway=clamp(this.cutaway+dt*(on?1.994:-2.253))
   const take=on&&!r.cooking.active&&input?.hand
   const tight=take?input.hand*(.44+.56*min(1,hypot(input.x,input.z))):0
   this.pull=mix(this.pull,tight,1-exp(-dt*(take?16.3:10.7)))
   if(!take&&abs(this.pull)<.0001)this.pull=0
 }
 get mounted(){return this.mode!=='rat'}
 get inControl(){return this.mode==='cook'}
 gap(p){return hypot(this.x-p.x,this.z-p.z)}
 near(r){
    const p=r.pos
    if(this.mounted||r.ride||r.rope||p.y>=base+2.361||this.gap(p)>=1.469)return false
    if(r.room!=='kitchen'&&r.room!=='dining'||['dial','lesson'].includes(r.interaction.current?.type))return false
    return (p.x-pass)*(this.x-pass)>=0||max(abs(p.z),abs(this.z))<.927
 }
 greet(r){
    if(this.mounted||['dial','lesson'].includes(r.interaction.current?.type))return false
    if(this.near(r))return this.board(r)
    // Meet the cook at a safe nearby landing after a visit outside.
    let pos=this.gap(rendezvous)<1?rendezvous:landing(r,this)
    if(!pos)return false
    const angle=atan2(this.x-pos.x,pos.z-this.z)
    r.reset({...pos,yaw:angle,pitch:pos.y<base+.531?-.684:-.391,facing:angle},true)
    r.emit('warp','linguini')
    return true
 }
 board(r){
   if(this.mode==='cook'){
      r.cooking.endFollow(r)
      const pos=landing(r,this)
      if(!pos)return false
      r.cooking.cancel()
      this.exit=pos
      begin(r,this,'lower')
      this.side=r.cooking.carry?1:relativeTo(this,pos).x<0?-1:1
      r.emit('hat','leave')
      return true
   }
   if(!this.near(r))return false
   begin(r,this,'lift')
   // Choose the hand on the approach side; the free hand lifts the cap.
   const {x}=relativeTo(this,r.pos)
   this.side=r.cooking.carry?1:x<0?-1:1
   this.origin=this.a
   this.target=atan2(r.pos.x-this.x,r.pos.z-this.z)-this.side*(r.cooking.carry?1.126:.349)
   r.emit('hat','enter')
   return true
 }
 integrate(r,dt,input){
    this.age+=dt
    if(!this.mounted)return false
    r.jumpBuffer=0;r.ground=true
    r.manual=max(0,r.manual-dt)
    const p=r.pos
    if(!this.inControl){
       visit(this,r,dt,input)
       const entry=this.mode==='lift',age=this.age
       const u=entry?ease(.063,1.64,age):ease(.441,1.374,age)
       if(entry)this.a=this.origin+diff(this.target,this.origin)*ease(0,.362,age)
       if(!entry)this.look=this.exitLook*(1-ease(.519,.899,age))
       const source=entry?this.source:this.exit
       const phase=entry?u:1-u
       p.x=mix(source.x,this.x,phase);p.y=mix(source.y,base+1.824,phase);p.z=mix(source.z,this.z,phase)
       r.groundY=p.y
       this.place(this)
       if(!entry&&age>=.987){
          // Pre-position the ordinary rat camera behind the landing while
          // the descending camera is still following the airborne rig.
          const target=atan2(this.x-this.exit.x,this.exit.z-this.z)
          const k=ease(.987,1.29,age)
          r.yaw=this.entryYaw+diff(target,this.entryYaw)*k
          r.pitch=mix(this.entryPitch,landingPitch(this.exit.y),k)
          r.zoom=mix(this.zoom,1,k)
       }
       if(entry&&age>=entryTime){
          this.mode='cook';this.age=0;this.visit=null
          r.pitch=.273;r.yaw=0;r.zoom=1;r.manual=0
          r.emit('hat','play')
       }
       if(!entry&&age>=leaveTime){
          this.mode='rat';this.age=0
          const {x,y,z}=this.exit
          const angle=atan2(this.x-x,z-this.z)
          r.reset({x,y,z,yaw:angle,pitch:landingPitch(y),facing:angle},true)
          r.emit('hat','land')
       }
       return true
    }
    const x=input.x||0,z=input.z||0,n=hypot(x,z),demand=min(1,n)
    const pace=(input.walk?.686:input.sprint?3.112:1.873)*demand
    const f=pace/max(.0001,n),vx=f*(x*cos(r.yaw)+z*sin(r.yaw)),vz=f*(x*sin(r.yaw)-z*cos(r.yaw))
    const follow=1-exp(-dt*(demand>0?12.16:17.4))
    this.vx=mix(this.vx,vx,follow);this.vz=mix(this.vz,vz,follow)
    const oldX=this.x,oldZ=this.z
    walkAround(this,this.vx*dt,this.vz*dt,abs(vz)<.123*abs(vx))
    const speed=hypot(this.x-oldX,this.z-oldZ)/dt
    const k=1-exp(-dt*14)
    this.speed=mix(this.speed,speed,k)
    this.stride+=speed*dt*PI/mix(.487,.663,ease(1.021,3.16,speed))
    const orientation=atan2(vx,vz)
    const turn=demand>.047?clamp(diff(orientation,this.a),-7.3*dt,7.3*dt):0
    this.a+=turn
    this.spin=mix(this.spin,turn/dt/7.3,k)
    // The hand reaches for the band before lifting. Releasing halfway
    // reverses the same motion instead of snapping to the closed pose.
    // Unwrap the orbit across +/-π while moving between views. During
    // a peek we must see the eyes and both hands, even facing the door.
    // A drag can reframe the pair without moving behind the raised arm.
    if(!this.look){this.peekOrigin=r.yaw;this.peekDelta=0}
    if(input.sniff){
       const side=r.cooking.carry?1:this.side
       const offset=.751*Math.tanh(diff(r.yaw,this.peekOrigin)*1.44)
       const target=-this.a-.153*side-r.yaw+offset
       const d=diff(target,this.peekDelta)
       this.peekDelta+=d*(this.look?1-exp(-dt*25):1)
    }
    this.look=clamp(this.look+dt*(input.sniff?2.123:-2.411))
    if(this.look===1)this.peekDelta=diff(this.peekDelta,0)
    if(abs(this.vx)+abs(this.vz)<.001)this.vx=this.vz=0
    r.facing=PI-this.a
    r.pitch=clamp(r.pitch,-.391,1.124)
    r.zoom=clamp(r.zoom,.609,1.61)
    p.x=this.x;p.y=base+1.834;p.z=this.z
    r.groundY=p.y
    this.place(this)
    return true
 }
}
