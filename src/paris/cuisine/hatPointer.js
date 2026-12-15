import {Ray,Matrix4} from 'three'
import {hatBand,hatCrown} from '../cast/toque.js'
import {clamp} from '../../run.js'
const {abs,min,max,hypot}=Math
const ray=new Ray(),inverse=new Matrix4()
// Work in the animated hat's own millimetres. Include its gentle lean,
// but stop at the band to leave room to orbit by dragging on the face.
export function inToque(ray,pad=0){
 const {origin:o,direction:d}=ray
 const low=hatBand-6-pad,high=hatBand+hatCrown+7+pad
 let enter=0,exit=Infinity
 if(abs(d.y)<1e-7){
    if(o.y<low||o.y>high)return false
 }else{
    const a=(low-o.y)/d.y,b=(high-o.y)/d.y
    enter=max(0,min(a,b));exit=max(a,b)
    if(exit<enter)return false
 }
 const x=o.x+.046*(o.y-hatBand),z=(o.z+.055*(o.y-hatBand))/1.103
 const dx=d.x+.046*d.y,dz=(d.z+.055*d.y)/1.103
 const t=clamp(-(x*dx+z*dz)/max(1e-9,dx*dx+dz*dz),enter,exit)
 return hypot(x+t*dx,z+t*dz)<85+pad
}
export function hatPointer(r,board){
 let pointer=null
 const q=r.chef,c=r.cooking
 function ready(){
    if(c.active||c.following||c.tickets.open||r.broth.dive||r.ride||r.rope)return
    if(q.inControl&&q.look<.05)return 'view'
    if(!q.mounted&&!r.interaction.current&&r.ground&&q.near(r))return 'climb'
 }
 function hit(e,engine){
    const mode=ready(),hat=engine?.crew?.linguini?.face?.hat?.root
    if(!mode||!hat?.visible)return
    const cam=engine.subject().cam
    ray.origin.copy(cam.position)
    ray.direction.set(e.clientX*2/innerWidth-1,1-e.clientY*2/innerHeight,.5)
        .unproject(cam).sub(ray.origin).normalize()
    ray.applyMatrix4(inverse.copy(hat.matrixWorld).invert())
    if(inToque(ray,e.pointerType==='touch'?19:4))return mode
 }
 function press(e,engine){
    const mode=e.button===0&&hit(e,engine)
    if(!mode)return false
    pointer={mode,x:e.clientX,y:e.clientY,pad:e.pointerType==='touch'?10:5,id:e.pointerId,t:0,held:false}
    return true
 }
 function move(e){
    const p=pointer
    if(!p||e.pointerId!==p.id)return false
    if(p.held)return true
    if(hypot(e.clientX-p.x,e.clientY-p.y)<=p.pad)return true
    pointer=null
    return false
 }
 function input(dt){
    const p=pointer
    if(!p)return
    if(!p.held){
       if(ready()!==p.mode){pointer=null;return}
       p.t+=dt
       if(p.t<.218)return
       p.held=true
       if(p.mode==='climb')board()
    }
    // This is a held control just like Enter or Peek. Releasing
    // it never toggles the view or starts another climb.
    if(p.mode==='climb'&&q.mode==='lift')return 'palm'
    if(p.mode==='view'&&q.inControl&&!c.active&&!c.following)return 'peek'
    pointer=null
 }
 function release(e){
    const p=pointer
    pointer=null
    if(!p||p.held||e?.type!=='pointerup'||p.id!==e.pointerId||ready()!==p.mode)return
    if(p.mode==='view')q.toggleInside(r)
    else board()
 }
 return {hit,press,move,release,input,live:()=>!!pointer}
}
