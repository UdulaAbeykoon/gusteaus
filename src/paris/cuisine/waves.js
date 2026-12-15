// Viscous surface waves in metres. Advance on the simulation clock, so
// pausing, rendering a second view, or skipping a frame cannot move food.
// Use the same disk for every pot, with a reflecting (no flux) edge.
const {min,max,ceil,floor,exp,abs,cos,sin}=Math
const n=49,mid=(n-1)/2,cells=n*n
const disk=[],neighbors=[]
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(i-mid)/(mid-1),z=(j-mid)/(mid-1)
   if(x*x+z*z<=1.001)disk.push(i+j*n)
}
const used=new Uint8Array(cells)
for(const i of disk)used[i]=1
for(const i of disk)for(const d of [-1,1,-n,n])neighbors.push(used[i+d]?i+d:i)
const interior=new Uint16Array(disk),next=new Uint16Array(neighbors)
const hole=new Float32Array(cells)
const blank=()=>new Float32Array(cells)
const lerp=(x,y,f)=>x+f*(y-x)
function bilinear(data,k,x,z){
   return lerp(lerp(data[k],data[k+1],x),lerp(data[k+n],data[k+n+1],x),z)
}
export class Ripples{
 constructor(radius){
    this.r=radius
    this.scale=(mid-1)/radius
    this.speed=.474+.763*radius
    this.height=blank()
    this.v=blank()
    this.ax=blank()
    this.sx=blank();this.sz=blank()
    this.life=0
    this.revision=0
    this.gradient=-1
 }
 // A pressure impulse under the centre with an equal and opposite
 // annulus around it. Rebalance even at the wall to conserve volume.
 disturb(x,z,width,kick,dx=0,dz=0){
    this.life=2.42
    const a=this.scale,b=1/(a*width)
    const u=x*a+mid,v=z*a+mid,cut=2.42/b
    const i0=max(1,ceil(u-cut)),i1=min(n-2,floor(u+cut))
    const j0=max(1,ceil(v-cut)),j1=min(n-2,floor(v+cut))
    let sum=0,count=0
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
       const k=j*n+i
       if(!used[k])continue
       const s=(i-u)*b,t=(j-v)*b
       const r=s*s+t*t
       if(r>5.845){hole[k]=0;continue}
       const w=exp(-r)
       // Breaking the symmetry with three harmonics gives a distinct
       // rising sheet on each side of the character or utensil.
       const f=kick*(r-1)*(1+s*t*.19+s*.064)+(s*dx+t*dz)
       this.v[k]+=f*w
       hole[k]=w
       sum+=f*w
       count+=w
    }
    if(!count)return
    const mean=sum/count
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
       const k=j*n+i
       if(used[k])this.v[k]-=mean*hole[k]
    }
 }
 strike(x,z,power){
    const w=min(this.r*.318,.064)
    this.disturb(x,z,w,1.173*power)
    this.disturb(x,z,.593*w,-.716*power)
 }
 step(dt){
    if(this.life<=0)return
    this.life-=dt
    this.revision++
    const {height:h,v,ax}=this
    if(this.life<=0){
       h.fill(0);v.fill(0)
       return
    }
    // The fastest wave travels less than .58 cells per substep.
    const c=this.speed*this.scale
    const steps=ceil(c*dt/.578),s=dt/steps
    const drag=exp(-4.67*s),lap=s*c*c,spread=min(.061,s*7.192)
    for(let j=0;j<steps;j++){
       for(let i=0,k=0;i<interior.length;i++,k+=4){
          const id=interior[i],l=next[k],r=next[k+1],a=next[k+2],b=next[k+3]
          const d=h[l]+h[r]+h[a]+h[b]-4*h[id]
          const e=v[l]+v[r]+v[a]+v[b]-4*v[id]
          ax[id]=lap*d+spread*e
       }
       for(let i=0;i<interior.length;i++){
          const id=interior[i]
          v[id]=(v[id]+ax[id])*drag
          h[id]+=s*v[id]
       }
    }
 }
 at(x,z){
    if(this.life<=0)return 0
    const u=x*this.scale+mid,v=z*this.scale+mid
    const i=floor(u),j=floor(v)
    if(i<0||j<0||i>=n-1||j>=n-1)return 0
    return bilinear(this.height,i+j*n,u-i,v-j)
 }
 slopes(){
    if(this.gradient===this.revision)return
    const {height:h,sx,sz}=this
    for(let i=0,k=0;i<interior.length;i++,k+=4){
       const id=interior[i]
       sx[id]=(h[next[k+1]]-h[next[k]])*.5*this.scale
       sz[id]=(h[next[k+3]]-h[next[k+2]])*.5*this.scale
    }
    this.gradient=this.revision
 }
 transfer(lookup,result){
    if(this.life<=0){result.fill(0);return}
    this.slopes()
    for(let k=0;k<lookup.length;k+=3){
       const idx=lookup[k],u=lookup[k+1],v=lookup[k+2]
       result[k]=bilinear(this.height,idx,u,v)
       result[k+1]=bilinear(this.sx,idx,u,v)
       result[k+2]=bilinear(this.sz,idx,u,v)
    }
 }
}
// Coordinates and indices can be shared across all of the render meshes.
export function surfaceLookup(points){
 const locations=new Float32Array(points.length)
 for(let k=0;k<points.length;k+=3){
    const u=mid+points[k]*(mid-1)*.975,v=mid+points[k+2]*(mid-1)*.975
    const i=floor(u),j=floor(v)
    locations[k]=i+j*n
    locations[k+1]=u-i
    locations[k+2]=v-j
 }
 return locations
}
export function waveAt(q,site,x,z,force){
 q.waves??=new Ripples(site.radius)
 q.waves.strike(x,z,force)
}
export function waves(q,site,dt,r,active,on){
 const c=r.cooking,R=site.radius
 const moving=on&&r.speed>.005
 const stirring=active&&c.state==='stir'&&(q.paddle?q.paddle.motion>.004:abs(c.motion)>.008)
 if(!q.waves&&!moving&&!stirring)return
 const w=q.waves??=new Ripples(R)
 if(stirring){
    if(q.paddle){
       const {x,z,vx,vz}=q.paddle
       const k=dt*2.513/R
       w.disturb(x,z,.034,0,k*vx,k*vz)
    }else{
       const a=c.angle+r.chef.a,d=R*.519*(.92+.08*c.motion)
       const x=sin(a),z=cos(a),p=dt*6.84*c.motion
       w.disturb(x*d,z*d,.034,0,p*z,-p*x)
    }
 }
 if(moving){
    const p=dt*10.76
    w.disturb(q.swimX,q.swimZ,.047,0,r.vel.x*p,r.vel.z*p)
 }
 w.step(dt)
}

