import {base} from '../house/layout.js'
import {inside,radius,step,height} from '../movement.js'
const {hypot,min,max,sin,cos,abs,atan2,ceil}=Math
const crews=new WeakMap()
const tops=new Set(['counter','range','prep'])
const stride=.046,clearance=radius+.018,maxTrip=1.94
export const span=1.621
// Only connect points on the same solid counter. In particular a tap
// across a sink, down on a shelf, or over a gap cannot launch a jump.
export function worktopAt(r){
 const p=r.pos
 if(!r.ground||r.room!=='kitchen'||r.speed>.186||r.jumpBuffer||r.broth.inside||
     r.interaction.provision||r.supportBlock?.moving||r.supportBlock?.prop?.free)return
 return r.map.near(p.x,p.z).find(b=>tops.has(b.kind)&&p.y<=b.top+.062&&p.y>=b.top-.002&&inside(p.x,p.z,b))
}
function lane(r,top,spot){
 const p=r.pos,d=r.interaction.dynamics
 const left=max(top.l+.065,min(p.x,spot.x)-.51),right=min(top.r-.065,max(p.x,spot.x)+.51)
 const far=max(top.n+.065,min(p.z,spot.z)-.51),near=min(top.s-.065,max(p.z,spot.z)+.51)
 const blocks=[]
 const visit=b=>{
    if(b.top<=top.top+step+.00001||b.y0>top.top+height+.053||
       b.r<left-clearance||b.l>right+clearance||b.s<far-clearance||b.n>near+clearance)return
    // The plate has a stepped profile, each rise lower than a paw.
    if(b.kind==='plate'&&b.top<top.top+.052)return
    blocks.push(b)
 }
 // The rolling pin and guiding hands belong to the animation rig.
 // Leave room for their full stroke even when physics is asleep.
 if(!crews.has(d))crews.set(d,r.map.colliders.filter(b=>b.kind==='pin'||b.kind==='hand'||b.kind==='chef'))
 for(const b of crews.get(d))visit(b)
 for(const b of d.geometry)visit(b)
 for(const i of d.items.values())visit(i.b)
 const safe=(x,z,pad=clearance)=>{
    if(x<left||x>right||z<far||z>near)return false
    for(const b of blocks)if(inside(x,z,b,pad))return false
    return true
 }
 const direct=(a,b)=>{
    const dx=b.x-a.x,dz=b.z-a.z
    const n=max(1,ceil(hypot(dx,dz)/.015))
    for(let j=1;j<=n;j++)if(!safe(a.x+dx*j/n,a.z+dz*j/n))return false
    return true
 }
 return {safe,direct}
}
// Test the actual action at the proposed destination. All the regular
// cooldowns, heights and alternative actions apply before taking a step.
function fromHere(r,spot,at,top){
 const stance=r.support(at.x,top.top+.036,at.z)
 if(abs(stance.floor-top.top)>.046||stance.solid?.prop?.free||stance.solid?.moving)return
 const look=Object.create(r)
 look.pos={x:at.x,y:stance.floor,z:at.z}
 look.surface=stance.kind;look.supportBlock=stance.solid
 look.facing=atan2(spot.x-at.x,at.z-spot.z)
 return r.interaction.select(look,t=>spot.site?t.site===spot.site?0:-1:t.key===spot.key?0:-1)
}
const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]
// First try a straight run. If produce blocks the way, search a small
// grid on the worktop and pull the route taut around the obstacles.
// No navigation work is done until a particular object is pointed at.
export function toCounter(r,top,spot){
 const p=r.pos,{x,z}=spot
 const length=hypot(x-p.x,z-p.z)
 if(!top||length>span||length<.085||!inside(x,z,top))return
 if(spot.item&&(spot.item.motion||spot.item.stowed))return
 const near=spot.site?spot.site.radius+.12:spot.round?.106:spot.side?.1:spot.item?spot.item.r+.081:.094
 const reach=near+(spot.site?.114:.069)
 const goal=near+(reach-near)*.39
 if(length<goal+.009)return
 const {safe,direct}=lane(r,top,spot)
 const ray={x:x+(p.x-x)*goal/length,z:z+(p.z-z)*goal/length}
 let action
 function finish(path){
    const route=path.map(({x,z})=>({x,z}))
    return {...action,approach:{route,top,x,z,at:{...r.pos}}}
 }
 if(direct(p,ray)&&(action=fromHere(r,spot,ray,top)))return finish([ray])
 const root={i:0,j:0,x:p.x,z:p.z,g:0,score:0},open=[root],nodes=new Map([[0,root]])
 let budget=890
 while(open.length&&--budget){
    let best=0
    for(let j=1;j<open.length;j++)if(open[j].score<open[best].score)best=j
    const q=open[best]
    open[best]=open[open.length-1];open.pop()
    q.done=true
    const gap=hypot(x-q.x,z-q.z)
    if(q!==root&&gap>=near&&gap<=reach&&(action=fromHere(r,spot,q,top))){
       const route=[]
       let here=q
       while(here!==root){
          route.push(here)
          let prev=here.prev
          while(prev.prev&&direct(prev.prev,here))prev=prev.prev
          here=prev
       }
       return finish(route.reverse())
    }
    for(const [u,v] of directions){
       const i=q.i+u,j=q.j+v,k=i*128+j
       let n=nodes.get(k)
       const g=q.g+stride*(u&&v?Math.SQRT2:1)
       if(n&&(n.done||g>=n.g)||g>maxTrip)continue
       const X=p.x+i*stride,Z=p.z+j*stride
       if(!n&&!safe(X,Z)){nodes.set(k,{done:true});continue}
       if(u&&v&&!safe((X+q.x)*.5,(Z+q.z)*.5))continue
       if(!n){n={i,j,x:X,z:Z};nodes.set(k,n);open.push(n)}
       n.g=g;n.prev=q
       n.score=g+max(0,hypot(x-X,z-Z)-reach)
    }
 }
}
export function startRun(r,target,extra){
 const {at}=target.approach
 if(hypot(at.x-r.pos.x,at.y-r.pos.y,at.z-r.pos.z)>.024||r.speed>.243)return
 return {target,extra,index:0,t:0,yaw:r.yaw,pitch:r.pitch,zoom:r.zoom,
    cue:{...target,approaching:true,label:extra?target.extra.label:target.label}}
}
// Feed a short direction into the ordinary analogue walking controls.
// The original collision, gait, physics, camera and ground checks still
// run at their usual rates. Input always has priority over this walk.
export function approachStep(r,walk,dt,use){
 const {target,extra}=walk,{route,top,x,z}=target.approach
 const p=r.pos,b=target.item?.b
 if((walk.t+=dt)>2.76||r.jumpBuffer||r.broth.inside||r.interaction.provision||
    !inside(p.x,p.z,top)||abs(p.y-top.top)>.063||
    abs(walk.yaw-r.yaw)+abs(walk.pitch-r.pitch)+abs(walk.zoom-r.zoom)>.051||
    b&&(target.item.motion||hypot(b.x-x,b.z-z)>.021))return
 while(walk.index<route.length){
    const goal=route[walk.index],dx=goal.x-p.x,dz=goal.z-p.z
    const end=walk.index===route.length-1
    const gap=hypot(dx,dz)
    // The bevel of the serving plate can stop a foot just before
    // the planned point. Accept it only if the slice is still in reach.
    if(end&&r.ground&&(gap<.015||target.side&&gap<.034&&r.speed<=.164)){
       if(r.speed>.164)return {x:0,z:0}
       use(extra,target)
       return
    }
    if(!end&&gap<.023){walk.index++;continue}
    const gain=min(6.86,.86/max(.0001,gap))
    const X=dx*gain,Z=dz*gain
    const c=cos(r.yaw),s=sin(r.yaw)
    return {x:c*X+s*Z,z:s*X-c*Z}
 }
}
