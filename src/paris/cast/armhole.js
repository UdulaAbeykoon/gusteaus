import {V,PI,TAU,sin,cos,mix,ease,gaussian as g} from './atelier.js'

// Sleeve openings are cut into the actual chest and back panels. Each
// half has 28 edges in the same angular order as the corresponding
// half sleeve. All measurements below are in garment millimetres.
const cuts=[
 [1279,1442,.651],[1157,1280,.731],[1242,1438,.674],[1141,1285,.745]
]
const half=28
export function pattern(shape,who,hem,neck,panel,make){
 const [low,high,width]=cuts[who]
 const level=(high+low)/2,span=(high-low)/2
 const front=57,lower=63,upper=12
 const rows=lower+half+upper
 // Split only in the armhole. Below the armpit and across the top of
 // the shoulder the panels share normals, colour and skin weights.
 const row=i=>{
    if(i<=lower)return [mix(hem,low,i/lower),0]
    if(i>=lower+half)return [mix(high,neck,(i-lower-half)/upper),0]
    const t=PI*(i-lower)/half
    return [level-span*cos(t),width*sin(t)]
 }
 const first=shape.p.length/3
 const part=(back,n)=>shape.patch(n,rows,(u,t,i)=>{
    const [y,w]=row(i),j=mix(-PI/2+w,PI/2-w,u)
    const a=back?j+PI:j
    const p=make(a>PI?a-TAU:a,y)
    if(back&&a>PI)p[4]+=8.5
    return p
 })
 part(false,front)
 const second=shape.p.length/3
 part(true,front)
 for(let i=0;i<=rows;i++)if(i<=lower||i>=lower+half){
    const a=first+i*(front+1),b=second+i*(front+1)
    shape.seams.push(a+front,b,a,b+front)
 }
 // The stitched line and its first sleeve row sample the same boundary.
 const edge=(s,a)=>panel(s*(PI/2-width*cos(a)),level+s*span*sin(a))
 return {edge,around:2*half}
}

// A set-in sleeve has a curved crown over the deltoid and almost no
// excess at the underarm. Its first ring takes the bodice skin weights,
// its last continues along the upper-arm axis with matching tangents.
export function crown(edge,s,arm,upper,shoulder,end,angle,phase,ring){
 const y=s*sin(angle),z=cos(angle)
 const start=V(...edge(s,angle))
 const rise=ease(-.891,.894,y)
 const r=shoulder
 const arc=.174+.826*rise
 const height=arm.y+r*(y*.957+.035)
 const breadth=r*(.214+.809*rise)
 const middle=V(arm.x+s*(.347-.096*y)*r,height,arm.z+z*r*1.136)
 const lead=middle.lerp(start,.121+.463*(1-rise))
 lead.x+=s*breadth*.289
 lead.y+=rise*(.13*r)+1.31
 if(arm.x*s<149){
    const slack=g((y+1)/.583)
    lead.x-=s*slack*12;lead.y-=17.1*slack
 }
 const tang=V(...ring).addScaledVector(upper,-end*(.271+.46*rise+.086*z*z))
 tang.y+=rise*.301*r
 const t=phase,v=1-t
 if(arm.x*s<149){
    const under=g((1+y)/.751)
    lead.y=mix(lead.y,start.y-2.4,under)
    lead.x=mix(lead.x,start.x+12*s,under)
    tang.lerp(start,.214*under)
 }
 const p=start.multiplyScalar(v*v*v).addScaledVector(lead,3*v*v*t)
 p.addScaledVector(tang,3*v*t*t).addScaledVector(V(...ring),t*t*t)
 // Press the seam, then let small gathers fall out across the biceps.
 const groove=g((t-.046)/.041),rim=g((t-.101)/.058)
 const gather=sin(angle*12+.894*t+1.79*sin(angle*3))*(1.854+.547*sin(angle*15))
 const f=arc*ease(0,.092,t)*(-2.49*groove+1.548*rim+g((t-.267)/.226)*gather)
 p.x+=s*f*.773;p.y+=f*y*.477;p.z+=f*z*.8
 return p.toArray()
}
