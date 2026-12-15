import {filling,scoop,rockCups} from './ramekins.js'
import {loosen,sprinkle} from './seasoning.js'
import {springAt,tipBasket} from './basket.js'
import {decant,uncork} from './decant.js'
import {notify,reactions} from './attention.js'
import {pinMotion} from './utensils.js'
import {World,Body,Box,Sphere,Cylinder,Vec3,SAPBroadphase,Quaternion,ObjectCollisionMatrix} from 'cannon-es'
import {base,depth,east,pass,pastry} from '../house/layout.js'
import {mix,ease,clamp} from '../../run.js'
const {min,max,cos,sin,abs,hypot,PI,sqrt}=Math
const V=(x=0,y=0,z=0)=>new Vec3(x,y,z)
const fixed=1/144,basketGroup=2
const diningEdge=pass-.184
const limits={n:-depth-.114,s:depth+.114,l:diningEdge,r:east+.114}
const inside=b=>!b.moving&&b.n<=limits.s&&b.s>=limits.n&&b.l<=limits.r&&b.r>=limits.l&&b.y0<base+3.791&&b.top>=base-.037
const S=Body.SLEEPING
// Nearly all the room is fixed furniture. Skip sleeping/sleeping pairs
// without changing the order in which contacts reach the solver.
class ServiceSweep extends SAPBroadphase{
 collisionPairs(world,first,second){
    if(this.dirty){this.sortList();this.dirty=false}
    const axis=this.axisList,n=axis.length
    const moving=this.awake??=[]
    moving.length=0
    for(let i=0;i<n;i++){
       const body=axis[i]
       if(body.type!==Body.STATIC&&body.sleepState!==S)moving.push(i)
    }
    let k=0
    for(let i=0;i<n;i++){
       const a=axis[i]
       const live=moving[k]===i
       if(live)k++
       for(let p=live?i+1:k;p<(live?n:moving.length);p++){
          const b=axis[live?p:moving[p]]
          if(!this.needBroadphaseCollision(a,b))continue
          if(!SAPBroadphase.checkBounds(a,b,0))break
          if(a.aabb.overlaps(b.aabb))this.intersectionTest(a,b,first,second)
       }
    }
 }
}
function ordinary(b){
 const h=b.top-b.y0
 if(b.round)return new Cylinder(b.round,b.round,h,b.round>.17?16:10)
 return new Box(V(b.w/2,h/2,b.d/2))
}
const edible=new Set(['tomato','lemon','carrot','garlic','clove','long','crescent','cheese','butter'])
const weights={pepper:.322,cruet:.67,tomato:.108,lemon:.087,garlic:.06,carrot:.064,clove:.021,long:.239,prepCup:.163,jug:.432}
function dimensions(item){
 const {spec,rest:b}=item,{kind,args:[x,y,z,u,v,a]}=spec
 let h=b.top-b.y0,r=b.round||Math.min(b.w,b.d)/2
 let mass=weights[kind]||.122
 const center={x,y:y+h*.5,z}
 const parts=[]
 const lift=(shape,dx=0,dy=0,dz=0)=>parts.push([shape,V(dx,dy,dz)])
 if(kind==='cruet'){
   h=u||.269;r=h*.147
   center.y=y+.372*h
   lift(new Cylinder(.979*r,r,h*.565,18),0,h*.2825-h*.372)
   lift(new Sphere(r*.812),0,h*.548-h*.372)
   lift(new Cylinder(.336*r,.357*r,.342*h,10),0,h*(.835-.372))
   lift(new Sphere(.296*r),0,h*(.994-.372))
 }else if(kind==='pepper'){
   center.y=y+h*.441
   lift(new Cylinder(.786*r,.976*r,.218*h,14),0,-.332*h)
   lift(new Cylinder(.481*r,.67*r,.516*h,12),0,-.013*h)
   lift(new Sphere(r*.963),0,h*.361)
 }else if(kind==='carrot'){
   center.y=y+u*.996
   for(let i=-2;i<=2;i++){
      const d=.175*i*v
      lift(new Sphere(u*(.844-.139*i)),d*sin(a),0,d*cos(a))
   }
 }else if(kind==='lemon'||kind==='tomato'||kind==='garlic'||kind==='clove'){
   const radius=kind==='tomato'?u*.842:kind==='lemon'?(u||.034)*1.017:h*.492
   center.y=y+radius
   lift(new Sphere(radius))
   if(kind==='lemon'){
      const theta=.854+.52*sin(196*x+77*z)
      for(const d of [-1,1])lift(new Sphere(radius*.771),d*radius*.578*cos(theta),0,-d*radius*.578*sin(theta))
   }
   if(kind==='tomato')for(let j=0;j<3;j++){
      lift(new Sphere(radius*.78),.353*radius*cos(j*2.094),0,.353*radius*sin(j*2.094))
   }
 }else if(kind==='prepCup'){
   // The foot is narrower than the rim. A straight cylinder would
   // balance the real bowl a centimetre above the tilted marble.
   lift(new Cylinder(.993*r,.789*r,h,24))
 }else if(kind==='jug'){
   lift(new Cylinder(r*.958,r*.852,.624*h,14),0,-.188*h)
   lift(new Sphere(r*.799),0,.083*h)
   lift(new Cylinder(.724*r,.692*r,.324*h,11),0,.308*h)
 }else lift(ordinary(b))
 return {center,h,r,mass,parts}
}

export const liquidName=spec=>spec.kind!=='cruet'?'':spec.args[4]===0x531f19||spec.x<0&&spec.z>0||spec.x===.806?'wine':'oil'
function record(b){
 const spec=b.prop,rest=b.looseRest??={...b}
 const item={b,spec,rest,liquid:liquidName(spec)}
 const dims=dimensions(item)
 return {...item,...dims,origin:V(dims.center.x,dims.center.y,dims.center.z)}
}
// Match the rotating cylinder and the moving hands. A bottle knocked
// towards the baker must hit the end of the pin, even in mid-stroke.
function rollingPin(world){
 const pin=new Body({mass:0,type:Body.KINEMATIC,allowSleep:false})
 const {radius,x}=pastry
 pin.addShape(new Cylinder(radius,radius,.328,22),V(),new Quaternion().setFromAxisAngle(V(0,0,1),-PI/2))
 for(const s of [-1,1]){
    pin.addShape(new Sphere(.045),V(.211*s,.009,.001))
    pin.addShape(new Sphere(.028),V(.244*s,.001,.002))
    pin.addShape(new Sphere(.039),V(.207*s,.043,-.041))
 }
 world.addBody(pin)
 let last=-1
 return (r,t)=>{
    const {fixtures,balance}=r.interaction
    const stop=reactions(r)[1]?.stop
    const park=r.interaction.mushrooms?.position?.settle
    const at=pinMotion(t,t-fixtures.flour,stop,balance,park)
    const dt=t-last
    // Supply the instantaneous surface velocity to the friction solver.
    const old=dt>0&&dt<.034?pinMotion(t-fixed,t-fixed-fixtures.flour,stop,balance,park):at
    pin.position.set(x,old.y,old.z)
    pin.quaternion.setFromAxisAngle(V(0,1,0),old.yaw)
    pin.velocity.set(0,(at.y-old.y)/fixed,(at.z-old.z)/fixed)
    const roll=pin.velocity.z/radius
    pin.angularVelocity.set(roll*cos(at.yaw),(at.yaw-old.yaw)/fixed,-roll*sin(at.yaw))
    pin.aabbNeedsUpdate=true;world.broadphase.dirty=true
    last=t
    return pin
 }
}
export class Pantry{
 constructor(map){
    this.map=map
    this.items=new Map()
    this.baskets=new Map()
    this.geometry=[]
    this.dirty=new Set()
    for(const b of map.colliders){
       if(!inside(b)&&!b.prop?.nest)continue
       if(b.prop?.free){
          const item=record(b)
          this.items.set(b.prop.key,item)
          const key=b.prop.nest
          if(key){
             if(!this.baskets.has(key))this.baskets.set(key,[])
             this.baskets.get(key).push(item)
          }
       }
       else if(!['hand','chef','shoe','leg','pin','hood','flue'].includes(b.kind))this.geometry.push(b)
    }
    this.mills=Array.from(this.items.values()).filter(o=>o.spec.kind==='pepper')
    this.reset()
 }
 reset(){
    this.rocking=new Set()
    this.seasoning=[];this.shaking=new Set()
    this.puddles=[];this.pouring=new Set();this.active=false;this.time=0;this.overflow=0;this.impacts=[];this.tangle=false
    this.pin=null;this.nearPin=false
    if(this.world)this.world=null
    this.dirty.clear();this.tasted=new Map()
    for(const item of this.items.values()){
       const {b,rest}=item,prev={l:b.l,r:b.r,n:b.n,s:b.s}
       Object.assign(b,rest);if(!rest.round)delete b.round
       item.stowed=!!item.spec.nest
       if(item.stowed){
          // The basket supplies one continuous landing until release.
          b.top=base-44;b.y0=base-45
       }
       this.map.move(b,prev)
       item.body=null;item.moves=0;item.changed=false;item.motion=0
       if(item.spec.kind==='prepCup')item.filling=filling(item.spec.args[4])
       item.season=null;item.landed=-1;item.knocked=-1;item.spill=item.stream=null;item.lastHit=-2
       item.bump=-2;item.shift=0;item.version=0;item.rim=null
    }
 }
 // Store a bite on the original rigid body. A lemon can roll and a
 // basket tomato can fall before the next frame is actually drawn.
 bite({sourceKey,x,y,z},player){
    const item=this.items.get(sourceKey)
    if(item?.filling)return scoop(this,item,x,z)
    if(!item||!edible.has(item.spec.kind))return
    const dx=player.x-x,dz=player.z-z,span=max(.00001,hypot(dx,dz))
    const direction=V(dx/span,.824,dz/span)
    direction.normalize()
    let p=V(x,y,z)
    if(item.body&&item.changed){
       const q=item.body.quaternion.conjugate()
       p=q.vmult(p.vsub(item.body.position)).vadd(item.origin)
       q.vmult(direction,direction)
    }
    const up=V(0,1,0)
    if(item.body&&item.changed)item.body.quaternion.conjugate().vmult(up,up)
    this.tasted.set(sourceKey,{p,direction,up})
 }
 wake(item){
    if(!item.body)return
    if(item.filling)this.rocking.add(item)
    this.active=true;this.dirty.add(item);item.changed=true
 }
 init(){
    if(this.world)return
    const world=new World({gravity:V(0,-9.81,0),allowSleep:true})
    this.world=world
    world.broadphase=new ServiceSweep(world)
    // Only a handful of pairs touch. A dense table would clear 138,601
    // entries on each of the 144 steps per second, including static pairs.
    world.collisionMatrix=new ObjectCollisionMatrix()
    world.collisionMatrixPrevious=new ObjectCollisionMatrix()
    world.solver.iterations=14
    world.solver.tolerance=.00009
    Object.assign(world.defaultContactMaterial,{friction:.357,restitution:.131,
       contactEquationStiffness:2e7,contactEquationRelaxation:3.05,frictionEquationStiffness:1e6})
    const obstacle=(shape,x,y,z,collisionFilterGroup=1)=>{
       const body=new Body({mass:0,position:V(x,y,z),shape,collisionFilterGroup})
       world.addBody(body)
    }
    // Simplified static shapes come directly from the playable map.
    // A lip at the hidden edge keeps the contents in the restaurant.
    for(const b of this.geometry){
       if(b.top-b.y0<.003||b.w<.003||b.d<.003||b.kind==='tile')continue
       obstacle(ordinary(b),b.x,(b.top+b.y0)*.5-base,b.z,b.kind==='basket'?basketGroup:1)
    }
    obstacle(new Box(V(12,.061,11)),0,-.061,0)
    for(const x of [limits.l,limits.r])obstacle(new Box(V(.071,3,8)),x,2,0)
    for(const z of [limits.n,limits.s])obstacle(new Box(V(10,3,.071)),0,2,z)
    for(const item of this.items.values()){
       const {origin,mass,parts}=item
       const body=item.body=new Body({mass,position:origin,linearDamping:.226,
          angularDamping:item.liquid?.626:.751,allowSleep:true,sleepTimeLimit:.29,sleepSpeedLimit:.164})
       for(const [shape,p] of parts)body.addShape(shape,p)
       body.addEventListener('wakeup',()=>this.wake(item))
       body.addEventListener('collide',e=>{
          const impulse=abs(e.contact.getImpactVelocityAlongNormal())
          if(impulse<.421||this.time-item.lastHit<.076)return
          item.lastHit=this.time
          this.impacts.push({kind:item.spec.kind,value:min(1,impulse/3),x:body.position.x,z:body.position.z})
       })
       if(item.stowed)body.collisionFilterMask=0
       world.addBody(body);body.sleep()
    }
    this.pin=rollingPin(world)
 }
 // Nudge the fruit at the leading edge first. When the rat stands on
 // the wicker the direction of travel is whatever they are facing.
 fruitAt(target,r){
    const stock=this.baskets.get(target.key)
    if(!stock)return
    const {x,z}=target
    const u=x-r.pos.x,v=z-r.pos.z
    const close=r.supportBlock?.prop?.key===target.key||hypot(u,v)<.086
    const a=close?r.facing:Math.atan2(u,-v)
    const dx=sin(a),dz=-cos(a)
    let fruit=null,best=-Infinity
    for(const item of stock){
       if(!item.stowed)continue
       const along=(item.spec.x-x)*dx+(item.spec.z-z)*dz
       const apart=hypot(item.spec.x-r.pos.x,item.spec.z-r.pos.z)
       const weight=along-.89*max(0,.116-apart)
       if(weight>best){fruit=item;best=weight}
    }
    return fruit&&{fruit,dx,dz}
 }
 tumble(r,event){
    const {fruit:item,dx,dz}=event.roll
    if(!item.stowed)return
    this.init()
    const {body,origin,spec}=item
    // Begin on the rocking surface. Clear its rolled lip, then let the
    // same contact solver as the loose lemons and jars take the weight.
    const R=event.spec.args[3]||.179
    const run=(event.x-spec.x)*dx+(event.z-spec.z)*dz+R+.042
    const speed=1.162+.471*clamp(run/.282)
    const {rx,rz,lift}=tipBasket(event.roll,springAt,R)
    const pivot=V(event.x,event.y,event.z)
    body.quaternion.setFromEuler(rx,0,rz,'YXZ')
    body.quaternion.vmult(origin.vsub(pivot),body.position)
    body.position.vadd(pivot,body.position)
    body.position.y+=lift
    body.collisionFilterMask=~basketGroup
    body.velocity.set(dx*speed,.863+.327*clamp(run/.241),dz*speed)
    body.angularVelocity.set(dz*12.43,1.76,-dx*12.43)
    item.stowed=false
    item.bump=this.time;item.moves++
    item.rim=this.time
    body.aabbNeedsUpdate=true
    body.wakeUp();this.wake(item)
    this.sync(item)
    r.emit('rollOut')
 }
 nudge(item,dx,dz,speed=1,raised=true,height){
    if(!item||item.stowed||this.time-item.bump<.106)return false
    this.init()
    const {body,h,mass}=item
    const d=max(.0001,hypot(dx,dz))
    const over=item.liquid||item.spec.kind==='pepper'
    const level=body.quaternion.vmult(V(0,1,0)).y
    const lift=raised?.081:.026
    const power=mass*speed*(over&&level>.36?.868:1.036)
    const F=V(power*dx/d,lift*power,power*dz/d)
    const offset=V(0,height===undefined?h*(over?.449:.231)*max(.217,level):height-h*(item.filling?.5:item.spec.kind==='pepper'?.441:.372),0)
    body.wakeUp()
    body.applyImpulse(F,offset)
    this.wake(item)
    item.bump=this.time;item.moves++
    return true
 }
 // Map a point in the model's original metre coordinates to the moved
 // bottle. The centre of mass is much lower than the geometric centre.
 transform(item,x,y,z){
    const p=V(x,y,z)
    if(!item.body)return p
    return item.body.pointToWorldFrame(p.vsub(item.origin))
 }
 below(x,y,z,item){
    let high=0
    for(const b of this.map.near(x,z)){
       if(b===item?.b||b.prop?.free||b.moving||b.top-base>y+.003||b.top-base<=high)continue
       if(b.l>x||b.r<x||b.n>z||b.s<z||b.round&&hypot(b.x-x,b.z-z)>b.round)continue
       high=b.top-base
    }
    return high
 }
 sync(item){
    const {body,b,spec,rest}=item
    const prev={l:b.l,r:b.r,n:b.n,s:b.s}
    const pos=body.position
    body.updateAABB()
    const {lowerBound:l,upperBound:h}=body.aabb
    if(!Number.isFinite(l.x+h.z+pos.y)||h.y<-.03){
       body.position.copy(item.origin);body.quaternion.set(0,0,0,1);body.sleep()
       Object.assign(b,rest)
    }else{
       const lean=body.quaternion.vmult(V(0,1,0)).y
       Object.assign(b,{x:(l.x+h.x)*.5,z:(l.z+h.z)*.5,y0:l.y+base,top:h.y+base,l:l.x,r:h.x,n:l.z,s:h.z,w:h.x-l.x,d:h.z-l.z})
       if(abs(lean)>.916||b.kind==='fruit')b.round=rest.round
       else delete b.round
       item.shift=pos.distanceTo(item.origin)
       if(item.shift>.018&&spec.kind==='tomato'&&spec.x>.27&&spec.x<.41&&spec.z>3.452&&spec.z<3.63)this.tangle=true
    }
    this.map.move(b,prev)
    item.version++
 }
 advance(r,dt){
    this.time+=dt
    const moving=this.active||this.nearPin
    if(!moving&&!this.pouring.size&&!this.shaking.size&&!this.rocking.size)return
    this.overflow+=dt
    if(this.overflow<fixed)return
    let energy=false
    while(this.overflow>=fixed){
       const t=r.clock-this.overflow+fixed
       if(moving){
          const pin=this.pin(r,t)
          if(!this.active){
             pin.updateAABB()
             for(const item of this.dirty){
                if(item.body.aabbNeedsUpdate)item.body.updateAABB()
                if(pin.aabb.overlaps(item.body.aabb)){this.active=true;break}
             }
          }
          if(this.active){
             for(const item of this.dirty){
                if(item.rim==null)continue
                if(this.time-this.overflow-item.rim>.068){
                   item.body.collisionFilterMask=-1
                   item.rim=null
                }
             }
             this.world.step(fixed)
          }
          for(const item of this.dirty){
             loosen(this,r,item,t)
             if(!uncork(this,item,t))continue
             notify(r,'bottle',{x:item.body.position.x,y:item.body.position.y+base,z:item.body.position.z})
             r.emit('spill',item.liquid)
          }
       }
       if(this.shaking.size)sprinkle(this,t,fixed)
       if(this.rocking.size)rockCups(this,r,t,fixed)
       if(this.pouring.size)decant(this,t,fixed)
       this.overflow-=fixed
    }
    if(!moving)return
    for(const item of this.dirty){
       const body=item.body
       if(!item.motion&&body.sleepState===S&&item.version)continue
       item.motion=body.sleepState===S?0:1
       if(item.motion)energy=true
       this.sync(item)
    }
    if(this.impacts.length){
       const hit=this.impacts.reduce((a,b)=>a.value>b.value?a:b)
       if(hypot(hit.x-r.pos.x,hit.z-r.pos.z)<4.1)r.emit('clatter',hit)
       this.impacts.length=0
    }
    this.active=energy
    this.nearPin=false
    for(const {b} of this.dirty){
       if(b.r>pastry.x-.289&&b.l<pastry.x+.289&&b.n<pastry.z+.146&&b.s>pastry.z-.179&&
          b.top>base+.948&&b.y0<base+1.113){this.nearPin=true;break}
    }
 }
}
