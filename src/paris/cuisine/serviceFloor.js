import {base,pass,east,west,depth,work} from '../house/layout.js'
import {lift} from '../house/lift.js'
import {route as trayRoute} from './orders.js'
import {serviceStep} from '../house/promenade.js'
import {clamp} from '../../run.js'
const {cos,sin,sqrt,abs,hypot,PI,max,min}=Math
export const startCook={x:-.418,z:2.451,a:.163}
export const rendezvous={x:-.097,y:base+work.h,z:3.156,facing:-.336,yaw:-.537,pitch:-.312}
export const diff=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
export function walkerToRoom(q,x,z){
 return {x:q.x+x*cos(q.a)+z*sin(q.a),z:q.z-x*sin(q.a)+z*cos(q.a)}
}
export function relativeTo(q,p){
 const dx=p.x-q.x,dz=p.z-q.z
 return {x:dx*cos(q.a)-dz*sin(q.a),z:dx*sin(q.a)+dz*cos(q.a)}
}

// Keep each part in the same moving grids as the loose tableware. The
// last position stays solid when the rat jumps down in either room.
export function cookBounds(map){
 if(map.house.linguini)return map.house.linguini
 const pieces=[]
 function part(name,r,u,y,v,h,round=true){
    const b=map.slab(0,0,2*r,2*r,base-42,base-43,name),prev={}
    b.moving=true;b.person='linguini';b.precise=true;b.w=b.d=2*r
    if(round)b.round=r
    pieces.push((q)=>{
       const {x,z}=walkerToRoom(q,u,v)
       prev.l=b.l;prev.r=b.r;prev.n=b.n;prev.s=b.s
       b.x=x;b.z=z;b.l=x-r;b.r=x+r;b.n=z-r;b.s=z+r
       b.y0=base+y;b.top=b.y0+h
       map.move(b,prev)
    })
 }
 for(const s of [-1,1]){
    for(let j=0;j<3;j++)part('shoe',j===2?.064:.069,s*(.105+.007*j),0,.067*j-.026,.134-j*.023)
    part('leg',.05,s*.097,.112,-.004,.464)
 }
 part('chef',.188,0,.532,.012,.449)
 part('chef',.16,0,.969,.074,.443)
 part('chef',.119,0,1.379,.115,.213)
 part('chef',.122,0,1.535,.176,.227)
 part('chef',.099,0,1.747,.238,.285)
 for(const s of [-1,1])part('chef',.086,s*.201,.985,.074,.414)
 return map.house.linguini=q=>{for(const update of pieces)update(q)}
}
export const bounds={l:west+.31,r:east-.291,n:-depth+.303,s:depth-.298}
export function furniture(map){
 if(map.house.humanBlocks)return map.house.humanBlocks
 // Most of the tiny tableware, chair details and overhead lights are
 // irrelevant to a standing person's walking radius. Keep raised shelves
 // and other people's workspaces in the map.
 const solids=map.colliders.filter(b=>b.r>west-.1&&b.l<east+.1&&b.n<depth&&b.s>-depth&&
    b.top>base+.142&&b.y0<base+2.071&&!b.moving&&(
    b.kind==='range'||b.kind==='counter'||b.kind==='prep'||b.kind==='step'||b.kind==='wall'||b.kind==='door'||
    b.kind==='oven'||b.kind==='hearth'||b.kind==='chef'||b.kind==='wall'||b.kind==='trolley'||b.kind==='window'||
    b.kind==='drape'||b.kind==='sill'||b.kind==='post'||b.kind==='shelf'&&b.w>.56||b.kind==='tile'||b.kind==='leg'||
    b.kind==='station'||b.kind==='marble'||b.kind==='grate'||b.kind==='column'||b.kind==='linen'||b.kind==='seat'||b.kind==='chair'))
 // The lift is for the rat. Stop the chef at the sill, including the
 // corners of the projecting brass doorframe.
 const {x,z,hx,hz}=lift
 solids.push({kind:'shaft',x,z,l:x-hx,r:x+hx,n:z-hz-.072,s:z+hz+.069})
 return map.house.humanBlocks=solids
}
// At human height both waiters and a loaded tray occupy the passage.
// Sample the same footsteps used for the serving rigs, even if they are
// beyond the camera. The rest of the time the footprints stay offstage.
export function serviceTraffic(){
 const lanes=[]
 const block=r=>{
    const b={l:99,r:99,n:99,s:99,x:99,z:99,round:r,kind:'staff'}
    lanes.push(b)
    return (x,z)=>{
       b.x=x;b.z=z;b.l=x-r;b.r=x+r;b.n=z-r;b.s=z+r
    }
 }
 const server=block(.255),plate=block(.201),delivery=block(.264)
 const update=r=>{
    const q=r.chef
    const {orders}=r.cooking,road=orders.trip?.road
    if(q.x> -4.674||abs(q.z)>3.01&&!road){
       delivery(99,99);server(99,99);plate(99,99)
       return
    }
    const waiter=q.map.house.crossing?.(r)||serviceStep(r.clock)
    server(waiter.x,waiter.z)
    const {yaw,tray}=waiter
    const u=tray?.x??.163,w=tray?.z??.392
    plate(waiter.x+u*cos(yaw)+w*sin(yaw),waiter.z-u*sin(yaw)+w*cos(yaw))
    const runner=(road?.route||trayRoute)(orders.foot)
    delivery(runner.x,runner.z)
 }
 return {lanes,update}
}
export function nearest(x,z,b){
 const x1=clamp(x,b.l,b.r),z1=clamp(z,b.n,b.s)
 return b.round?hypot(x-b.x,z-b.z)-b.round:hypot(x-x1,z-z1)
}
// Slide a capsule around the corners of worktables and ranges, including
// the gap between the two ranges. All distances are in metres.
export function navigate(q,geometry,x,z,r=.286){
 x=clamp(x,bounds.l,bounds.r)
 z=clamp(z,bounds.n,bounds.s)
 for(let j=0;j<4;j++){
   let changed=false
   for(const b of geometry){
     if(x<=b.l-r||x>=b.r+r||z<=b.n-r||z>=b.s+r)continue
     const dx=x-(b.round?b.x:clamp(x,b.l,b.r)),dz=z-(b.round?b.z:clamp(z,b.n,b.s))
     const length=hypot(dx,dz),limit=r+(b.round||0)
     if(length>=limit-1e-8)continue
     if(length<1e-8)return
     x+=dx*(limit/length-1);z+=dz*(limit/length-1)
     changed=true
   }
   if(!changed)break
 }
 q.x=x;q.z=z
}

// Guide a sideways step around the last handspan of a range. Deflect
// only travel that the solid end stopped. The normal collision pass
// still applies to the slide, including open ovens and passing staff.
export function walkAround(q,dx,dz,horizontal){
 const {x,z}=q
 navigate(q,q.solids,x+dx,z+dz)
 if(!horizontal||abs(dx)<.0001)return
 const stopped=abs(dx)-abs(q.x-x)
 if(stopped<abs(dx)*.287)return
 for(const b of q.solids){
    if(b.kind!=='range'||b.w<2.1)continue
    const side=dx<0?b.r+.286:b.l-.286
    if(abs(q.x-side)>.021)continue
    const edge=q.z>b.z?1:-1
    const run=edge*(q.z-(edge>0?b.s:b.n))
    if(run<-.185||run>.098)continue
    const redirect=.847*stopped
    // Keep residual momentum from carrying the cook farther behind
    // the corner on the first frame of a perpendicular turn.
    const along=edge*(q.z-z)
    navigate(q,q.solids,q.x,z+edge*max(along,redirect))
    return
 }
}

// Probe usable landings by the chef. Volume tests include the full
// headroom of the rat and reject the inside of a chair or another person.
export function landing(r,q){
 const candidate=(x,z)=>{
   let y=base
   if(x<west+.19||x>east-.18||abs(z)>depth-.15)return
   // Keep the jump on the same side of the wall unless its entire
   // arc lies within the opening between the swinging doors.
   if((q.x-pass)*(x-pass)<0&&max(abs(z),abs(q.z))>.897)return
   if(abs(x-lift.x)<lift.hx+.123&&abs(z-lift.z)<lift.hz+.153)return
   const blocks=r.map.near(x,z)
   for(const b of blocks){
      if(b.person==='linguini'||b.top<=y||b.top>base+1.679||b.y0>base+1.09||nearest(x,z,b)>.002)continue
      if(b.round?b.round-hypot(x-b.x,z-b.z)<.089:min(x-b.l,b.r-x,z-b.n,b.s-z)<.076)return
      if(!['prep','board','counter','sill','range','towel','trolley'].includes(b.kind))return
      y=b.top
   }
   for(const b of blocks){
      if(b.person==='linguini'||b.top<=y+.002||b.y0>y+.327)continue
      if(nearest(x,z,b)<.121)return
   }
   return {x,y,z}
 }
 for(const radius of [.59,.744,.457,.866,1.036,1.234]){
   for(let i=0;i<24;i++){
      const a=q.a+PI+PI/12*(i&1?-1:1)*Math.ceil(i/2)
      const x=q.x+radius*sin(a),z=q.z+radius*cos(a)
      const point=candidate(x,z)
      if(point)return point
   }
 }
 return null
}
