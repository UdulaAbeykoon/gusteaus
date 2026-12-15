import {v} from './posture.js'
function segment(move,a,b,t,r){
 const u=t<0?0:t>1?1:t
 const x=a.x+u*(b.x-a.x),z=a.z+u*(b.z-a.z)
 const y=a.y+u*(b.y-a.y),h=Math.max(r,.29*Math.abs(b.y-a.y)+r*.61)
 move(x,z,y-h,y+h)
}
// The narrow phase is in chair space, independent of skin LOD. Contacts
// use the solved wrist, not its IK target, including during a long reach.
export function articulate(actor,body){
 const {root,rig}=actor
 const glass=root.getObjectByName('Coupette')
 const spoon=root.getObjectByName('Consommé')
 const menu=root.getObjectByName('La carte')
 const scratch=v()
 const hat={teacher:.027,judge:.004,'business-woman':-.001,'elderly-man':.004,'elderly-woman':.106,man:-.01}
 return ()=>{
   const a=rig.point('Head'),b=rig.point('head_end')
   const centre=a.clone().lerp(b,.514)
   body.head(centre.x,centre.z+.031,Math.min(a.y-.017,1.088),b.y+hat[actor.seat.guest.model])
   for(const [i,arm] of rig.arms.entries()){
      const {base,mid}=arm.sample,wrist=rig.point(arm.n+'Hand')
      const palm=scratch.set(0,.101*arm.scale,.027*arm.scale).applyQuaternion(arm.quat).add(wrist)
      const parts=body.arms[i]
      segment(parts[0],base,mid,.216,.071)
      segment(parts[1],base,mid,.742,.064)
      segment(parts[2],mid,wrist,.177,.065)
      segment(parts[3],mid,wrist,.737,.051)
      segment(parts[4],wrist,palm,.708,.068)
   }
   if(glass){
      const {x,y,z}=glass.position,s=glass.scale.y
      body.glass(x,z,y-.067*s,y+.135*s)
   }
   if(menu)for(let i=0;i<5;i++){
      const u=.055*(i-2)
      const {x,y,z}=scratch.set(u,0,-Math.abs(u)*.12).applyMatrix4(menu.matrix)
      body.menu[i](x,z,y-.104,y+.104)
   }
   if(spoon){
      const {x,y,z}=spoon.position
      body.spoon(x,z,y-.012,y+.001)
   }
 }
}
export function nearTable(company){
 return function advance(r,t){
   const p=r.pos,b=r.ground&&r.supportBlock
   const carry=b?.moving&&!b.service&&Math.abs(p.y-b.top)<.0062
   const X=b?.x,Z=b?.z,Y=b?.top
   for(const actor of company){
     if(Math.abs(p.x-actor.x)>1.363||Math.abs(p.z-actor.z)>1.363)continue
     actor.sample(t,p,r.interaction?.current,r)
   }
   // Stay on a hand during a toast. Never carry across a reset or a
   // discontinuous clock change into another part of the animation.
   if(carry&&Math.abs(b.x-X)+Math.abs(b.z-Z)+Math.abs(b.top-Y)<.036){
      p.x+=b.x-X;p.z+=b.z-Z
      r.groundY=p.y=b.top
   }
 }
}
