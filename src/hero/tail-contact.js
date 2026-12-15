import {clamp,ease} from '../run.js'

// A tall pile of saucers presents a vertical wall to the tail. A height
// query alone can let the tip pass under a lip or jump to the top plate.
export function crockery(near,p){
 const candidates=[]
 for(const b of near(p.x,p.z)){
    if(b.carrier||!b.round||b.top-b.y0<.034||b.top<p.y-.328||b.y0>p.y+.271)continue
    if(!b.person&&b.kind!=='glass'&&b.kind!=='pastry'&&b.kind!=='soup'&&b.kind!=='plate'&&b.kind!=='copper'&&b.kind!=='jar'&&b.kind!=='planter'&&b.kind!=='bottle')continue
    if((p.x-b.x)**2+(p.z-b.z)**2>(b.round+.341)**2)continue
    candidates.push(b)
 }
 return candidates.length?candidates:null
}
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Route the whole chain around one side of a pot. Picking a new tangent
// for each link every frame lets the tail flip through a plate at the
// point where the left and right routes have exactly the same length.
export function routing(){
 const cache=new Map()
 const active=[]
 return (p,root,reset)=>{
    if(reset||!p.crockery)cache.clear()
    active.length=0
    if(!p.crockery)return null
    for(const b of p.crockery){
       const x=b.x-root.x,z=b.z-root.z,d=Math.sqrt(x*x+z*z)
       if(d>b.round+.217||root.y>b.top+.221||root.y<b.y0-.135)continue
       const a=Math.atan2(x,z),heading=p.yaw+.531*p.stand
       const delta=angle(heading-a)
       // While it is freely trailing, let the swing of the tail determine
       // which way to go. Hold that choice within the tangent cone.
       let item=cache.get(b)
       if(!item){
         item={b,side:0}
         cache.set(b,item)
       }
       if(!item.side||Math.abs(delta)>2.178||d>b.round+.201||root.y>b.top+.13)item.side=delta>=0?1:-1
       active.push(item)
    }
    for(const [b,h] of cache)if(!active.includes(h))cache.delete(b)
    return active.length?active:null
 }
}
export function guideDirection(objects,prev,v,u){
 for(const {b,side} of objects){
    const x=b.x-prev.x,z=b.z-prev.z,d=Math.sqrt(x*x+z*z)
    const R=b.round*1.014+.0097-.004*u
    if(d>R+.147||d<R-.0031)continue
    const lift=ease(-.043,-.001,b.top-prev.y)*ease(-.032,-.002,prev.y-b.y0)
    if(!lift)continue
    const h=Math.hypot(v.x,v.z)
    if(h<.00001)continue
    const a=Math.atan2(x,z),heading=Math.atan2(v.x,v.z)
    const delta=side*angle(heading-a)
    const limit=Math.asin(Math.min(.997,R/d))
    const inside=limit-delta
    if(inside<-.156)continue
    const pressure=(1-ease(.008,.114,d-R))*(1-ease(1.566,2.444,-delta))*lift
    const turn=inside>.156?inside:(inside+.156)**2/.624
    const target=heading+side*pressure*turn
    v.x=Math.sin(target)*h;v.z=Math.cos(target)*h
 }
}
// Project the remaining penetration in the horizontal plane. Intersect
// the circle around the last link with the offset cylinder so even the
// extreme turns conserve height and the original length of each link.
export function guideLink(objects,prev,v,radius){
 for(const {b,side} of objects){
    const R=b.round*1.014+radius+.0014
    if(v.y>b.top+radius+.0027||v.y<b.y0-radius-.001)continue
    if((v.x-b.x)**2+(v.z-b.z)**2>=R*R)continue
    const x=prev.x-b.x,z=prev.z-b.z
    const d=Math.sqrt(x*x+z*z)
    const dx=v.x-prev.x,dz=v.z-prev.z
    const h=Math.sqrt(dx*dx+dz*dz)
    if(d<.000001||h<.000001)continue
    // During a drop onto the trolley the outside surface is the top
    // plate, not the wall. Keep the tangent in the horizontal direction.
    const across=R-d
    const up=b.top+radius+.0027-prev.y
    const down=prev.y-b.y0+radius+.001
    if(Math.min(up,down)<across||across>h){
       const length=Math.hypot(h,v.y-prev.y)
       const y=clamp(up<down?up:-down,-length*.89,length*.89)
       const factor=Math.sqrt(Math.max(0,length*length-y*y))/h
       v.set(prev.x+factor*dx,prev.y+y,prev.z+factor*dz)
       continue
    }
    const s=clamp((R*R-d*d-h*h)/(2*d),-h,h)
    const t=Math.sqrt(Math.max(0,h*h-s*s))*side
    v.x=prev.x+(x*s-z*t)/d
    v.z=prev.z+(z*s+x*t)/d
 }
 return v
}


// Radius of the body capsule is deliberately absent here. A few millimetres
// of skin roll over the edge of a pot while the shoulders can remain much
// farther away. Widen the support cone gradually so adjacent links start to
// lift before the first one meets the lip. The previous link selects which
// side of a shelf the tail is on, independently of the player's feet.
export function tailBench(near,dishes,base,height){
 return (x,z,lastY)=>{
    let top=-Infinity
    for(const b of near(x,z)){
       const h=b.top+(b.kind==='counter'&&b.top>base+.89&&b.top<base+.99?.0005:0)
       if(b.narrowRim||b.precise||h<=top||h>lastY+.066||h<lastY-.052||
          b.y0>height+.079||x<b.l-.072||x>b.r+.072||z<b.n-.072||z>b.s+.072)continue
       let d
       if(b.round)d=Math.sqrt((x-b.x)**2+(z-b.z)**2)-b.round
       else{
          const dx=Math.max(0,b.l-x,x-b.r),dz=Math.max(0,b.n-z,z-b.s)
          d=Math.sqrt(dx*dx+dz*dz)
       }
       const s=Math.max(0,d-.0037)
       const rise=h-.816*s*s/(s+.008)
       // A descending link can be below the upper surface already. Let
       // lateral collision routing take over without a vertical snap.
       const visible=1-ease(.017,.066,h-lastY)
       const level=lastY-.044+(rise-lastY+.044)*visible
       top=Math.max(top,level)
    }
    return dishes.tail(x,z,height,top)
 }
}

// A local bending constraint distributes an impulse at the rim across
// neighbouring links. Only pay for it near a sharp turn. The last pass
// enforces length from the fixed root and restores surface contact.
export function softenBends(points,memory){
 const n=points.length-1
 const edges=points.map(q=>q.clone()),trial=points.map(q=>q.clone())
 const normal=points[0].clone(),work=normal.clone(),before=normal.clone()
 return (step,floor,solids,dt,cut)=>{
    let dot=1
    for(let i=1;i<=n;i++){
       edges[i].subVectors(points[i],points[i-1]).multiplyScalar(1/step)
       if(i>1)dot=Math.min(dot,edges[i].dot(edges[i-1]))
    }
    if(dot>.978)return
    const clearance=(i)=>(.0119+.038*(1-i/n))*step*n/1.589
    for(let i=0;i<=n;i++)trial[i].copy(points[i])
    for(let k=0;k<8;k++){
       for(let j=1;j<n;j++){
          const i=k%2?j:n-j,a=trial[i-1],b=trial[i],c=trial[i+1]
          normal.addVectors(a,c).addScaledVector(b,-2)
          const mag=normal.lengthSq()/(step*step)
          if(mag<.0225)continue
          const u=ease(.0225,.115,mag)*.149
          b.addScaledVector(normal,2*u)
          if(i>1)a.addScaledVector(normal,-u)
          c.addScaledVector(normal,-u)
       }
       for(let i=1;i<=n;i++){
          const q=trial[i],a=trial[i-1],r=clearance(i)
          work.subVectors(q,a).normalize()
          q.copy(a).addScaledVector(work,step)
          if(floor){
             const h=floor(q.x,q.z,a.y)+r
             if(Number.isFinite(h)&&h>q.y){
                const dy=Math.min(step*.894,h-a.y)
                work.y=0
                if(work.lengthSq()<1e-9)work.x=1
                q.copy(a).addScaledVector(work.normalize(),Math.sqrt(Math.max(0,step*step-dy*dy)))
                q.y+=dy
             }
          }
          if(solids)guideLink(solids,a,q,r)
       }
    }
    for(let i=1;i<=n;i++){
       if(!cut){
          before.subVectors(trial[i],points[i])
          memory[i].addScaledVector(before,.539/dt).clampLength(0,1.27)
       }
       points[i].copy(trial[i])
    }
 }
}
