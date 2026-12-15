import {Euler,Quaternion,Vector3} from 'three'
import {clamp,ease,mix} from '../run.js'
const v=(x,y,z)=>new Vector3(x,y,z)
const cache=new WeakMap()
// A hip roof is the intersection of the slab, four pitched half spaces
// and the horizontal plane of the ridge. Distances here are in metres
// normal to each face, even when a side is almost vertical.
function build(b){
 const top=b.top+b.cap.rise
 const planes=[{n:v(0,1,0),level:top}],sides=[]
 for(const axis of ['z','x'])for(const sign of [-1,1]){
    const reach=(axis==='z'?b.d:b.w)*.5
    const edge=b[axis]+sign*reach,span=reach-b.cap[axis]
    const grade=b.cap.rise/span
    const factor=Math.hypot(1,grade),angle=Math.atan(grade)
    const outward=v(0,0,0);outward[axis]=sign
    const n=outward.clone().multiplyScalar(grade);n.y=1;n.normalize()
    const plane={n,level:(b.top+sign*grade*edge)/factor}
    planes.push(plane,{n:outward,level:sign*edge})
    sides.push({axis,sign,edge,span,factor,angle,grade,outward})
 }
 const solid={b,top,sides,planes}
 cache.set(b,solid)
 return solid
}
export const hipSolid=b=>cache.get(b)||build(b)
export function roofGap(roof,point){
 let gap=-Infinity
 for(const plane of roof.planes)gap=Math.max(gap,plane.n.dot(point)-plane.level)
 return gap
}
// Constrain the next tail joint to a sphere around the previous one
// and to the outside of the closest face. This conserves link length
// while the tip wraps over the lip of the eave.
const tangent=v(),fallback=v(0,1,0)
export function tailContact(roof,prev,point,len,r){
 let nearest,gap=-Infinity
 for(const plane of roof.planes){
    const d=plane.n.dot(point)-plane.level
    if(d>=r)return
    if(d>gap){nearest=plane;gap=d}
 }
 const n=nearest.n
 const shift=clamp(r+nearest.level-n.dot(prev),-len,len)
 tangent.subVectors(point,prev).addScaledVector(n,-n.dot(tangent))
 if(tangent.lengthSq()<1e-13){
   fallback.set(0,1,0)
   if(Math.abs(n.y)>.8)fallback.set(1,0,0)
   tangent.crossVectors(fallback,n)
 }
 point.copy(prev).addScaledVector(n,shift)
 point.addScaledVector(tangent.normalize(),Math.sqrt(Math.max(0,len*len-shift*shift)))
}
function sideInset(p,side){return (side.edge-p[side.axis])*side.sign}
function inBounds(b,x,z,e){
 return x>=b.l-e&&x<=b.r+e&&z>=b.n-e&&z<=b.s+e
}
export function hipRig(map){
 const normal=v(),heading=v(),right=v(),camera=v(),up=v(0,1,0)
 const axis=new Euler(0,0,0,'YXZ'),q=new Quaternion(),pivot=v(),delta=v()
 const state={q,pivot,delta,normal}
 return (r,yaw)=>{
   const p=r.pos
   if(r.room||r.rope||r.sliding||p.y<5)return null
   const support=r.supportBlock
   const supporting=support?.cap&&p.y<support.top+support.cap.rise+.55?support:null
   const wall=r.walling&&r.wall?.b.cap?r.wall.b:null
   const nearby=wall||supporting||map.near(p.x,p.z).find(b=>b.cap&&p.y>b.y0-.023&&
     p.y>b.top-3.47&&p.y<b.top+b.cap.rise+.357&&inBounds(b,p.x,p.z,.93))
   if(!nearby)return null
   const roof=hipSolid(nearby)
   const {sides,b}=roof
   const attached=r.ground&&r.supportBlock===b&&!r.walling
   heading.set(Math.sin(yaw),0,-Math.cos(yaw))
   right.set(-heading.z,0,heading.x)
   camera.set(-Math.sin(r.yaw),0,Math.cos(r.yaw))
   pivot.copy(p);normal.copy(up);delta.set(0,0,0)
   let hit=null,closest=-Infinity,look=0,tilt=0,anticipation=0
   for(const side of sides){
      const d=sideInset(p,side),out=side.outward
      const entry=-d,across=out.dot(camera)
      if(nearby===wall||attached||inBounds(b,p.x,p.z,.19)){
         // The nearer of the two potential pitches owns the hip.
         const score=d<0?-d:-d*side.grade
         if(score>closest){closest=score;hit=side}
      }
      // Look down before stepping over the ridge. Carry the clearance
      // briefly into the ensuing fall while the camera passes the gutter.
      if(across<-.07&&p.y>b.top-1.58){
         const angle=Math.atan(-side.grade*across)
         const ridge=d-side.span
         const lead=1-ease(.028,Math.min(.888,side.span+.513),ridge)
         const leave=(1-ease(.063,.821,entry))*ease(b.top-1.49,b.top-.67,p.y)
         const overhead=1-ease(roof.top+.059,roof.top+.354,p.y)
         const horizon=(angle+.058)*lead*leave*overhead
         if(horizon>look)look=horizon
      }
   }
   if(!hit)return {roof,look,tilt:0,pose:false}
   const {edge,axis:coord,span,factor,angle,outward}=hit
   const d=sideInset(p,hit)
   if(attached){
      const travel=(d-span)*(d<span?factor:1)
      const a=angle*(1-ease(-.078,.138,travel))
      tilt=Math.sin(a)
      normal.copy(outward).multiplyScalar(tilt)
      normal.y=Math.cos(a)
      // Rotate around the convex corner. At intermediate angles the
      // supporting plane is tangent at the ridge, above either facet.
      const adjustment=travel>0?travel*Math.sin(a):-travel*Math.sin(angle-a)
      if(adjustment>0)pivot.addScaledVector(normal,adjustment)
      if(d<0)pivot[coord]=edge
      if(heading.dot(outward)<-.31&&p.y>roof.top-.743)look=Math.max(look,.239*ease(roof.top-.734,roof.top-.116,p.y)*(1-ease(.111,.831,travel)))
      const ledge=1-ease(b.top,b.top+.168,p.y)
      if(ledge>.001)pivot.y+=.043*ledge*Math.max(0,heading.dot(outward)*-1)
   }else if(!r.walling&&r.ground&&d<0&&d>-.207&&p.y<b.top&&p.y>b.y0-.026){
      // Start the upward reach during the last step at the foot of
      // the wall. Delay until the snout is within one body length.
      const toward=-heading.dot(outward)
      anticipation=(1-ease(.046,.204,-d))*ease(.327,.84,toward)*ease(.02,.3,r.speed)
   }
   if(!tilt&&!anticipation)return {roof,look,tilt:0,pose:false}
   if(anticipation){
     normal.copy(outward).multiplyScalar(Math.sin(anticipation*1.476))
     normal.y=Math.cos(anticipation*1.476)
     pivot.addScaledVector(outward,-.046*anticipation)
     pivot.y+=.068*anticipation
     tilt=Math.sin(anticipation*1.476)
   }
   const pitch=Math.atan2(-heading.dot(normal),normal.y)
   const roll=Math.asin(clamp(-right.dot(normal),-1,1))
   q.setFromEuler(axis.set(pitch,-yaw,roll))
   delta.subVectors(pivot,p)
   return Object.assign(state,{pose:true,anticipation,roof,look,tilt,pitch,roll})
 }
}

