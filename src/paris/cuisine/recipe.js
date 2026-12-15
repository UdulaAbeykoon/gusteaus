import {holdTime,beginPiping,clearDesign,pipeMeal} from './rosette.js'
import {panUse,carryGesture} from './panHands.js'
import {advanceSpoon} from './kitchenHands.js'
import {trySoup,savour} from './degustation.js'
import {stationZoom} from '../controls.js'
import {TicketBook} from './tickets.js'
import {ringAt} from './flames.js'
import {simmering,ingredients} from './stock.js'
import {hatRelease,hatFinish,tossSlice} from './provisions.js'
import {emptySkillet,panFloors,crepeProgress,makeCrepe,newBatch,chooseFilling} from './crepes.js'
import {base} from '../house/layout.js'
import {notify} from './attention.js'
import {newPan,cookware,canStart,beginBraise,cookBraise,basteTime,each,strokes} from './ratatouille.js'
import {coverFor,stepTime,serveGuest} from './tableside.js'
import {Orders} from './orders.js'
import {mix,clamp,ease} from '../../run.js'
import {topBatches,griddles,block,passBell,casseroles,garnish,flavours,boardFoods,atStation,beat,rotationGoal,ready,slices,finishTime,saltTime,pourTime,dishName} from './stations.js'
import {navigate,diff} from './serviceFloor.js'
const {hypot,cos,sin,atan2,PI,min,max,abs,exp}=Math
const bowl=(id)=>({id,types:[],pieces:[],seasoning:null,heat:.73,stir:0,served:0,touch:-5})
export class Kitchen{
 constructor(map){
    this.contact=cookware(map)
    this.skillets=griddles.map(s=>emptySkillet(s.i))
    this.crepeFloor=panFloors(map)
    this.orders=new Orders(map.house)
    this.tickets=new TicketBook()
    this.braisers=casseroles.map(p=>newPan(p.i))
    this.pans=simmering.map(p=>bowl(p.i))
    this.reset()
 }
 reset(){
   this.viewYaw=this.viewPitch=0;this.viewZoom=1
   this.orders.reset();this.tickets.reset()
   this.gesture=null;this.stirRadius=0
   this.custom=this.canDraw=false;this.piping=null
   for(const pan of this.skillets)Object.assign(pan,emptySkillet(pan.id))
   this.flavour=0;this.swirl=this.tip=0;this.tossed=null
   this.crepeFloor(this)
   this.following=null;this.tableEar=null;this.offering=false;this.landed=false;this.retract=0;this.lastWeight=0;this.releaseTime=.431
   for(const pan of this.braisers)Object.assign(pan,newPan(pan.id))
   this.fan=[];this.produce=[];this.lead=0;this.next=[];this.slots=[]
   this.active=null;this.fire=null;this.carry=null;this.selection=0;this.spice=0
   this.sample=null;this.last=null;this.count=0;this.chops=0;this.sliceAt=0
   this.pressed=false;this.step=0;this.state='free';this.held=false
   this.direction=0;this.alpha=0;this.time=0;this.age=0;this.stow=0
   for(const pot of this.pans)Object.assign(pot,bowl(pot.id))
   this.contact(this,0)
 }
 advance(t){
   this.orders.advance(t)
   this.contact(this,t)
   this.crepeFloor(this)
 }
 // Keep a short visual release even when the player cancels instantly.
 // Both the hands and the lens use the same simulation-time envelope.
 get releaseWeight(){return this.retract?ease(0,1,this.retract):0}
 get workWeight(){
    if(!this.active)return this.releaseWeight*this.lastWeight
    return this.offering?ease(.011,.809,this.time):this.alpha
 }
 get cutting(){return this.active===block}
 get braising(){return this.active?.type==='braise'?this.braisers[this.active.i]:null}
 get griddle(){return this.active?.type==='crepe'?this.skillets[this.active.i]:null}
 get current(){return this.active?.type==='pot'?this.pans[this.active.i]:null}
 // The ladle still follows the player's hand. Only cooking progress
 // changes with residual heat in the metal.
 get rate(){return this.fire?.altered?Math.sqrt(Math.max(0,this.fire.warmth)):1}
 get progress(){
    if(this.griddle)return crepeProgress(this)
    if(this.cutting)return this.chops/slices
    if(this.braising){
       if(this.state==='fan'||this.state==='lay')return this.fan.length/(each*strokes)
       return clamp(this.braising.basted/basteTime)
    }
    if(this.current)return clamp(this.current.stir/rotationGoal)
    return 0
 }
 get food(){return flavours[this.selection]}
 get canFollow(){
    return !!this.orders.trip&&this.orders.trip.order===this.last&&this.orders.q<44.9&&!this.carry&&!this.active
 }
 endFollow(r){
    if(!this.following)return
    const {yaw,pitch,zoom}=this.following
    r.yaw=yaw;r.pitch=pitch;r.zoom=zoom;r.manual=0
    this.following=null
    r.emit('follow',false)
 }
 get plating(){return this.carry?.type==='meal'}
 change(step){
    if(!this.active)return false
    if(this.griddle)return chooseFilling(this,step)
    if(this.cutting&&this.chops===0&&!this.stroke){
       this.selection=(this.selection+boardFoods+step)%boardFoods
       this.sliceAt=this.time
    }else if(this.state==='fan'||this.state==='lay'){
       this.lead=(this.lead+this.produce.length+step)%this.produce.length
    }else if(this.state==='stir'||this.state==='baste'){
       this.spice=(this.spice+garnish.length+step)%garnish.length
    }else return false
    return true
 }
 phase(state){
    this.state=state;this.age=0
    if(state!=='select'&&state!=='slice'&&state!=='stir'&&!carryGesture(this.gesture,state))this.gesture=null
    if(state==='free'||state==='approach')this.stirRadius=0
 }
 cancel(){
    if(this.piping&&!this.piping.retire&&this.carry)delete this.carry.art
    this.piping=null;this.custom=this.canDraw=false
    // Once the contents have left the bowl, jumping down or backing
    // out must never put the same vegetables back into inventory.
    this.releaseTime=this.active?.type==='table'?.786:.431
    this.lastWeight=this.active?this.workWeight:0
    this.retract=this.lastWeight>.031?1:0
    if(this.state==='pour'&&this.portion)this.carry=null
    this.sample=null;this.portion=null;this.offering=false;this.tableEar=null
    this.active=null;this.fire=null;this.phase('free');this.alpha=0
    this.pressed=false;this.stroke=false;this.direction=0
 }
 taste(r){return clearDesign(this,r)||trySoup(this,r)}
 open(r){
    const q=r.chef
    if(!q.inControl)return false
    if(this.following){this.held=true;this.endFollow(r);return true}
    if(this.active){this.pressed=true;return true}
    const site=coverFor(q,this)||atStation(q)
    if(!site)return false
    if(this.canFollow&&site===passBell){
       this.following={yaw:r.yaw,pitch:r.pitch,zoom:r.zoom,ticket:this.orders.trip}
       this.held=true
       r.emit('follow',true)
       return true
    }
    if(this.plating&&site.type!=='table'&&site!==passBell||site===passBell&&(!this.plating||this.orders.counter))return false
    if(site.type==='braise'&&!canStart(this,site))return false
    if(site.type==='crepe'&&this.carry)return false
    if(this.carry&&site===block&&this.carry.types.length>=topBatches)return false
    this.retract=0
    const burner=ringAt(site.x,site.z)
    this.fire=burner?r.broth.heat.rings[burner.i]:null
    this.viewYaw=this.viewPitch=0;this.viewZoom=stationZoom(site,r.zoom)
    this.active=site;this.time=0;this.stow=0;this.stroke=false
    this.alpha=0;this.direction=0;this.chops=0;this.sliceAt=-3
    this.pressed=false;this.angle=0;this.motion=0;this.portion=null
    this.landed=false
    this.offering=site.type==='pot'&&!!r.interaction.provision
    this.fromPrep=site.type==='braise'&&!!this.carry
    this.wait=site.type==='pot'||site.type==='braise'||site.type==='crepe'?r.interaction.fixtures.clearRange(r,site.stand):0
    this.phase('approach')
    this.from={x:q.x,z:q.z,a:q.a}
    if(site.type==='table')this.paces=stepTime(q,site)
    q.spin=q.vx=q.vz=0
    r.emit('station',site.name)
    return true
 }
 finish(){
   this.phase('release')
   this.pressed=false
 }
 integrate(r,dt,input){
   const q=r.chef,p=this.active
   if(this.retract)this.retract=q.inControl?max(0,this.retract-dt/(this.releaseTime*max(.54,this.lastWeight))):0
   this.stow+=dt
   this.time+=dt
   this.age+=dt
   const previous=this.held
   const g=this.gesture
   if(g?.kind==='board'&&!g.swipe&&this.time-g.start>.215)g.cutting=true
   const held=!!(input.use||input.vault||g?.cutting||g&&panUse(this,g))
   this.held=held
   for(const pot of this.pans){
     pot.heat=mix(pot.heat,.861,1-exp(-dt*.181))
   }
   if(!q.inControl){
      if(p)this.cancel()
      return false
   }
   if(this.following){
      const finished=this.following.ticket!==this.orders.trip||this.orders.q>=49.874
      const leave=input.dive||input.sniff||hypot(input.x||0,input.z||0)>.106||held&&!previous
      if(leave||finished){
         this.endFollow(r)
         return false
      }
      return true
   }
   if(!p){
      if(held&&!previous)this.open(r)
      return false
   }
   if(p.type==='table')return serveGuest(this,r,dt,input,this.pressed||held&&!previous)
   if(input.dive&&this.state!=='serve'&&this.state!=='release'){this.cancel();return false}
   if(this.wait>0){
      this.wait-=dt;this.time=this.age=0
      return true
   }
   const {stand}=p
   const u=ease(0,ready,this.time)
   const oldX=q.x,oldZ=q.z
   navigate(q,q.solids,mix(this.from.x,stand.x,u),mix(this.from.z,stand.z,u))
   const travel=hypot(q.x-oldX,q.z-oldZ)
   q.stride+=travel*PI/.49
   q.speed=mix(q.speed,travel/dt,1-exp(-dt*19))
   q.a=this.from.a+u*diff(stand.a,this.from.a)
   q.look=this.offering&&this.state==='offer'?
      ease(0,.444,this.age)*(1-ease(.876,1.34,this.age)):mix(q.look,0,1-exp(-dt*13))
   q.place(q)
   r.pos.x=q.x;r.pos.z=q.z;r.facing=PI-q.a
   this.alpha=this.offering?0:ease(.031,ready+.143,this.time)
   if(this.sample){savour(this,r,dt,input,this.pressed||held&&!previous);return true}
   if(this.piping){pipeMeal(this,r,dt,input,this.pressed||held&&!previous);return true}
   const use=this.pressed||held
   if(this.state==='approach'){
      if(this.age<ready)return true
      if(this.fire?.n===0)r.broth.heat.turn(r,this.fire.site.i,2)
      if(this.offering)this.phase('offer')
      else if(p.type==='crepe')newBatch(this)
      else if(p.type==='braise')beginBraise(this)
      else this.phase(p.type==='prep'?'select':p.type==='pass'?'serve':this.carry?'pour':'stir')
      if(p.type==='pot')this.motion=0
   }
   if(this.state==='offer'){
      if(this.age>=hatRelease&&r.interaction.provision)tossSlice(r,p,true)
      if(this.age>=hatFinish){
         this.time=0;this.offering=false;this.landed=true;this.pressed=false
         this.phase(this.carry?'pour':'stir')
      }
      return true
   }
   const select=abs(input.x||0)>.46?Math.sign(input.x):0
   if(select&&select!==this.direction&&this.change(select))r.emit('select',this.cutting?this.selection:this.spice)
   this.direction=select
   if(this.griddle){
      makeCrepe(this,r,dt,input,use,previous)
   }else if(this.braising){
      cookBraise(this,r,dt,input,use,previous)
   }else if(p===block){
      if(this.state==='select'&&use){
         this.phase('slice');this.pressed=false;this.stroke=true
      }
      if(this.state==='slice'){
         if(this.age>=beat*.39&&this.stroke){
            this.chops++;this.stroke=false;this.sliceAt=this.time
            r.emit('cut',this.selection)
         }
         if(this.age>=beat){
            if(this.chops===slices)this.phase('gather')
            else this.phase('select')
         }
      }
      if(this.state==='gather'&&this.age>1.197){
          this.carry={type:'ingredients',types:[...(this.carry?.types||[]),this.selection]}
          this.stow=0
          r.emit('gather',this.food.name)
          this.selection=(this.selection+1)%boardFoods
          this.finish()
      }
   }else if(this.state==='serve'){
      if(this.age>=.924&&this.age-dt<.924)r.emit('passBell')
      if(this.age>=1.199){
         this.last={...this.carry,at:r.clock}
         this.tickets.dispatch(this)
         notify(r,'serve',{x:p.x,y:base+p.y,z:p.z})
         r.emit('serve',this.last);this.count++
         this.carry=null;this.stow=0
         this.finish()
      }
   }else if(this.state==='pour'){
      if(this.age>=.614&&!this.portion){
         this.portion=this.carry.types
         this.current.types.push(...this.portion)
         this.current.types=this.current.types.slice(-6)
         this.current.heat=.261;this.current.stir=0;this.current.touch=r.clock
         this.current.seasoning=null
         r.emit('pour',p.i)
      }
      if(this.age>=pourTime){
         this.carry=null;this.stow=0
         this.pressed=false;this.phase('stir')
      }
   }else if(this.state==='stir'){
      const pot=this.current
      const progress=this.progress
      const stirring=use||abs(input.z||0)>.21
      let distance
      if(this.gesture?.kind==='spoon'&&!stirring){
         distance=advanceSpoon(this,dt)
      }else{
         this.gesture=null
         this.motion=mix(this.motion,stirring?input.z<-.21?-1:1:0,1-exp(-dt*11))
         const arc=this.motion*dt*5.447
         this.angle+=arc
         distance=abs(arc)
         if(this.stirRadius){
            const target=.519*(.92+.08*this.motion)
            this.stirRadius=mix(this.stirRadius,target,1-exp(-dt*14))
            if(abs(this.stirRadius-target)<.001)this.stirRadius=0
         }
      }
      pot.stir+=distance*this.rate
      pot.heat=clamp(pot.heat+distance*.058*this.rate)
      if(distance&&pot.stir<rotationGoal&&rotationGoal-pot.stir<.0001)pot.stir=rotationGoal
      if(progress<1&&this.progress===1)r.emit('simmer',p.i)
      // A tap plates immediately. For hand finishing, hold Finish on
      // the next press, or rest a finger in the centre of the full pot.
      const rest=g?.ready&&g.centre&&!g.started&&!g.done&&this.time-g.start>.473
      if((rest||this.pressed||held&&!previous)&&progress===1){
         this.canDraw=held;this.custom=!!rest
         pot.seasoning=this.spice
         this.phase('season')
         r.emit('season',this.spice)
      }
      this.pressed=false
   }else if(this.state==='season'){
      if(!held)this.canDraw=false
      if(this.canDraw&&this.age>=holdTime)this.custom=true
      if(this.age>=saltTime)this.phase('ladle')
   }else if(this.state==='ladle'){
      if(this.age>=finishTime){
          const pot=this.current
          const types=ingredients(pot).slice()
          this.carry={type:'meal',pan:pot.id,title:dishName(types),types,batches:pot.types.length,spice:pot.seasoning}
          pot.served++;pot.stir=0
          this.stow=0
          if(this.custom)beginPiping(this)
          else{
             r.emit('plate',this.carry.title)
             this.finish()
          }
      }
   }
   if(this.state==='release'){
     this.alpha=1-ease(.027,.357,this.age)
     if(this.age>=.367)this.cancel()
   }
   return true
 }
}
