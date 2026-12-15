import {Vector3,Plane,Box3} from 'three'
import {base,pass,east,west,depth,sky,walls,northGlass,southGlass,vault} from './house/layout.js'

// Cut a four-sided volume through each real opening. Test the entire
// bounding sphere of a batch so railings and lamps never pop at a jamb.
// Corners slightly overbound the reveal, including the rounded fanlights.
function opening(p,u,v){
 const points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>p.clone().addScaledVector(u,x).addScaledVector(v,y))
 const bounds=new Box3().setFromPoints(points).expandByScalar(.096)
 const sides=points.map(()=>new Plane())
 return {
   bounds,sides,update(eye){
     for(let i=0;i<4;i++){
        const side=sides[i].setFromCoplanarPoints(eye,points[i],points[(i+1)%4])
        if(side.distanceToPoint(p)<0)side.negate()
     }
   }
 }
}
const v=(x,y,z)=>new Vector3(x,y,z)
function fan(){
 const cook=[],hall=[]
 const door=opening(v(pass,base+1.314,0),v(0,0,1.426),v(0,1.43,0))
 cook.push(door,opening(v((pass+east)/2,base+sky,0),v(4.33,0,0),v(0,0,2.68)))
 hall.push(door)
 for(const s of [-1,1]){
    for(const x of s>0?southGlass:northGlass){
       cook.push(opening(v(x,base+2.5,s*depth),v(s<0?1.32:1.181,0,0),v(0,1.816,0)))
    }
    for(let i=1;i<walls.length;i+=2){
       hall.push(opening(v(walls[i],base+3,s*depth),v(1.489,0,0),v(0,2.039,0)))
    }
 }
 cook.push(opening(v(0,base+1.427,depth),v(1.365,0,0),v(0,1.519,0)))
 const active=[]
 let hasDoor=false
 function build(room,eye,frustum){
    active.length=0;hasDoor=false
    for(const o of room==='kitchen'?cook:hall)if(frustum.intersectsBox(o.bounds)){
       if(o===door)hasDoor=true
       o.update(eye)
       active.push(o.sides)
    }
 }
 function intersects(s){
    const x=s.center,r=-s.radius
    for(let i=0;i<active.length;i++){
       const p=active[i]
       if(p[0].distanceToPoint(x)>=r&&p[1].distanceToPoint(x)>=r&&
          p[2].distanceToPoint(x)>=r&&p[3].distanceToPoint(x)>=r)return true
    }
    return false
 }
 function passage(s){
    if(!hasDoor)return false
    const p=door.sides,x=s.center,r=-s.radius
    return p[0].distanceToPoint(x)>=r&&p[1].distanceToPoint(x)>=r&&
       p[2].distanceToPoint(x)>=r&&p[3].distanceToPoint(x)>=r
 }
 return {build,intersects,passage}
}
export function apertures(){
 const normal=new Vector3(),virtual=new Vector3()
 const real=fan(),mirror=fan()
 // In the reflected view keep a safety margin for the blurred taps at
 // grazing angles. A counter or worktable occupies only a part of the
 // virtual camera's view, even if the lens sees the entire room.
 const points=[v(0,0,0),v(0,0,0),v(0,0,0),v(0,0,0)]
 const rails=points.map(()=>new Plane())
 let trim=false
 function prepare(room,views,eye,pane){
    if(room!=='kitchen'&&room!=='dining'||Math.abs(eye.z)>depth-.294||Math.abs(eye.x-pass)<.339||
       eye.x<west+.269||eye.x>east-.267||eye.y<base-.133||eye.y>base+(room==='kitchen'?sky:vault)-.285)return false
    real.build(room,eye,views.direct)
    trim=false
    if(pane){
       normal.set(0,0,1).applyQuaternion(pane.quaternion)
       virtual.copy(eye).sub(pane.position).reflect(normal).add(pane.position)
       mirror.build(room,virtual,views.reflection)
       trim=eye.y-pane.position.y>.034&&normal.y>.997
       if(trim){
          for(let i=0;i<4;i++){
             const x=i===0||i===3?-1:1,y=i<2?-1:1
             points[i].set(x*(.5*pane.scale.x+.101),y*(.5*pane.scale.y+.107),0)
                 .applyQuaternion(pane.quaternion).add(pane.position)
          }
          for(let i=0;i<4;i++){
             const edge=rails[i].setFromCoplanarPoints(virtual,points[i],points[(i+1)%4])
             if(edge.distanceToPoint(pane.position)<0)edge.negate()
          }
       }
    }
    return true
 }
 const onSurface=s=>{
    if(!trim)return true
    const margin=-s.radius-.088*virtual.distanceTo(s.center)
    for(let i=0;i<4;i++)if(rails[i].distanceToPoint(s.center)<margin)return false
    return true
 }
 return {prepare,door:real.passage,imageDoor:mirror.passage,through:real.intersects,reflected:mirror.intersects,onSurface}
}

