import {Vector3,Quaternion} from 'three'
import {clamp,mix,ease} from '../../run.js'
const {PI,abs,min,max,sin,atan}=Math
const up=new Vector3(0,1,0)
const inside=new Quaternion().setFromAxisAngle(up,PI)
// The guest presents the same book she was browsing. The binding moves
// with her hands even during a close look. Read parallel to a leaf when
// the player zooms into one page.
export function reading(dinner){
 const readers=new Map()
 for(const actor of dinner.company){
    const book=actor.root.getObjectByName('La carte')
    if(book)readers.set(actor.id,{actor,book})
 }
 const at=new Vector3(),bearing=new Quaternion(),basis=new Quaternion()
 let page=0,vertical=0,zoom=1,seen=null
 return (r,cam,dt,hard)=>{
    const c=r.interaction?.current
    if(!c?.reader||c.t<.467){
       const cut=!!seen
       seen=null
       return cut?{cut}:null
    }
    const {actor,book}=readers.get(c.reader)
    actor.sample(r.clock,r.pos,c)
    const cut=c!==seen
    const portrait=1-ease(.684,1.13,cam.aspect)
    const k=hard||cut?1:1-Math.exp(-dt*10.563)
    if(cut&&portrait>.53&&!c.pan)c.pan=-1
    const pan=c.pan
    page=mix(page,pan,k)
    vertical=mix(vertical,c.vertical,k)
    zoom=mix(zoom,c.zoom,k)
    const amount=max(portrait,abs(page))
    const y=(.013+.047*(1-zoom))*vertical
    const x=-page*.0645*clamp(1.415-cam.aspect*.381,.772,1)
    const reach=.236
    const height=max(.261,(.304-.157*amount)/cam.aspect)
    const span=height*mix(1,.939,amount)*zoom
    // A hand-held lens follows the book with a little residual drift.
    const drift=.0012*sin(2.89*r.clock)
    at.set(x+drift,-.009-y,-.006-.12*abs(x))
    book.localToWorld(at)
    book.getWorldQuaternion(basis)
    bearing.setFromAxisAngle(up,-.12*page)
    cam.quaternion.copy(basis).multiply(bearing).multiply(inside)
    cam.position.set(0,0,reach).applyQuaternion(cam.quaternion).add(at)
    cam.near=.018
    cam.fov=360/PI*atan(span*.5/reach)
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    seen=c
    return {cut,focus:reach}
 }
}
