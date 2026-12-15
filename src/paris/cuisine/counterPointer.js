import {span,worktopAt,toCounter,startRun,approachStep} from './reachAcross.js'
import {rounds} from './rondelles.js'
import {portions} from './interaction.js'
import {simmering} from './stock.js'
import {block} from './stations.js'
import {onServing} from './plateBites.js'
import {Box3,Ray,Raycaster,Sphere,Vector3,Quaternion} from 'three'
import {base} from '../house/layout.js'
import {flavours} from './stations.js'
const {max,min,abs,hypot,sqrt}=Math
const point=new Vector3(),cube=new Box3(),ball=new Sphere(),local=new Ray(),inverse=new Quaternion()
const caster=new Raycaster()
const miss=Infinity
function box(ray,x,y,z,a,b,c){
 cube.min.set(x-a,y-b,z-c);cube.max.set(x+a,y+b,z+c)
 return ray.intersectBox(cube,point)?ray.origin.distanceTo(point):miss
}
function sphere(ray,x,y,z,r){
 ball.center.set(x,y,z);ball.radius=r
 return ray.intersectSphere(ball,point)?ray.origin.distanceTo(point):miss
}
// Intersect the height interval with the interval inside the circular
// wall. This also handles overhead cameras and caps seen edge on.
export function cylinderDepth(ray,x,y,z,r,half){
 const {origin:o,direction:d}=ray,u=o.x-x,v=o.z-z,h=o.y-y
 const a=d.x*d.x+d.z*d.z,b=u*d.x+v*d.z,c=u*u+v*v-r*r
 let enter=0,exit=Infinity
 if(a<1e-10){
    if(c>0)return miss
 }else{
    const root=b*b-a*c
    if(root<0)return miss
    const k=sqrt(root)
    enter=max(enter,(-b-k)/a)
    exit=(-b+k)/a
 }
 if(abs(d.y)<1e-7){
    if(abs(h)>half)return miss
 }else{
    const t=(-half-h)/d.y,w=(half-h)/d.y
    enter=max(enter,min(t,w));exit=min(exit,max(t,w))
 }
 return enter<=exit?enter:miss
}
// Use the physics pose, including the shoulders, neck and cork of a
// bottle lying on its side. Cannon's vertical origin is the tiled floor.
export function looseDepth(ray,item,pad=0){
 const body=item.body
 local.copy(ray)
 local.origin.y-=base
 local.origin.sub(body?.position||item.origin)
 if(body){
    const q=body.quaternion
    inverse.set(-q.x,-q.y,-q.z,q.w)
    local.origin.applyQuaternion(inverse)
    local.direction.applyQuaternion(inverse)
 }
 let depth=miss
 for(const [shape,{x,y,z}] of item.parts){
    const e=shape.halfExtents
    const t=e?box(local,x,y,z,e.x+pad,e.y+pad,e.z+pad):
       shape.radius?sphere(local,x,y,z,shape.radius+pad):
       cylinderDepth(local,x,y,z,max(shape.radiusTop,shape.radiusBottom)+pad,shape.height*.5+pad)
    depth=min(depth,t)
 }
 return depth
}
function vessel(ray,{x,z,rim,height,radius},pad){
 return cylinderDepth(ray,x,base+rim-height*.5,z,radius+pad,height*.5+pad)
}
function worktop(r,o,ray,pad){
 const {x,z,type,key}=o,y=o.y+base
 switch(type){
    case 'taste':{
       if(o.round){
          local.copy(ray)
          point.set(x,y,z)
          inverse.copy(o.round.pose).invert()
          local.origin.sub(point).applyQuaternion(inverse)
          local.direction.applyQuaternion(inverse)
          const edge=min(pad,.0035)
          const {origin:a,direction:b}=local
          a.set(a.y,a.x,a.z);b.set(b.y,b.x,b.z)
          return cylinderDepth(local,0,0,0,o.round.r+edge,.5*o.round.thickness+edge)
       }
       if(o.cap!==undefined)return cylinderDepth(ray,x,y-.006,z,.024+pad,.009+pad)
       if(key==='block'){
          const f=flavours[o.food]
          return box(ray,x,y,z,.5*f.length+pad,.94*f.r+pad,f.r+pad)
       }
       return cylinderDepth(ray,x,y-.012,z,o.course?.fan ? .105 : .119,.032)
    }
    case 'pot':case 'paddle':return vessel(ray,o.site,pad)
    case 'nudge':return looseDepth(ray,o.item,pad)
    case 'lesson':return sphere(ray,x,y+.028,z,.049+pad)
    case 'bell':return cylinderDepth(ray,x,y+.053,z,.094+pad,.057)
    case 'tap':return cylinderDepth(ray,x,y+.076,z,.042+pad,.077)
    case 'puff':return cylinderDepth(ray,x,y,z,.061+pad,.008)
    case 'rack':return o.hinge?sphere(ray,x,y,z,o.r+pad):cylinderDepth(ray,x,y+.5*o.h,z,o.r+pad,.5*o.h)
    case 'prop':{
       const b=r.map.near(x,z).find(p=>p.prop===o.spec)
       if(!b)return miss
       const h=(b.top+b.y0)*.5,v=(b.top-b.y0)*.5+pad
       return b.round?cylinderDepth(ray,b.x,h,b.z,b.round+pad,v):box(ray,b.x,h,b.z,b.w*.5+pad,v,b.d*.5+pad)
    }
    case 'flour':return box(ray,x,y+.024,z,.272,.053,.129)
    case 'drawer':case 'oven':{
       const q=r.interaction.fixtures.interactive.get(key)
       const d=q.a*o.reach
       if(type==='oven')return box(ray,x,y+.214*(1-q.a),z+o.v*d*.5,.45,.054+.204*(1-q.a),.058+.5*d)
       return box(ray,x+o.u*d,y,z+o.v*d,abs(o.u)?.047:.5*o.w,.154,abs(o.v)?.047:.5*o.w)
    }
 }
 return miss
}
// Only one object comes out of the ray test, even if its path is
// blocked. Never substitute an object on the far side of the glass.
function across(r,ray,plates,pad){
 const top=worktopAt(r)
 if(!top)return
 const p=r.pos,h=r.interaction
 let near=miss,goal=null
 function at(x,z){return abs(x-p.x)<=span&&abs(z-p.z)<=span&&x>=top.l&&x<=top.r&&z>=top.n&&z<=top.s}
 function aim(obj,d){
    if(d>=near)return
    near=d;goal=obj
 }
 for(const i of h.dynamics.items.values()){
    const {b,spec}=i
    if(i.stowed||abs(b.y0-top.top)>.057||!at(b.x,b.z))continue
    const d=looseDepth(ray,i,pad)
    if(d<near)aim({item:i,x:b.x,z:b.z,key:spec.key},d)
 }
 for(const site of simmering){
    if(!at(site.x,site.z)||abs(base+site.rim-site.height-top.top)>.059)continue
    aim({x:site.x,z:site.z,site},vessel(ray,site,pad))
 }
 for(const round of rounds)if(at(round.x,round.z)&&!h.recent.has(round.key)){
    const o={...round,type:'taste',round}
    aim(o,worktop(r,o,ray,pad))
 }
 if(at(block.x,block.z)){
    const o={x:block.x-.017,y:block.y+.026,z:block.z,key:'block',type:'taste',food:r.cooking.selection}
    aim(o,worktop(r,o,ray,pad))
 }
 for(const side of ['main','north']){
    const first=portions.find(o=>o.side===side)
    if(!plates?.[side]||!at(first.dish.x,first.dish.z))continue
    const part=onServing(caster,plates[side])
    if(part)aim(portions.find(o=>o.side===side&&o.index===part.index),part.distance)
 }
 if(!goal)return
 // Stop at the solid counter and opaque props in front of the target.
 // Low plates, boards and cloth are the surfaces we walk on.
 for(const b of h.dynamics.geometry){
    if(b.top<top.top+.065||b.y0>top.top+.48||b.vessel===goal.site&&goal.site||
       b.r<top.l||b.l>top.r||b.n>top.s||b.s<top.n||b.kind==='hand')continue
    const y=(b.top+b.y0)/2,v=(b.top-b.y0)/2
    const d=b.round?cylinderDepth(ray,b.x,y,b.z,b.round,v):box(ray,b.x,y,b.z,b.w*.5,v,b.d*.5)
    if(d<near-.012)return
 }
 return toCounter(r,top,goal)
}
export function counterHit(r,engine,e){
 const h=r.interaction
 if(!engine||!ready(r))return
 const {cam,plates}=engine.subject()
 caster.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},cam)
 const ray=caster.ray,pad=e.pointerType==='touch'?.009:.002
 if(h.provision){
    const goal=h.prompt
    if(goal?.type==='pitch'&&vessel(ray,goal.site,pad)<miss)return goal
    return
 }
 let slice,found=false
 const target=h.select(r,o=>{
    let d=miss
    if(o.side){
       slice??=(plates?.[o.side]&&onServing(caster,plates[o.side]))||false
       if(slice&&slice.index===o.index)d=slice.distance
    }else d=worktop(r,o,ray,pad)
    if(d<miss)found=true
    return d
 })
 if(found)return target
 return across(r,ray,plates,pad)
}
function ready(r,walking=false){
 const h=r.interaction,c=r.cooking
 // A paw can spring over the bevel of a plate on the way across.
 // Keep steering over a low lip, but require grounded feet to act.
 return (r.ground||walking&&abs(r.vel.y)<1.84)&&r.room==='kitchen'&&!r.chef.mounted&&!r.ride&&!r.rope&&!r.broth.dive&&
    !h.current&&!h.balance&&!c.active&&!c.following&&!c.tickets.open
}
const hold=.365
export function counterPointer(r,use){
 let pending=null,hover=null,walk=null
 function act(extra,target){
    if(target.approach)walk=startRun(r,target,extra)
    else use(extra,target)
 }
 function steer(dt,override){
    if(!walk)return
    let dir
    if(!override&&ready(r,true))dir=approachStep(r,walk,dt,use)
    if(!dir)walk=null
    return dir
 }
 function aim(e,engine){
    const target=e&&!walk&&counterHit(r,engine,e)
    hover=target?{target,t:0,yaw:r.yaw,pitch:r.pitch,zoom:r.zoom}:null
    return !!target
 }
 function press(e,engine){
    hover=walk=null
    const target=e.button===0&&counterHit(r,engine,e)
    if(!target)return false
    pending={id:e.pointerId,x:e.clientX,y:e.clientY,pad:e.pointerType==='touch'?11:5,target,t:0}
    return true
 }
 function move(e){
    if(!pending||e.pointerId!==pending.id)return false
    if(hypot(e.clientX-pending.x,e.clientY-pending.y)<=pending.pad)return true
    pending=null
    return false
 }
 function input(dt){
    if(hover&&(!ready(r)||(hover.t+=dt)>1.92||r.speed>.051||
       abs(hover.yaw-r.yaw)+abs(hover.pitch-r.pitch)+abs(hover.zoom-r.zoom)>.016))hover=null
    if(!pending)return
    if(!ready(r)){pending=null;return}
    pending.t+=dt
    if(pending.t>=hold&&pending.target.extra){
       const {target}=pending
       pending=null
       act(true,target)
    }
 }
 function release(e){
    const p=pending
    if(!e)walk=null
    pending=hover=null
    if(!p||e?.type!=='pointerup'||p.id!==e.pointerId||!ready(r))return
    if(hypot(e.clientX-p.x,e.clientY-p.y)<=p.pad)act(false,p.target)
 }
 return {aim,press,move,release,input,steer,live:()=>!!pending,preview:()=>walk?.cue||pending?.target||hover?.target}
}
