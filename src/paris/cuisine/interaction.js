import {rememberBite,tasteTime} from './accords.js'
import {offerCarrots,besideBoard,stepToRound} from './rondelles.js'
import {offerSeasoning,pinch,beginPuff,puffStep,scatter} from './seasoning.js'
import {Mushrooms} from './champignons.js'
import {observeCook,protest} from './reprimand.js'
import {regulator,dialActions,hopOn,hopOff,tickDial} from './regulator.js'
import {Suds,startWash,washPrompt,bubblesAt,latherStep,blow} from './savon.js'
import {reachTap,turnTap,turnEnd} from './basin.js'
import {againstGlass,pushStep} from './push.js'
import {provisions,simmerSlice,throwPose} from './provisions.js'
import {swimActions,underwaterAction} from './plunge.js'
import {offerBunch,fetchBunch,tugPrompt} from './chives.js'
import {windUp,throwAt} from './spoon.js'
import {nest,peekOver,tasteTurn} from './drawerUse.js'
import {Residue} from './residue.js'
import {seating} from './twoshot.js'
import {atDinner} from './tables.js'
import {potSeat,perch,releaseSeat,takePin} from './utensils.js'
import {anotherAction,sipFromLadle} from './samples.js'
import {notify} from './attention.js'
import {Stations} from './fixtures.js'
import {Pantry} from './physics.js'
import {isCrepe,crepeBite} from './crepes.js'
import {isConfit,onBurner} from './ratatouille.js'
import {flavours,boardFoods,block,casseroles,griddles,passBell} from './stations.js'
import {base,serving} from '../house/layout.js'
import {byGlass} from '../house/mise.js'
import {portionsAtTable} from '../house/plating.js'
import {simmering} from './stock.js'
import {mix,ease,clamp} from '../../run.js'
const {sin,cos,max,min,abs,hypot,atan2}=Math
const wrap=t=>atan2(sin(t),cos(t))
function servings(dish,a,side){
 const {s}=dish
 return portionsAtTable.map(piece=>{
    const {x,y,z,id,portion}=piece
    const type=[1,0,2,1][id]
    return {index:portion,side,x:dish.x+s*(x*cos(a)+z*sin(a)),z:dish.z+s*(z*cos(a)-x*sin(a)),y:dish.h+y*s,
       dish,type,key:side+'-'+portion}
 })
}
export const portions=[...servings(serving,.173,'main'),...servings(byGlass,.011,'north')]
const titles={
  cruet:'bottle',tomato:'tomato',lemon:'lemon',garlic:'garlic',clove:'clove',carrot:'carrot',pepper:'pepper mill',
  prepCup:'ramekin',jug:'jar',butter:'butter',cheese:'cheese',crescent:'croissant',long:'baguette'
}
function onPlate(r,point){
 return Math.abs(r.pos.y-base-point.dish.h)<.072&&hypot(r.pos.x-point.dish.x,r.pos.z-point.dish.z)<point.dish.s*1.62+.142
}
export class RestaurantActions{
 constructor(map){
    this.mushrooms=new Mushrooms(map)
    this.map=map;this.dynamics=new Pantry(map);this.fixtures=new Stations(map);this.residue=new Residue()
    this.reset()
 }
 reset(){
    this.mushrooms.reset()
    this.suds=new Suds();this.reprimand=null
    this.lastTaste=this.provision=this.flight=null
    this.balance=null;this.ladleOffer=this.ladleView=0
    this.drawerView=null;this.focus=null;this.current=this.prompt=null;this.selected=null;this.bites=[]
    this.dynamics.reset();this.fixtures.reset();this.residue.reset()
    this.attention=Object.create(null)
    this.recent=new Map()
    this.effect=0;this.elapsed=0;this.last=-5;this.cupView=0
 }
 interrupt(all=false){
    if(all){
       this.reprimand=null;this.drawerView=null;this.balance=null;this.focus=null;this.ladleOffer=this.ladleView=this.cupView=0
       // Cut the old close-up on travel. Colette still finishes slicing.
       this.mushrooms.offered=false
       this.mushrooms.view=this.mushrooms.weight=0
    }
    this.current=null;this.prompt=null;this.effect=0
 }
 // Direct selection shares every height, reach, cooldown and support
 // check with the regular prompt. Keep the keyboard choice independent.
 select(r,score){
    const previous=this.prompt
    const chosen=this.scan(r,score)
    this.prompt=previous
    return chosen
 }
 scan(r,score=null){
    this.prompt=null
    const room=r.room
    if(this.current?.type==='lesson'&&!r.chef.mounted)return this.prompt=this.mushrooms.prompt()
    if(this.current?.type==='dial'&&!r.chef.mounted)return this.prompt=dialActions(r,this.current)
    if(this.current?.type==='lather'&&!r.chef.mounted)return this.prompt=bubblesAt(this.current)
    if(r.chef.mounted||!r.ground||room!=='kitchen'&&room!=='dining'||this.current)return
    if(r.broth.dive)return this.prompt=swimActions(r,r.broth.dive)
    const {x,y,z}=r.pos,h=y-base
    const ride=this.balance
    if(ride&&!ride.release){
       if(ride.kind==='chives')return this.prompt=tugPrompt(ride)
       if(ride.returning)return
       if(ride.kind==='rolling')return this.prompt={type:'flour',label:'Toss flour',button:'Puff',x,y:h,z,
          extra:{type:'return',button:'Off',label:'Step off the pin'}}
       const extra=ride.motion.lift>.92&&!this.recent.has('louche')?sipFromLadle(r,ride):null
       return this.prompt={type:'return',button:'Dip',label:'Back to the pot',extra}
    }
    let best=score?Infinity:.245
    const forwardX=sin(r.facing),forwardZ=-cos(r.facing)
    const consider=(obj,d,bias=0)=>{
       if(score){
          if(d>.245)return
          const depth=score(obj)
          if(depth>=0&&depth<best){best=depth;this.prompt=obj}
          return
       }
       const dot=clamp(((obj.x-x)*forwardX+(obj.z-z)*forwardZ)/max(.021,hypot(obj.x-x,obj.z-z)),-1,1)
       const cost=d+.024*(1-dot)+bias
       if(cost>=best)return
       best=cost;this.prompt=obj
    }
    if(room==='dining'||r.supportBlock?.carrier){
       atDinner(r,consider)
       return this.prompt=provisions(r,this.prompt)
    }
    // Favour an untried slice within reach before offering a repeat.
    for(const point of portions){
       if(!onPlate(r,point))continue
       const dist=hypot(x-point.x,z-point.z)
       if(dist>.295)continue
       if(this.recent.has(point.key))continue
       const bias=this.bites.slice(-2).some(b=>b.food===point.type)?.118:0
       const f=flavours[point.type]
       consider({...point,food:point.type,type:'taste',label:'Taste '+f.name.toLowerCase(),button:'Taste'},dist-.051,bias)
    }
    const sample=(site,meal,key,dressed=true)=>{
       const d=hypot(x-site.x,z-site.z)
       if(d>.29||h<site.y-.052||h>site.y+.139||this.recent.has(key))return
       if(isCrepe(meal)){
          const taste=crepeBite(meal,dressed)
          consider({type:'taste',key,...taste,course:meal,x:site.x,z:site.z,y:site.y+(dressed?.047:.016),
             button:'Taste',label:'Taste '+taste.title.name.toLowerCase()},d-.116)
          return
       }
       const layered=isConfit(meal),food=layered?meal.fan.at(-1):meal?.types.at(-1)??1
       const garnish=meal?.types?.map(id=>flavours[id].name.toLowerCase()).join(', ')
       const name=meal?.title||'Piperade'
       const flavour=meal?garnish?(layered?'Warm layers of ':'A spoonful of ')+garnish:'Buttery stock, still bubbling':
         'Sweet peppers and tomatoes with a hint of garlic'
       consider({type:'taste',food,course:meal,title:{name,flavour},key,x:site.x,y:site.y+(meal?.076:.043),
          z:site.z,button:'Taste',label:'Taste '+name.toLowerCase()},d-.116)
    }
    const c=r.cooking
    for(const pan of casseroles)if(onBurner(c,pan,r.clock)){
       const meal=c.braisers[pan.i].dish
       sample(pan,meal,'pan-'+pan.i+'-'+(meal?'fan-'+c.count:'sauce'))
    }
    for(const site of griddles){
       const batch=c.skillets[site.i]
       if(batch.dish&&batch.brown>=.918)sample(site,batch.dish,'crepe-'+site.i+'-'+c.count+'-'+batch.folded,batch.folded)
    }
    if(c.orders.counter)sample(passBell,c.orders.counter,'plate-'+c.orders.serial)
    const range=hypot(x-block.x,z-block.z)
    if(range<.184&&abs(h-block.y)<.067){
       const food=r.cooking.selection
       consider({type:'taste',food,x:block.x-.017,y:block.y+.026,z:block.z,key:'block',label:'Taste '+flavours[food].name.toLowerCase(),button:'Taste'},range-.024)
    }
    for(const b of this.map.near(x,z)){
       if(!b.prop?.free)continue
       const item=this.dynamics.items.get(b.prop.key)
       if(!item||b.top<y-.033||b.y0>y+.071)continue
       const distance=hypot(b.x-x,b.z-z)
       if(distance>min(.394,item.r+.243))continue
       const {kind,args}=b.prop,liquid=item.liquid
       const fallen=b.top-b.y0<item.h*.719,tilt=!!liquid||kind==='pepper'
       const name=item.filling?.volume>.05?(item.filling.kind==='sauce'?'tomato coulis':'crème fraîche'):liquid?liquid+' bottle':kind==='pepper'&&args[4]?'salt shaker':titles[kind]||kind
       const verb=item.filling?.volume>.05&&!fallen?'Rock':tilt&&!fallen?'Tip':'Push'
       const title=verb==='Tip'?'Knock over':verb
       consider({type:'nudge',key:item.spec.key,x:b.x,y:b.y0-base,z:b.z,item,label:title+' '+name,button:verb},distance-item.r,
          r.supportBlock===b?-.094:['butter','crescent'].includes(kind)?-.051:tilt?-.034:.026)
    }
    for(const site of simmering){
       const d=hypot(x-site.x,z-site.z)
       if(d>site.radius+.289||h<site.rim-site.height-.06||h>site.rim+.079)continue
       const inPot=r.broth.inside===site
       const closed=site.cover&&r.broth.pans[site.i].lid<.517
       consider({type:inPot?'paddle':'pot',site,x:site.x,z:site.z,y:site.y,label:inPot?'Splash around':closed?'Lift lid & hop in':'Hop into pot',button:inPot?'Splash':'Hop in'},d-site.radius-.053)
    }
    offerCarrots(r,consider)
    if(this.dynamics.seasoning.length)offerSeasoning(r,consider)
    this.fixtures.find(r,consider)
    this.mushrooms.select(r,consider)
    if(!ride)offerBunch(r,consider)
    if(this.prompt)this.prompt.extra=anotherAction(r,this.prompt)
    this.mushrooms.fromPlates(r,this.prompt)
    if(this.prompt?.type==='chives'&&!this.reprimand&&!this.provision)
       this.prompt.extra={type:'chirp',label:'Squeak at Skinner',button:'Squeak'}
    this.prompt=regulator(r,this.prompt)
    if(this.prompt?.type==='tap')this.prompt.extra=washPrompt(this,this.prompt)
    if(this.prompt?.type==='flour'&&!ride)this.prompt.extra={type:'rolling',label:'Ride the rolling pin',button:'Ride'}
    if(this.prompt?.type==='pot'&&this.prompt.site.i===potSeat)this.prompt.label='Hop into Horst’s pot'
    if(this.prompt?.type==='paddle'&&this.prompt.site.i===potSeat&&!ride){
       if(this.elapsed<this.ladleOffer)Object.assign(this.prompt,{type:'ladle',label:'Ride the ladle',button:'Ride'})
       else this.prompt.label='Splash Horst'
    }
    return this.prompt=provisions(r,this.prompt)
 }
 push(r,target,force,automatic=false,height){
    const {x,z}=target.b
    const dx=x-r.pos.x,dz=z-r.pos.z
    const dist=hypot(dx,dz)
    const f=automatic?clamp(r.speed/3.6)*.62:0
    const u=dist>.024?dx:sin(r.facing),w=dist>.024?dz:-cos(r.facing)
    if(!this.dynamics.nudge(target,mix(u,r.vel.x*.063,f),mix(w,r.vel.z*.063,f),force,!automatic,height))return false
    if(!target.liquid)notify(r,'rattle',{x,z,y:target.b.top},.63)
    r.emit('bump',target.spec.kind)
    return true
 }
 use(r,secondary=false,chosen=null){
    if(chosen&&(this.current||r.chef.mounted||r.broth.dive||this.balance||!r.ground||r.room!=='kitchen'))return false
    if(this.current?.type==='lesson')return this.mushrooms.cue(r,secondary)
    if(this.current?.type==='dial')return hopOff(r,this.current,secondary)
    if(this.current?.type==='lather')return blow(r,this.current,secondary)
    if(r.broth.dive)return underwaterAction(r,r.broth.dive,secondary)
    if(this.current?.type==='nap'){
       if(!this.current.wake){
          this.current.wake=this.current.t||.0001
          r.emit('linen',true)
       }
       return true
    }
    if(this.current?.type==='menu'){
       this.interrupt();this.last=this.elapsed
       r.emit('paper',false)
       return true
    }
    // A long press may end after the player has moved, a bottle has
    // rolled away or the ladle has passed. Never substitute a neighbour.
    const same=other=>other&&chosen&&(chosen.key?chosen.key===other.key:
       chosen.site?chosen.site===other.site:chosen.type===other.type&&chosen.x===other.x&&chosen.z===other.z)
    const nearby=chosen?this.select(r,o=>same(o)?0:-1):this.scan(r)
    if(chosen&&(!same(nearby)||chosen.type!==nearby.type||
       secondary&&chosen.extra?.key!==nearby.extra?.key))return false
    const target=secondary?nearby?.extra:nearby
    if(!target||this.elapsed-this.last<.146)return false
    const {x,y,z,type}=target
    const angle=target.fromLadle||target.fromMouth?r.facing:atan2(x-r.pos.x,r.pos.z-z)
    const timed=(duration)=>this.current={...target,duration,t:0,angle,origin:{...r.pos},facing:r.facing}
    this.last=this.elapsed
    if(type==='space')return r.chef.greet(r)
    if(type==='lesson'){
       this.mushrooms.start(r,timed(Infinity))
       this.focus=null
    }else if(type==='nap'){
       const c=timed(Infinity)
       this.focus=null
       r.manual=0
       Object.assign(c,{travel:true,stood:r.stand,peek:0,fold:0,sleep:0,rest:0})
       r.emit('linen',false)
    }else if(type==='spring'){
       timed(throwAt)
       this.current.travel=true
       this.focus=null
       const q=this.fixtures.interactive.get(target.drawer.key)
       q.pull=r.clock
       r.manual=0
       r.emit('spring')
    }else if(type==='chirp'){
       protest(r)
    }else if(type==='chives'){
       fetchBunch(r)
    }else if(type==='pull'){
       this.balance.slip=.341
    }else if(type==='drop'){
       this.balance.release=.0001
       r.emit('pluck','drop')
    }else if(type==='rolling'){
       takePin(r)
    }else if(type==='ladle'){
       this.ladleOffer=0
       perch(r,target.site)
    }else if(type==='return'){
       releaseSeat(r,this.balance)
    }else if(type==='menu'){
       const c=timed(Infinity)
       r.vel.x=r.vel.z=0;r.speed=0;r.manual=0
       Object.assign(c,{pan:0,vertical:0,zoom:1,page:0,yaw:r.yaw,pitch:r.pitch,reach:r.zoom})
       r.emit('paper',true)
    }else if(type==='pitch'){
       timed(1.416)
       this.current.onLid=r.supportBlock?.vessel===target.site&&r.supportBlock.sealed
       if(target.site.cover)r.broth.uncover(r,target.site)
       this.focus=null;r.manual=0;r.atWindow=r.opening=0
    }else if(type==='taste'){
       timed(target.seat?2.983:target.collect?1.081:1.883)
       if(target.fromMouth)this.current.taken=true
       else if(target.round)besideBoard(r,this.current)
       if(target.seat)seating(r,this.current)
       if(target.crumb&&r.room==='kitchen'&&r.pos.z< -5.798){
          // Turn away from the hanging copper after picking up the bite.
          // Give the ladle at the warmer a wider berth over the pot.
          const side=wrap(r.yaw)>.01?1:-1
          const arm=target.site?.i===5
          const a=arm?-1.132:side*.317
          this.current.peek=a
          const delta=wrap(a+Math.PI-angle)
          this.current.outward=a+Math.PI-clamp(delta,-.682,.682)
       }
       if(target.jar){this.focus=null;tasteTurn(this.current,r);r.emit('jar')}
       if(target.oven){
          this.focus=null
          const approach=target.oven.v>0?0:Math.PI
          const side=wrap(r.yaw-approach)>.022?1:-1
          this.current.outward=approach-side*1.371
          this.current.peek=approach+side*1.226
       }
       // Let the sniff camera ease out while the bite takes over. Dropping
       // atWindow here would swing the lens back to the walking heading.
       r.manual=0
       if(r.room==='kitchen'&&!target.fromLadle)notify(r,'taste')
       r.emit('pick',target.food)
    }else if(type==='puff'){
       this.focus=null
       beginPuff(r,timed(target.season.salt?1.641:2.032))
    }else if(type==='nudge'){
       const c=timed(.409)
       const plant=againstGlass(r,c)
       if(!plant)this.push(r,target.item,target.item.liquid?1.549:1.193)
       this.focus={item:target.item,angle,age:0,plant,side:c.push?.side}
    }else if(type==='paddle'){
       timed(.518)
       if(target.site.i===potSeat)this.ladleOffer=this.elapsed+7.76
       r.broth.splash(r,target.site,r.pos.x-target.x,r.pos.z-target.z,1.269)
    }else if(type==='pot'){
       const {site}=target,p=r.pos
       if(site.cover)r.broth.uncover(r,site)
       const rise=base+site.rim-p.y
       const duration=.357+max(0,rise)*.457
       const arc=max(.106,.113+rise*.241)+(site.cover?.033:0)
       timed(duration)
       this.current.travel=true
       this.current.arc=arc
       r.vel.x=r.vel.z=0;r.jumpBuffer=0
       r.emit('jump')
    }else if(type==='dial'){
       hopOn(r,timed(Infinity))
    }else if(type==='lather'){
       if(!startWash(r,timed(Infinity))){this.interrupt();return false}
    }else if(type==='tap'&&reachTap(r,timed(turnEnd))){
       // Water starts only once both paws have reached the porcelain.
    }else if(this.fixtures.use(r,target)){
       if(['bell','flour','rack','prop','oven'].includes(type))
          notify(r,type==='flour'||type==='bell'?type:'rattle',r.pos,1,target.roll?.fruit)
       timed(type==='flour'?.812:target.kind==='towel'?1.514:target.roll?.496:.373)
       if(target.roll){
          const {fruit:item,dx,dz}=target.roll
          this.current.angle=atan2(dx,-dz)
          this.focus={item,angle:this.current.angle,age:0,basket:target}
          r.manual=0
       }
       r.opening=0
       const part=this.fixtures.interactive.get(target.key)
       if(part){
          r.manual=0
          if(part.open)this.focus={part,age:0,from:{...r.pos},leave:0}
          else if(this.focus?.part===part)this.focus.leave=.001
       }
    }else return false
    this.prompt=null
    return true
 }
 animate(r,dt,input){
    const current=this.current
    if(!current)return false
    if(r.chef.mounted||r.room!=='kitchen'&&r.room!=='dining'){this.interrupt();return false}
    const {type,duration,angle,origin}=current
    current.t+=dt
    if(current.notes)tasteTime(current,r,input,dt)
    const t=current.t,f=clamp(t/duration)
    if(type==='menu'){
       const c=current
       if(!r.ground||r.jumpBuffer||abs(input.z||0)>.31||r.room!=='dining'){
          this.interrupt()
          return false
       }
       const x=input.x||0
       if(abs(x)>.26&&c.page*x<=0){
          c.page=Math.sign(x)
          c.pan=c.page
          r.emit('paper',true)
       }else if(abs(x)<.19)c.page=0
       c.pan=clamp(c.pan+1.353*wrap(r.yaw-c.yaw),-1,1)
       c.vertical=clamp(c.vertical+1.013*(r.pitch-c.pitch),-1,1)
       c.zoom=clamp(c.zoom*r.zoom/c.reach,.45,1.19)
       r.yaw=c.yaw;r.pitch=c.pitch;r.zoom=c.reach;r.manual=0
       r.facing=c.facing+wrap(angle-c.facing)*ease(0,.424,t)
       r.stand=mix(r.stand,1,ease(.016,.468,t))
       return false
    }
    if(type==='lesson')return this.mushrooms.guide(r,current,input)
    if(type==='dial')return tickDial(r,current,input,dt)
    if(type==='lather')return latherStep(r,current,input,dt)
    if(current.tap)return turnTap(r,current,input,dt)
    if(type==='puff')return puffStep(r,current,input,dt)
    if(current.push)return pushStep(r,current,input,dt)
    if(type==='nap')return nest(r,current,dt,input)
    if(type==='spring')return windUp(r,current,input)
    if(type==='pot'){
       const {arc,site}=current
       const k=ease(.038,.879,f),u=1-f
       r.pos.x=mix(origin.x,site.x,k)
       r.pos.z=mix(origin.z,site.z,k)
       const high=base+site.rim
       const dest=base+site.y-.052
       const crest=high+arc
       r.pos.y=f<.53?mix(crest,origin.y,(1-f/.53)**2):mix(crest,dest,((f-.53)/.47)**2)
       r.facing=current.facing+wrap(angle-current.facing)*ease(.02,.491,f)
       r.vel.y=f<.53?(crest-origin.y)*2*(1-f/.53)/(.53*duration):(dest-crest)*2*(f-.53)/(.47*.47*duration)
       r.ground=f>=1;r.fallTime=t;r.stand=0;r.landing=0;r.speed=.62;r.walling=false
       if(f===1){
          const below=r.support(r.pos.x,high,r.pos.z)
          r.pos.y=r.groundY=below.floor;r.supportBlock=below.solid;r.surface=below.kind
          r.vel.y=0;r.landing=.739;r.fallTime=0;r.speed=0
          this.interrupt()
       }
       return true
    }
    // Opening a covered pot while perched on its lid lowers the rat
    // onto the rim or broth. Only that brief drop preserves the throw.
    const opening=type==='pitch'&&current.onLid&&t<.39&&r.vel.y<=0&&
       r.supportBlock?.vessel===current.site&&r.pos.y<=origin.y+.004
    if(!r.ground&&!opening||r.jumpBuffer||type==='taste'&&!current.fromLadle&&hypot(input.x||0,input.z||0)>.167||t>=duration){
       this.interrupt()
       return false
    }
    const active=ease(.013,.276,t)*(1-ease(duration-.261,duration,t))
    this.effect=active
    if(type==='pitch'){
       throwPose(r,current,dt)
    }else if(type==='taste'){
       if(current.step)stepToRound(r,current,dt)
       if(current.fromLadle&&this.balance){
          const {seat}=this.balance.motion
          current.x=seat.x;current.y=seat.y-base;current.z=seat.z+.017
          current.facing=r.facing
       }
       if(current.pastry&&t<.593){
          current.x=current.pastry.x;current.y=current.pastry.top-base-.017;current.z=current.pastry.z
       }
       const collect=current.fromMouth?0:ease(.098,.376,t)*(1-ease(.433,.799,t))
       const chewing=current.collect?0:ease(.421,.817,t)*(1-ease(1.312,1.738,t))
       const chew=.5+.5*cos(29.318*t)
       const reward=current.collect?0:ease(.786,1.073,t)*(1-ease(1.319,1.76,t))
       r.facing=current.facing+wrap(angle-current.facing)*ease(0,.327,t)
       if(current.outward!==undefined){
          const turn=ease(.371,.872,t)
          r.facing+=turn*wrap(current.outward-r.facing)
       }
       if(current.aisle){
          const {face,sign}=current.aisle
          const see=ease(1.224,1.917,t)
          r.facing+=see*wrap(face-sign*.23-r.facing)
          current.look=see*(1-ease(2.29,2.97,t))
       }
       r.stand=mix(r.stand,1,active)
       r.bend=mix(r.bend,.841*collect,active)
       r.taste=mix(r.taste,chewing*(.883+.117*chew),active)
       r.savour=mix(r.savour,chewing*.714,active)
       r.inhale=mix(r.inhale,reward,active)
       r.surprise=mix(r.surprise,ease(.298,.672,t)*(1-ease(.729,1.023,t)),active)
       if(current.crumb?.kind==='pepper'&&t>1.254&&!current.sneezed){
          current.sneezed=true;r.emit('sneeze')
          if(current.season)scatter(r,current)
          notify(r,'rattle',{...r.pos},.51)
       }
       r.turn=mix(r.turn,-.151*chewing*sin(8.36*t),active)
       const chord=current.notes
       if(chord?.glow){
          const hold=ease(0,.366,chord.held)
          const sway=sin(chord.age*4.214+chord.id*.33)
          const k=chord.glow
          r.inhale=mix(r.inhale,.973,k*(.506+.39*hold))
          r.savour=mix(r.savour,.941+.033*sway,k*.897)
          r.turn+=k*(.178+.225*hold)*sway
          r.taste+=.059*k*hold*cos(chord.age*4.23)
       }
       r.noseTurn*=1-active
       if(t>.412&&!current.taken){
          current.taken=true
          if(current.collect){
             const plate=current.side&&{index:current.index,side:current.side,dish:current.dish}
             this.provision={food:current.food,source:current.key,plate}
             if(current.cap!==undefined)this.provision.cap=current.cap
             if(current.round)this.provision.round=current.round
          }
          if(current.cap!==undefined)this.mushrooms.take(current.cap)
          if(current.season)pinch(current.season,current)
          if(current.sourceKey)this.dynamics.bite(current,r.pos)
          if(isConfit(current.course)||isCrepe(current.course))current.course.sampled=true
          if(current.site&&!current.fromLadle&&current.crumb?.shape==='broth')r.broth.splash(r,current.site,r.pos.x-current.site.x,r.pos.z-current.site.z,.346)
          this.recent.set(current.key,this.elapsed)
          this.bites.push({x:current.x,y:current.y,z:current.z,food:current.food,crumb:current.crumb,bake:current.bake,oven:current.oven?.key,key:current.key,at:this.elapsed,removed:!!current.collect,side:current.side,index:current.index,angle})
          if(current.key==='block')r.cooking.selection=(r.cooking.selection+1)%boardFoods
       }
       if(t>=.861&&!current.tasted){
          current.tasted=true
          if(current.collect){
             r.emit('carry',flavours[current.food].name)
             return false
          }
          if(current.fromMouth)this.provision=null
          r.emit('taste',current.title||flavours[current.food])
          rememberBite(r,current,input)
       }
       if(current.step)return true
    }else if(type==='paddle'){
       r.bend+=.286*active
       r.taste=mix(r.taste,active,.73)
       r.surprise=active
    }else if(type==='flour'){
       r.bend=.526*active;r.surprise=active
       r.inhale=active;r.stand=1
    }else if(current.roll&&r.speed<.32){
       const paw=ease(.018,.126,t)*(1-ease(.149,.291,t))
       const rock=ease(.154,.239,t)*(1-ease(.239,.481,t))
       r.facing=current.facing+wrap(angle-current.facing)*ease(.008,.184,t)
       r.stand=mix(r.stand,1,rock)
       r.bend=.748*paw
       r.surprise=.422*rock
    }else if(current.kind==='towel'){
       r.stand=mix(r.stand,1,active)
       r.facing=current.facing+wrap(angle-current.facing)*ease(.017,.28,t)
    }else if(r.speed<.32){
       r.facing=current.facing+wrap(angle-current.facing)*ease(.017,.28,t)
       r.bend=.576*active
       r.taste=active*.196
    }
    return false
 }
 advance(r,dt,input){
    this.elapsed+=dt
    const cup=this.prompt?.item?.filling||this.current?.item?.filling||this.focus?.item?.filling
    if(cup||this.cupView){
       const rise=cup&&!r.chef.mounted&&!r.manual&&r.room==='kitchen'&&r.speed<.417
       this.cupView=clamp(this.cupView+dt*(rise?3.42:-3.075))
    }
    // Hold both the rat and the offered cup inside a narrow screen.
    if(this.ladleOffer>this.elapsed||this.ladleView){
       const show=this.ladleOffer>this.elapsed&&r.broth.inside?.i===potSeat&&
          !r.chef.mounted&&!r.manual&&r.ground&&(!this.current||this.current.type==='paddle')
       this.ladleView=clamp(this.ladleView+dt*(show?1.923:-3.26))
    }
    observeCook(r,dt)
    simmerSlice(r,dt)
    peekOver(r,dt)
    if(this.focus){
       this.focus.age+=dt
       const f=this.focus
       if(f.shower){
          if(f.leave||r.manual>0||f.shower!==this.current)f.leave+=dt
          if(f.leave>.376||r.chef.mounted)this.focus=null
       }else if(f.part){
          if(!this.current?.tap&&(f.leave||r.manual>0||r.chef.mounted||!r.ground||r.speed>.213||r.room!=='kitchen'||!f.part.open))
             f.leave+=dt
          if(f.leave>.376||r.chef.mounted)this.focus=null
       }else if(r.manual>0||r.chef.mounted||!r.ground||f.age>(f.plant?2.21:f.basket?1.62:1.36)||!this.current?.push&&r.speed>.627)this.focus=null
    }
    for(const [key,at] of this.recent)if(this.elapsed-at>16.2)this.recent.delete(key)
    while(this.bites.length&&this.elapsed-this.bites[0].at>16.2)this.bites.shift()
    if(this.current?.type==='lather'||this.suds.bubbles.length||this.suds.soap.size)this.suds.advance(r,dt)
    this.mushrooms.advance(r,dt,input)
    this.dynamics.advance(r,dt);this.fixtures.tick(r,dt);this.residue.advance(r,dt)
    if(r.room!=='kitchen'||r.chef.mounted)return
    if(r.ground&&r.speed>1.824){
       for(const b of this.map.near(r.pos.x,r.pos.z)){
          if(!b.prop?.free||b.top<r.pos.y+.013||b.y0>r.pos.y+.081)continue
          const item=this.dynamics.items.get(b.prop.key)
          if(!item||this.dynamics.time-item.bump<.377)continue
          const u=b.x-r.pos.x,w=b.z-r.pos.z,d=hypot(u,w)
          if(d<item.r+.079&&(u*r.vel.x+w*r.vel.z)>.087*d)this.push(r,item,1.24+min(.541,r.speed*.131),true)
       }
    }
 }
}
