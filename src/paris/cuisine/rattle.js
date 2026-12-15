import {Vector3,Matrix4,Euler} from 'three'
import {base} from '../house/layout.js'
import {panTrack,rodHeight} from '../house/mise.js'
import {ease} from '../../run.js'
const {abs,sin,exp,sqrt,tanh}=Math
const at=new Matrix4(),angle=new Euler(),point=new Vector3()
const previous={l:0,r:0,n:0,s:0}
export function hook(site,large,yaw,lean){
 const {x,z,r,d,hinge}=site
 if(large)return new Vector3(x-lean*.29,rodHeight-.059,-6.321)
 const dx=point.set(0,r*.957,-d*.088).applyEuler(angle.set(-.137,yaw,lean,'YXZ')).x
 const X=x+dx-.009*Math.sign(lean)
 return new Vector3(X,hinge,panTrack(X)+.004)
}
// A tap starts a damped oscillation about the brass eye. Subsequent taps
// add momentum without snapping the cookware back through its rest pose.
function oscillation(s,t){
 const {site,pivot,impulses,matrix}=s
 const {hinge,kind,y}=site
 const omega=hinge?sqrt(9.81/(hinge-y)):16.32
 let arc=0,side=0
 for(const time of impulses){
    const age=t-time
    const envelope=exp(-age*(hinge?1.264:3.74))*(1-ease(2.69,3.386,age))
    arc+=sin(age*omega)*envelope
    side+=sin(27*age)*envelope
 }
 const h=tanh(arc),scale=kind==='plate'?.025:.089
 const a=hinge?-.381*abs(h):scale*h
 const yaw=(hinge?.307:.238)*h
 const roll=hinge?.223*h:scale*tanh(side)
 const m=matrix.makeRotationFromEuler(angle.set(a,yaw,roll,'YXZ'))
 const {x,z}=pivot
 m.setPosition(pivot).multiply(at.makeTranslation(-x,-pivot.y,-z))
 if(!hinge)m.elements[13]+=.009*abs(h)
}
function fitParts(map,site){
 const {x,z,kind,hinge}=site
 const parts=[]
 const candidates=map.near(x,z)
 for(const b of candidates){
    const rest=b.rackRest||b
    if(abs(rest.x-x)+abs(rest.z-z)>.00001)continue
    const support=kind==='plate'?b.kind==='plate':
       hinge?b.kind==='copper'||b.kind==='handle':b.kind==='copper'||b.kind==='utensil'
    if(!support)continue
    const {y0,top,w,d}=rest
    b.rackRest??={x,z,y0,top,w,d}
    b.swing=site.key
    parts.push(b)
 }
 return parts
}
function place(map,s,r,dt){
 for(const b of s.parts){
    const {x,z,y0,top,w,d}=b.rackRest
    point.set(x,top-base,z).applyMatrix4(s.matrix)
    const dx=point.x-b.x,dz=point.z-b.z,dy=point.y+base-b.top
    previous.l=b.l;previous.r=b.r;previous.n=b.n;previous.s=b.s
    b.x=point.x;b.z=point.z
    b.top=point.y+base;b.y0=b.top-(top-y0)
    b.l=b.x-w*.5;b.r=b.x+w*.5;b.n=b.z-d*.5;b.s=b.z+d*.5
    map.move(b,previous)
    if(r?.supportBlock===b&&r.ground&&!r.chef.mounted){
       r.pos.x+=dx;r.pos.z+=dz;r.pos.y+=dy;r.groundY=r.pos.y
       b.kick??=new Vector3()
       b.kick.set(dx,dy,dz).multiplyScalar(1/dt)
    }else if(b.kick)b.kick.set(0,0,0)
 }
}
export function kitchenRacks(map,sites){
 const live=new Map()
 const all=map.house.racks??=new Map(sites.map(site=>[site.key,{
    site,pivot:site.pivot||new Vector3(site.x,site.y,site.z),matrix:new Matrix4(),
    impulses:[],parts:fitParts(map,site)
 }]))
 function reset(){
    for(const s of all.values()){
       if(!s.impulses.length)continue
       s.impulses.length=0;s.matrix.identity()
       place(map,s,null,1)
    }
    live.clear()
 }
 function strike(site,t){
    const item=all.get(site.key)
    item.impulses.push(t)
    live.set(site.key,item)
 }
 function step(r,dt){
    for(const [key,s] of live){
       while(s.impulses.length&&r.clock-s.impulses[0]>3.39)s.impulses.shift()
       oscillation(s,r.clock)
       place(map,s,r,dt)
       if(!s.impulses.length)live.delete(key)
    }
 }
 return {live,all,reset,strike,step}
}

