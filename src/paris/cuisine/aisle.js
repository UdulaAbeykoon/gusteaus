import {bounds,furniture} from './serviceFloor.js'
const {hypot,min,max,floor,round,ceil,abs}=Math

// Plan with the same 28.6 cm body radius used for walking. The grid
// excludes people in transit. They have right of way in the live solver.
const cell=.066,{l,r,n,s}=bounds
const cols=floor((r-l)/cell)+1,rows=floor((s-n)/cell)+1,N=cols*rows
const xOf=k=>l+cell*(k%cols),zOf=k=>n+cell*floor(k/cols)
const diagonal=[-cols+1,cols+1,cols-1,-cols-1]
const steps=[1,cols,-1,-cols,...diagonal]
function costs(map){
 const cost=new Float32Array(N).fill(1)
 const margin=.546
 for(const b of furniture(map)){
    const x0=max(0,ceil((b.l-margin-l)/cell)),x1=min(cols-1,floor((b.r+margin-l)/cell))
    const z0=max(0,ceil((b.n-margin-n)/cell)),z1=min(rows-1,floor((b.s+margin-n)/cell))
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
       const k=j*cols+i
       if(!cost[k])continue
       const x=l+i*cell,z=n+j*cell
       const d=b.round?hypot(x-b.x,z-b.z)-b.round:hypot(max(b.l-x,0,x-b.r),max(b.n-z,0,z-b.s))
       if(d<.29)cost[k]=0
       else if(d<margin)cost[k]=max(cost[k],1+1.74*((margin-d)/.256)**2)
    }
 }
 for(let i=0;i<cols;i++)cost[i]=cost[N-1-i]=0
 for(let j=0;j<rows;j++)cost[cols*j]=cost[(j+1)*cols-1]=0
 return cost
}
const cache=new WeakMap()
export function aisles(map){
 if(cache.has(map))return cache.get(map)
 const cost=costs(map)
 const prev=new Int32Array(N),score=new Float64Array(N),rank=new Float64Array(N)
 const heap=new Int32Array(N+1),pos=new Int32Array(N)
 let count=0
 function push(v){
    let k=pos[v]||++count
    while(k>1&&rank[heap[k>>1]]>rank[v]){
       heap[k]=heap[k>>1];pos[heap[k]]=k;k>>=1
    }
    heap[k]=v;pos[v]=k
 }
 function pop(){
    const first=heap[1],tail=heap[count--]
    pos[first]=-1
    if(!count)return first
    let k=1
    while(k*2<=count){
       let m=k*2
       if(m<count&&rank[heap[m+1]]<rank[heap[m]])m++
       if(rank[heap[m]]>=rank[tail])break
       heap[k]=heap[m];pos[heap[k]]=k;k=m
    }
    heap[k]=tail;pos[tail]=k
    return first
 }
 const index=(x,z)=>round((x-l)/cell)+round((z-n)/cell)*cols
 function snap(p){
    let best=Infinity,result=-1
    const start=index(p.x,p.z)
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
       const k=start+i+cols*j
       if(!cost[k])continue
       const d=hypot(p.x-xOf(k),p.z-zOf(k))+.012*cost[k]
       if(d<best){best=d;result=k}
    }
    return result
 }
 function path(q,to){
    const start=snap(q),end=snap(to)
    if(start<0||end<0)return []
    count=0;score.fill(Infinity);pos.fill(0)
    score[start]=0;rank[start]=0
    push(start)
    const a=end%cols,b=floor(end/cols)
    while(count){
       const k=pop()
       if(k===end){
          const points=[{x:to.x,z:to.z}]
          for(let p=k;p!==start;p=prev[p])points.push({x:xOf(p),z:zOf(p)})
          return points.reverse()
       }
       for(let i=0;i<8;i++){
          const v=k+steps[i]
          if(!cost[v]||pos[v]===-1)continue
          const diag=i>=4
          if(diag&&(!cost[k+steps[i-4]]||!cost[k+steps[(i-3)%4]]))continue
          const d=score[k]+(diag?Math.SQRT2:1)*.5*(cost[v]+cost[k])
          if(score[v]<=d)continue
          prev[v]=k;score[v]=d
          const dx=abs(a-v%cols),dz=abs(b-floor(v/cols))
          rank[v]=d+max(dx,dz)+(Math.SQRT2-1)*min(dx,dz)
          push(v)
       }
    }
    return []
 }
 // Skip intermediate cells that can be walked in a straight line.
 // Maintain a cushion near the backs of the chairs. Narrow gaps do
 // allow one step at a time if there is no wider way through.
 function clear(q,to){
    const dx=to.x-q.x,dz=to.z-q.z,m=ceil(hypot(dx,dz)/.025)
    for(let j=2;j<=m;j++){
       const w=cost[index(q.x+dx*j/m,q.z+dz*j/m)]
       if(!w||w>2.16&&j>4&&j<m-2)return false
    }
    return true
 }
 let goal,lastPath
 function guide(q,site){
    const to=site.stand
    let i=-1,d=Infinity
    if(goal===site)for(let j=0;j<lastPath.length;j++){
       const p=lastPath[j],d2=(p.x-q.x)**2+(p.z-q.z)**2
       if(d2<d){i=j;d=d2}
    }
    if(i<0||d>.155){
       lastPath=path(q,to);goal=site;i=0
    }
    if(hypot(q.x-to.x,q.z-to.z)<1.008||!lastPath.length)return site
    for(let j=lastPath.length-1;j>=i;j--){
       const p=lastPath[j]
       if(hypot(p.x-q.x,p.z-q.z)>4.832||!clear(q,p))continue
       if(j>=lastPath.length-2)return site
       i=j;break
    }
    let point=lastPath[i]
    while(i<lastPath.length-1&&hypot(point.x-q.x,point.z-q.z)<.321)point=lastPath[++i]
    return {...point,stand:point,y:.812,label:site.label||site.name,via:true}
 }
 const result={path,guide}
 cache.set(map,result)
 return result
}
