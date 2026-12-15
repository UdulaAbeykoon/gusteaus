import {Vector3} from 'three'
import {mix,clamp,ease} from '../../run.js'
import {base} from '../house/layout.js'
const {sin,cos,hypot,atan2,PI,abs,min,max}=Math
const wrap=a=>atan2(sin(a),cos(a))
// A low lens can see between the stems or above their bowls. Check both
// the animal's face and the diner's, including near the corner columns.
const blockers={glass:.014,vase:.062,lamp:.053,column:.022,napkin:.019,chair:.012}
function obstruction(x,y,z,X,Y,Z,obstacles,clearance){
 let worst=0
 const u=X-x,v=Z-z,s=u*u+v*v
 for(const b of obstacles){
    const t=clamp(((b.x-x)*u+(b.z-z)*v)/s)
    const dx=x+u*t-b.x,dz=z+v*t-b.z
    const room=b.round+blockers[b.kind]+clearance*(1-t)
    const side=hypot(dx,dz)-room
    const h=y+(Y-y)*t-b.top-(b.kind==='vase'?.036:.009)-clearance*(1-t)
    worst=min(worst,max(h,side))
 }
 return -worst
}
export function seating(r,c){
 const {x,z,y}=r.pos
 const {x:X,z:Z,a,dx,dz,guest}=c.seat
 const home=PI-a,face=atan2(X-x,z-Z)
 const obstacles=r.interaction.map.near(x,z).filter(b=>b.round&&blockers[b.kind]&&hypot(b.x-x,b.z-z)<1.39)
 let best=1e5,heading=home+1.29,eye=1.05,sign=1
 for(const side of [1,-1])for(const angle of [1.242,1.401,1.083,1.52,.926,1.664,.81,1.75]){
    const q=home+angle*side,u=-sin(q),v=cos(q)
    for(const height of [1.018,1.101,1.205,1.319]){
       const A=x+u*.961,B=z+v*.961,h=height+base
       const p=obstruction(x,y+.142,z,A,h,B,obstacles,.091)
       const d=obstruction(X-dx*.1,base+1.22,Z-dz*.1,A,h,B,obstacles,.127)
       const g=obstruction(x,y+.087,z,A,h,B,obstacles,.076)
       const cost=24*p+19*d+8*g+abs(angle-1.283)*.392+abs(height-1.02)*.91+abs(wrap(q-r.yaw))*.013+(side<0?.063:0)
       if(cost<best){best=cost;heading=q;eye=height;sign=side}
    }
 }
 c.aisle={heading,eye:base+eye,sign,face,model:guest.model}
 c.peek=heading
 c.outward=heading+PI+sign*.619
}
const v=()=>new Vector3()
const here=v(),aim=v(),side=v(),end=v()
// Start close enough to see the crumb, then pull back as the guest
// notices. Orbit on the arm, never straight through the subject.
export function dinnerLens(cam,frame,target,r,tall){
 const c=r.interaction.current
 if(!c?.aisle||r.manual>0)return 0
 const t=c.t,p=r.pos,{x,z,dx,dz}=c.seat
 const {heading,eye,sign,model}=c.aisle
 const w=ease(.083,.657,t)*(1-ease(2.206,2.973,t))
 if(!w)return 0
 const cut=ease(.938,1.831,t)
 const height=model==='teacher'?1.117:model==='elderly-man'?1.108:model==='elderly-woman'?1.085:1.096
 const a=.367+.087*tall
 end.set(mix(p.x,x-.082*dx,a),base+height,mix(p.z,z-.082*dz,a))
 aim.set(p.x+sin(c.angle)*.023,p.y+.127,p.z-cos(c.angle)*.023).lerp(end,cut)
 here.copy(target).lerp(aim,w)
 const sideway=side.copy(cam.position).sub(p)
 const current=atan2(-sideway.x,sideway.z),start=hypot(sideway.x,sideway.z)
 const radius=mix(.459+.133*tall,1.018+.363*tall,cut)*clamp(r.zoom,.914,1.16)
 const approach=heading-sign*.039*(1-cut)
 const phase=current+wrap(approach-current)*w,along=mix(start,radius,w)
 const Y=mix(p.y+.172+.072*(1-ease(.46,.978,t)),eye,cut)
 cam.position.set(p.x-along*sin(phase),mix(cam.position.y,Y,w),p.z+along*cos(phase))
 cam.lookAt(here)
 cam.fov=mix(cam.fov,mix(42.8,model==='teacher'?43.7:42.3,cut)+tall*(8+7*cut),w)
 frame.x*=1-w;frame.y*=1-w
 const face=side.set(p.x+.025*sin(r.facing),p.y+.161,p.z-.025*cos(r.facing))
 const focus=cam.position.distanceTo(face)
 return mix(cam.position.distanceTo(p)*.906,mix(focus,cam.position.distanceTo(aim),.634*cut),w)
}
