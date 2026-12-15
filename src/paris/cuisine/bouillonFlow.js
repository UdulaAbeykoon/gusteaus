import {clamp,ease,mix} from '../../run.js'
import {flavours,slices,pieceRadius,topBatches} from './stations.js'
import {potager} from './potager.js'
const {sin,cos,exp,abs,min,max,sqrt,PI}=Math
const turn=PI*2
// A full prep bowl carries three batches. Individual rounds that the rat
// throws into the pot are tracked separately, including Colette's caps.
export const surfaceCount=slices*topBatches
export const spoonReach=c=>c.stirRadius||.519*(.92+.08*c.motion)
export const roundScale=i=>.66+.14*sin(2.368*i)
export const houseScale=(i,r)=>(.674+.097*cos(i*4.61))*min(1,r*5.33)
export const layerRadius=(i,t)=>{
 const layer=Math.floor(i/slices)
 return layer===0?.647+.083*sin(i*1.867+t):layer===1?.384+.149*cos(i):.798+.043*cos(i*3.728+t)
}
// The centre of the bowl of the wooden spoon sits just below the surface.
// Derive the force in water coordinates from the same path that places it
// in the cook's hand. A radial stroke has a wake but no angular credit.
export function paddle(q,r,site,active,dt){
 const c=r.cooking
 const stirring=active&&c.state==='stir'
 if(!stirring){q.paddle=null;return}
 const a=c.angle+r.chef.a,d=site.radius*spoonReach(c)
 const x=sin(a)*d,z=cos(a)*d
 if(!q.paddle)q.paddle={x,z,vx:0,vz:0,motion:0,weight:0,d}
 const p=q.paddle
 const scale=min(1/dt,1.391/max(1e-7,sqrt((x-p.x)**2+(z-p.z)**2)))
 p.vx=(x-p.x)*scale;p.vz=(z-p.z)*scale
 p.motion=sqrt(p.vx*p.vx+p.vz*p.vz)
 p.x=x;p.z=z;p.d=d
 p.weight=min(1,p.weight+dt*8.811)
}
function floating(x,z,rad,size,source){
 return {x,z,rad,size,source,vx:0,vz:0,y:0,spin:0,tumble:0,turn:0,heel:0}
}
function layout(q,r,site,pan,flow){
 const R=site.radius,offset=site.i*13.147,t=r.clock,theta=q.turn*.821
 const fresh=pan.types.length>0
 const num=fresh?min(surfaceCount,pan.types.length*slices):flow.menu.cuts.length
 if(flow.touch!==pan.touch||num!==flow.cuts.length){
    flow.touch=pan.touch
    flow.cuts.length=0
    for(let i=0;i<num;i++){
       const depth=Math.floor(i/slices)
       const id=fresh?pan.types.at(-1-depth):flow.menu.cuts[i]
       const rad=fresh?layerRadius(i,t):.492+.179*sin(i*9.136+offset+.4*t)
       const a=fresh?i*turn/slices+.523*depth+theta*(1.344-.402*rad)+t*.136+(i+offset)*.01:
           .95+offset+i*turn/num+t*.177+q.drift+.11*sin(i)+theta*(1.264-.402*rad)
       const size=flavours[id].r*(fresh?roundScale(i):houseScale(i,R))
       const piece=floating(R*rad*sin(a),R*rad*cos(a),rad,size,id)
       piece.heading=a
       flow.cuts.push(piece)
    }
 }
 if(pan.pieces.length!==flow.pieces.length||flow.pieces[0]?.source!==pan.pieces[0]){
    const old=flow.pieces
    flow.pieces=pan.pieces.map(source=>{
       const kept=old.find(o=>o.source===source)
       if(kept)return kept
       const {at,phase,rad}=source,age=max(0,t-at)
       const a=phase+theta+q.drift+age*(.173+.041*rad)
       const d=R*(rad+.16*ease(.031,1.493,age)+.079*sin(age*1.917))
       const piece=floating(sin(a)*d,cos(a)*d,rad,source.round?.r??pieceRadius,source)
       piece.heading=a
       return piece
    })
 }
}
// Soft contacts let wet slices overlap a little at the edge and make one
// dip beneath another if a large batch is crowded against the wall.
function separate(a,b){
 const x=b.x-a.x,z=b.z-a.z,range=.946*(a.size+b.size),gap=x*x+z*z
 if(gap>=range*range)return
 const d=sqrt(gap),u=d>1e-7?x/d:sin(a.heading),v=d>1e-7?z/d:cos(a.heading)
 const shift=(range-d)*.862
 const ratio=a.size/(a.size+b.size)
 a.x-=u*shift*(1-ratio);a.z-=v*shift*(1-ratio)
 b.x+=u*shift*ratio;b.z+=v*shift*ratio
 a.pressure=max(a.pressure,shift)
 b.pressure=max(b.pressure,.37*shift)
}
function edge(p,limit){
 const d=p.x*p.x+p.z*p.z
 if(d<=limit*limit)return
 const ratio=limit/sqrt(d)
 p.x*=ratio;p.z*=ratio
}
function around(p,x,z,size){
 const u=p.x-x,v=p.z-z
 const d=u*u+v*v
 if(d>=size*size)return
 const l=sqrt(d)
 const offset=size-l
 p.x+=offset*(l>1e-7?u/l:sin(p.heading))
 p.z+=offset*(l>1e-7?v/l:cos(p.heading))
 p.pressure=max(p.pressure,.62*offset)
}
function sweep(p,s,dt){
 const dx=p.x-s.x,dz=p.z-s.z
 const d=sqrt(dx*dx+dz*dz)
 const envelope=1-ease(.021+p.size,.098+p.size,d)
 if(!envelope)return
 const strength=envelope*s.weight
 const turn=(s.vx*dz-s.vz*dx)/max(.035,d)
 const tap=max(0,(s.vx*dx+s.vz*dz)/max(.008,d))
 const wake=dt*strength*clamp(s.motion*1.3)
 p.x+=wake*(s.vx*.46+tap*dx*6)
 p.z+=wake*(s.vz*.46+tap*dz*6)
 p.tumble+=turn*strength*dt*19.41
 p.heel=max(p.heel,strength*clamp(.19*abs(turn)+1.49*tap))
}

export function drift(q,r,site,pan,dt){
 const s=q.paddle,R=site.radius
 if(!q.flow&&!s&&!pan.types.length&&!pan.pieces.length&&q.swim<.012)return
 const flow=q.flow??={cuts:[],pieces:[],menu:potager(site.i),all:[],touch:null}
 layout(q,r,site,pan,flow)
 // In quiescent stock use a slow current. Previous velocity carries a
 // displaced slice along after the player changes direction or lifts out.
 const t=r.clock,list=flow.all
 list.length=0
 const calm=exp(-dt*8.18)
 for(const p of flow.cuts)list.push(p)
 for(const p of flow.pieces)list.push(p)
 const crowded=list.length>13
 for(let i=0;i<list.length;i++){
    const p=list[i]
    const single=i>=flow.cuts.length
    const age=single?t-p.source.at:Infinity
    const base=single?p.rad+.153*ease(.061,1.413,age):p.rad
    const rest=min(.87,base+.074*sin(i*9.311+t*1.133))
    const radius=sqrt(p.x*p.x+p.z*p.z)
    const pull=(rest*R-radius)*.82/max(.012,radius)
    const spin=q.speed*.821*(1.302-.418*radius/R)+.133+.061*sin(t*.371+7*i)
    const u=.0083*sin(8.742*i+t*.961)
    const v=.0083*cos(i*2.746+t*1.151)
    const vx=p.z*spin+pull*p.x+u,vz=-p.x*spin+pull*p.z+v
    p.vx=mix(vx,p.vx,calm);p.vz=mix(vz,p.vz,calm)
    p.oldX=p.x;p.oldZ=p.z
    p.x+=dt*p.vx;p.z+=dt*p.vz
    p.pressure=0;p.heel*=exp(-dt*7.352)
    if(s)sweep(p,s,dt)
    p.heading+=dt*spin
 }
 const iterations=crowded?4:2
 for(let n=0;n<iterations;n++){
    for(let i=0;i<list.length;i++){
       const p=list[i]
       for(let j=i+1;j<list.length;j++)separate(p,list[j])
       if(q.swim>.02)around(p,q.swimX,q.swimZ,(.067+.812*p.size)*q.swim)
       if(s)around(p,s.x,s.z,(.031+.913*p.size)*s.weight)
       edge(p,R*.968-p.size*.921)
    }
 }
 for(const p of list){
    // Retain some of the speed from a brush with the spoon, but do
    // not amplify a positional correction into a jump on the next step.
    const speedX=(p.x-p.oldX)/dt,speedZ=(p.z-p.oldZ)/dt
    const k=.271*(1-exp(-dt*91))
    p.vx=mix(p.vx,clamp(speedX,-.73,.73),k)
    p.vz=mix(p.vz,clamp(speedZ,-.73,.73),k)
    p.tumble*=exp(-dt*3.778)
    p.spin+=dt*p.tumble
    const lean=min(.97,(crowded?23:16)*p.pressure)+p.heel*.273
    p.turn=mix(p.turn,min(.73,lean),1-exp(-dt*32))
    p.y=mix(p.y,-min(.022,p.pressure*.872)-.008*p.heel,1-exp(-dt*29))
 }
}
