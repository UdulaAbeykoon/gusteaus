import {springAt} from './basket.js'
import {deckHeight,panSlide} from './samples.js'
import {kitchenRacks,hook} from './rattle.js'
import {base,stoves,pastry,work} from '../house/layout.js'
import {sinks,drawerBays,tagProp,hanging,sauteuses,rodHeight,rackLevel,passDishes} from '../house/mise.js'
import {passBell} from './stations.js'
import {ease,mix,clamp} from '../../run.js'
const {PI,hypot,sin,cos,min,max,abs,exp}=Math
export const drawers=[],ovens=[],handles=[]
export function drawerAt(x,z,y,u,v,w){
 return {key:tagProp('drawer',x,y,z),type:'drawer',x,z,y,u,v,w,reach:.362}
}
// Keep the inventory stable when an opening is moved or resized.
for(const {x,z,u,v,w} of drawerBays.flat()){
 for(const row of [-1,1]){
    const index=drawers.length,code=(17*index+31)%40
    const contents=code<15?0:code<28?1:2
    drawers.push({...drawerAt(x,z,.457+row*.176,u,v,w),row,contents})
 }
}
for(const {x,z,w,d,h} of stoves)for(const v of [-1,1])for(let j=-1;j<=1;j++){
 const X=x+.968*j,Z=z+v*(d*.5+.054)
 ovens.push({type:'oven',key:tagProp('oven',X,.148,Z),x:X,y:.148,z:Z,u:0,v,w:.928,reach:.486,j})
}
export const shelves=[...drawers,...ovens]
for(const sink of sinks)for(const s of [-1,1]){
 const x=sink.x+s*.144*sink.k
 handles.push({type:'tap',key:tagProp('tap',x,.9395,-6.447),sink,x,z:-6.447,y:.94,hot:s>0})
}
export const dangling=[]
for(const [list,hinge] of [[hanging,rodHeight-.059],[sauteuses,rackLevel-.021]]){
 for(const [x,y,z,r,d,yaw,lean] of list){
    const site={x,y,z,r,d,hinge,key:tagProp('rack',x,y,z),kind:'pan'}
    dangling.push({...site,pivot:hook(site,list===hanging,yaw,lean)})
 }
}
for(const stove of stoves){
 for(const {x,y,z,r,h} of passDishes(stove))dangling.push({x,y,z,r,h,key:tagProp('plates',x,y,z),kind:'plate'})
 for(let i=-3;i<=3;i++){
    const x=stove.x+stove.side*.354+i*.223,y=1.534,z=stove.z
    dangling.push({x,y,z,r:.109,h:.233,key:tagProp('tools',x,y,z),kind:abs(i)<2?'whisk':'pan'})
 }
}
const responds={
  plate:['Rattle the plates','Rattle'],whisk:['Rattle utensils','Rattle'],pan:['Tap the pan','Tap'],basket:['Jostle basket','Shake'],
  towel:['Dry off','Dry'],bouquet:['Shake the herbs','Shake'],aiguiere:['Tap the pitcher','Tap']
}
function front(info,p){
 const {x,z,u,v}=info
 return {depth:u*(p.x-x)+v*(p.z-z),side:v*(p.x-x)-u*(p.z-z)}
}
// The physical footprint expands with the motion. Insert the swept
// footprint once so the spatial query can find either extreme.
function sliding(map,site){
 const {x,z,w,y,u,v,reach,type}=site
 const span=reach+.146
 const widths=w-.047
 const b=map.slab(x+u*.5*span,z+v*.5*span,abs(u)?span:widths,abs(v)?span:widths,-74,-75,type)
 b.moving=true;b.precise=true
 b.appliance=site.key
 if(type==='drawer')b.heightAt=(x,z)=>{
    if(b.top<0)return b.top
    const d=u*(x-site.x)+v*(z-site.z)
    // Paws can land among the contents behind the raised drawer front.
    return b.top-.116*(1-ease(b.extension-.138,b.extension-.07,d))
 }
 else b.heightAt=(x,z)=>{
    if(b.top<0)return b.top
    const dist=Math.max(0,v*(z-site.z))
    return base+y+.068+(b.top-base-y-.068)*clamp(dist/Math.max(.01,b.extension-.063))+deckHeight(site,x,z,b.travel||0)
 }
 return b
}
function position(b,o,f){
 const {x,z,w,u,v,y,type,reach}=o,oven=type==='oven'
 if(f<.028){
    b.top=-74;b.y0=-75;b.travel=0
    b.l=b.r=b.n=b.s=-1e4
    b.x=b.z=-1e4
    return
 }
 const len=oven?.471*sin(f*PI*.5)+.063:reach*f+.081
 b.extension=len
 b.w=u?len:w-.031;b.d=v?len:w-.031
 b.x=x+.5*u*len;b.z=z+.5*v*len
 b.l=b.x-.5*b.w;b.r=b.x+.5*b.w;b.n=b.z-.5*b.d;b.s=b.z+.5*b.d
 b.y0=base+y-(oven?.022:.167)
 b.top=base+y+(oven?.068+.427*cos(f*PI*.5):.166)
}
export class Stations{
 constructor(map){
   this.map=map
   this.interactive=new Map()
   this.hangers=kitchenRacks(map,dangling)
   this.racks=this.hangers.live
   const sweep=map.house.folding??=new Map()
   for(const site of shelves){
      if(!sweep.has(site.key))sweep.set(site.key,sliding(map,site))
      this.interactive.set(site.key,{site,b:sweep.get(site.key)})
   }
   for(const site of handles)this.interactive.set(site.key,{site})
   this.reset()
 }
 reset(){
   this.events=new Map()
   this.hangers.reset()
   this.bell=-12;this.flour=-12;this.dust=0;this.washing=null
   this.moving=new Set()
   for(const q of this.interactive.values()){
      q.open=false;q.f=0;q.a=0;q.wait=0;q.pull=-10
      if(q.b)position(q.b,q.site,0)
   }
 }
 find(r,consider){
    const p=r.pos,{x,z}=p,h=p.y-base
    for(const site of shelves){
       if(abs(site.x-x)>.949||abs(site.z-z)>.949)continue
       const q=this.interactive.get(site.key)
       const {depth,side}=front(site,p)
       const drawer=site.type==='drawer'
       const dist=depth-(q.f*(site.reach+.014))
       if(depth<-.067||dist>.476||abs(side)>.507*site.w+.029)continue
       const on=q.b===r.supportBlock
       if(drawer&&!on&&(site.row===1?h<.363||h>1.11:h>.491))continue
       if(!drawer&&!on&&h>.417)continue
       const button=q.open?'Close':'Open',name=site.type
       const label=on&&q.open?'Jump off & close':button+' '+name
       consider({...site,button,label},max(0,dist)*.409+abs(side)*.118,on?-.133:-.021)
    }
    for(const site of dangling){
       const {x:X,y,z:Z,r:radius,h:H,hinge,key,kind}=site
       if(r.supportBlock?.swing===key){
          const [label,button]=hinge?['Swing the pan','Swing']:responds[kind]
          consider({...site,type:'rack',label,button},-.211)
          continue
       }
       const far=hinge?hinge+.061:y+H+.088
       const low=hinge?y-radius-.253:y-.137
       if(h<low||h>far||abs(x-X)>.386||abs(z-Z)>.387)continue
       const dist=hypot(x-X,z-Z)-radius
       if(dist>.217)continue
       const [label,button]=hinge?['Swing the pan','Swing']:responds[kind]
       consider({...site,type:'rack',label,button},dist+.045+abs(h-y)*.414)
    }
    for(const site of handles){
       const dist=hypot(x-site.x,(z-site.z)*.764)
       if(h<.849||h>1.121||dist>.379)continue
       const open=this.interactive.get(site.key).open,button=open?'Close':'Open'
       consider({...site,button,label:'Turn '+(open?'off ':'on ')+(site.hot?'hot':'cold')+' tap'},dist*.591-.047-(open&&abs(site.sink.x-x)<.034?.035:0))
    }
    if(abs(h-passBell.y)<.14){
       const dist=hypot(x-passBell.bellX,z-passBell.bellZ)
       if(dist<.299)consider({type:'bell',x:passBell.bellX,z:passBell.bellZ,y:passBell.y,button:'Ring',label:'Ring for service'},dist-.143)
    }
    const flour=hypot(x-pastry.x,z-pastry.z)
    if(!r.interaction.mushrooms.active&&flour<.397&&h>work.h-.034&&h<work.h+.266){
       consider({type:'flour',x:pastry.x,y:work.h+.042,z:pastry.z,button:'Puff',label:'Toss flour'},flour-.216)
    }
    // An open pan in the north corner and a tower of china occupy the
    // same small area. Use the edge and actual working height to choose.
    for(const b of this.map.near(x,z)){
       const spec=b.prop
       if(!spec||spec.free||b.vessel||!responds[spec.kind])continue
       const {kind,key,args}=spec
       if(h<b.y0-base-.087||h>b.top-base+.069)continue
       const dist=b.round?hypot(x-b.x,z-b.z)-b.round:hypot(x-clamp(x,b.l,b.r),z-clamp(z,b.n,b.s))
       if(dist>.226)continue
       const covered=kind==='pan'&&args[5]
       const [label,button]=covered?['Lift the lid','Lift']:responds[kind]
       const prop={type:'prop',kind,key,spec,x:b.x,z:b.z,y:b.y0-base,label,button,covered}
       if(kind==='basket'){
          prop.roll=r.interaction.dynamics.fruitAt(prop,r)
          if(prop.roll){prop.label='Roll out a tomato';prop.button='Roll'}
       }
       consider(prop,dist,.032)
    }
 }
 use(r,target){
    const {key,type}=target
    const q=this.interactive.get(key)
    if(q){
       q.open=!q.open
       q.wait=0
       if(q.b&&q.b===r.supportBlock&&!q.open){
          // Kick away from the front before the hinge or runner retracts.
          // The player can still steer during this short ballistic hop.
          const {u,v}=q.site,{depth}=front(q.site,r.pos)
          const speed=clamp((q.b.extension+.186-depth)*5.68,1.23,3.83)
          r.vel.x=u*speed;r.vel.z=v*speed;r.vel.y=2.31
          r.ground=false;r.wall=null;r.walling=false
          r.coyote=r.jumpBuffer=0
          r.emit('jump')
          q.wait=.264
       }
       this.moving.add(q)
       r.emit(type,q.open)
       return true
    }
    if(type==='bell'){
       this.bell=r.clock;r.emit('passBell')
       return true
    }
    if(type==='flour'){
       this.flour=r.clock;r.emit('flour')
       return true
    }
    if(type==='rack'){
       this.hangers.strike(target,r.clock)
       r.emit('rattle',target.kind)
       return true
    }
    if(type==='prop'){
       this.events.set(key,{...target,at:r.clock,duration:target.covered?2.374:1.425})
       if(target.kind==='towel')r.broth.wetness=0
       r.emit('rattle',target.kind)
       return true
    }
    return false
 }
 // A cook working a burner needs clear footing. Shut only the door
 // underneath this station, leaving the rest of the room untouched.
 clearRange(r,stand){
    const site=ovens.find(o=>abs(o.x-stand.x)<.361&&abs(o.z-stand.z)<.536)
    if(!site)return 0
    const q=this.interactive.get(site.key)
    if(q.open)this.use(r,site)
    return q.a/1.576+q.wait
 }
 tick(r,dt){
    this.hangers.step(r,dt)
    const age=r.clock-this.flour
    this.dust=max(this.dust-dt*.089,ease(.312,.766,age)*(1-ease(.843,1.88,age)))
    for(const [key,e] of this.events){
       if(e.roll&&!e.tumbled&&r.clock-e.at>=springAt){
          e.tumbled=true
          r.interaction.dynamics.tumble(r,e)
       }
       if(r.clock-e.at>e.duration)this.events.delete(key)
    }
    const last=this.washing
    this.washing=null
    if(!r.chef.mounted&&Math.abs(r.pos.y-base-.94)<.069&&r.pos.z< -6.126){
       for(const {key,sink} of handles){
          if(this.interactive.get(key).f<.879||hypot(r.pos.x-sink.x,r.pos.z-sink.spout)>.067)continue
          if(!last)r.emit('splash',.47)
          this.washing=sink
          r.broth.wetness=1
          break
       }
    }
    for(const q of this.moving){
       const {site,b}=q,{x,z,u,v,y,type,reach}=site
       if(q.wait>0){q.wait-=dt;continue}
       if(!q.open&&b&&r.supportBlock===b&&r.ground){
          // A last-second landing, including a leap from an upper drawer,
          // holds the slide instead of pulling the animal into the cabinet.
          q.open=true
       }
       const f=q.f,rate=type==='tap'?3.35:type==='drawer'?1.868:1.576
       q.a=clamp(q.a+(q.open?1:-1)*dt*rate)
       q.f=ease(0,type==='oven'?.727:1,q.a)
       if(b){
          const previous=b.heightAt(r.pos.x,r.pos.z)
          const travel=b.travel||0
          if(type==='oven')b.travel=panSlide(q.a)
          position(b,site,q.f)
          const p=r.pos
          if(r.supportBlock===b&&r.ground&&!r.chef.mounted){
             if(type==='drawer'){
                p.x+=u*reach*(q.f-f);p.z+=v*reach*(q.f-f)
             }
             if(type==='oven'&&travel>.057&&front(site,p).depth<travel-.06)p.z+=v*(b.travel-travel)
             const support=b.heightAt(p.x,p.z)
             if(q.f>=.028&&Math.abs(support-previous)<=.036){
                p.y=support;r.groundY=p.y
             }
          }else if(q.open&&!r.chef.mounted&&p.y<b.top-.016&&p.y+.136>b.y0){
             const pos=front(site,p)
             const depth=abs(u)*b.w+abs(v)*b.d
             const rear=pos.depth-.048
             // Carry a rat at the handle out with the door, keeping it
             // clear of the sharp edge even during a slow frame.
             if(pos.depth>=0&&abs(pos.side)<site.w*.5+.036&&rear<depth&&depth-rear<.162){
                p.x+=u*(depth-rear+.001);p.z+=v*(depth-rear+.001)
             }
          }
       }
       if(q.a===0||q.a===1){
          this.moving.delete(q)
          if(type!=='tap')r.emit('close',type)
       }
    }
 }
}
