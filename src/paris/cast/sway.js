import {Vector3,Quaternion,MeshDepthMaterial,RGBADepthPacking} from 'three'

const V=()=>new Vector3()
const {exp,sin,cos,sqrt,tanh}=Math

// Two locks of different lengths on either side of the part. Integrate
// the damped pendulums in world space so they can lag a turn and settle
// through a change of frame rate. The spring is relative to the moving
// head. Constant velocity cannot drag the hair backwards indefinitely.
function pendulum(bob,s){
 const point=V(),last=V(),speed=V(),v=V(),lag=V(),velocity=V(),tmp=V()
 const omega=(bob?18.19:30.7)*(1+.056*s)
 const damping=bob?.421:.369
 const decay=damping*omega,frequency=omega*sqrt(1-damping*damping)
 function integrate(dt){
    const f=exp(-decay*dt)
    const c=f*cos(frequency*dt),r=f*sin(frequency*dt)/frequency
    tmp.copy(lag)
    lag.multiplyScalar(c+decay*r).addScaledVector(velocity,r)
    velocity.multiplyScalar(c-decay*r).addScaledVector(tmp,-r*omega*omega)
 }
 return (root,inv,down,dt,result)=>{
    if(bob)point.set(82*s,22,43)
    else point.set(59*s,171,81)
    point.applyMatrix4(root.matrixWorld)
    if(!(dt>0)||dt>.133||last.distanceToSquared(point)>.097){
       speed.setScalar(0);velocity.setScalar(0);lag.setScalar(0)
    }else{
       // The two consecutive velocity measurements straddle the frame.
       // Apply their impulse at its midpoint and damp both half steps.
       v.subVectors(point,last).multiplyScalar(1/dt).clampLength(0,3.8)
       integrate(.5*dt)
       velocity.add(speed).sub(v).clampLength(0,1.51)
       speed.copy(v)
       integrate(.5*dt)
    }
    last.copy(point)
    const scale=bob?22.6:5.81
    const fall=bob?36.1:3.93
    result.copy(lag).applyQuaternion(inv).multiplyScalar(bob?541:279)
    result.addScaledVector(down,fall)
    result.y-=down.y*fall
    result.y+=bob?8.1*(down.y+1):0
    result.multiplyScalar(scale*tanh(result.length()/scale)/Math.max(.000001,result.length()))
 }
}
export function hairMotion(bob){
 const left=pendulum(bob,-1),right=pendulum(bob,1)
 const down=V(),frame=new Quaternion(),pair={value:[V(),V()]}
 let last=NaN
 function step(root,time){
    const dt=time-last
    if(dt===0)return
    last=time
    root.updateWorldMatrix(true,false)
    root.getWorldQuaternion(frame).invert()
    down.set(0,-1,0).applyQuaternion(frame)
    left(root,frame,down,dt,pair.value[0])
    right(root,frame,down,dt,pair.value[1])
 }
 return {step,pair,bob}
}

// Keep the part fixed against the scalp. The bend increases towards the
// tips. Long locks lift slightly as they swing to preserve their length.
// The identical displacement drives solid hair, guard hairs and shadows.
const spring=`
  uniform vec3 locksBent[2];
  vec3 sway(vec3 p,float t){
     float side=smoothstep(-28.,28.,p.x);
     vec3 q=mix(locksBent[0],locksBent[1],side);
     #ifdef SHORT_CURL
       float loose=smoothstep(8.,68.,p.z+.32*abs(p.x));
       float end=smoothstep(.06,.87,t);
       float limit=1.-smoothstep(188.,214.,p.y);
       float weight=limit*(.287+.713*end)*(.413+.587*loose);
       q.z+=abs(q.x)*.19;
       q.y*=.57;
     #else
       float w=1.-smoothstep(-4.,175.,p.y);
       float weight=w*(.874+.126*smoothstep(.43,.948,t));
       float freeEnd=smoothstep(97.,121.,length(p.xz))*.072;
       weight*=1.+freeEnd;
       // Deflect inward motion at the cheek and jaw.
       q.x*=mix(.348,1.,smoothstep(12.,84.,p.z));
       float slide=smoothstep(-13.,55.,p.z);
       q.z=mix(q.z*.646,q.z,slide);
       q.y+=weight*.00357*dot(q.xz,q.xz);
     #endif
     return p+q*weight;
  }
`
export function flowShader(s,state){
 s.uniforms.locksBent=state.pair
 s.vertexShader=(state.bob?'':'#define SHORT_CURL\n')+spring+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed=sway(transformed,uv.y);`)
}
export function hairDepth(mesh,state){
 const m=new MeshDepthMaterial({depthPacking:RGBADepthPacking})
 m.onBeforeCompile=s=>flowShader(s,state)
 m.customProgramCacheKey=()=>state.bob?'sway-bob':'sway-fringe'
 mesh.customDepthMaterial=m
}

// Subdivide the long guides before the cross sections are transported.
// Uneven spacing is removed here so a turn near the part gets as many
// samples per millimetre as the long stroke down the cheek.
export function comb(guide,steps=24){
 let a=guide.map(p=>p.length===4?[...p,p[3]]:p)
 const part=(p,q,u)=>p.map((v,i)=>v+(q[i]-v)*u)
 for(let j=0;j<3;j++){
    const next=[a[0]]
    for(let k=1;k<a.length;k++){
       next.push(part(a[k-1],a[k],.25),part(a[k-1],a[k],.75))
    }
    next.push(a.at(-1));a=next
 }
 const distances=[0]
 for(let k=1;k<a.length;k++){
    const d=a[k],b=a[k-1]
    const length=Math.hypot(d[0]-b[0],d[1]-b[1],d[2]-b[2])
    distances.push(distances[k-1]+length)
 }
 let i=1
 return Array.from({length:steps+1},(_,k)=>{
    const target=distances.at(-1)*k/steps
    while(i<a.length-1&&distances[i]<target)i++
    const t=(target-distances[i-1])/Math.max(1.e-7,distances[i]-distances[i-1])
    return part(a[i-1],a[i],t)
 })
}
