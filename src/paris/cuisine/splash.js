// A splash starts as one rising sheet with uneven fingers at the top.
// Drops separate with their own launch times and velocities. Their
// return to the liquid adds smaller waves at the points of impact.
const {sin,cos,min,max,PI,sqrt,hypot,abs}=Math
const tau=PI*2
export const count=92
const seed=i=>{
 const x=sin(17.117*i+1.913)*137.15
 return x-Math.floor(x)
}
export function finger(a){
 const phase=a+.041*cos(5*a)+.027*sin(11*a)
 const n=.51+.257*cos(5*phase+.775)+.231*sin(11*phase-.947)
 const main=(.5+.5*sin(14*phase+.242))**3
 const minor=(.5+.5*cos(9*phase-1.35))**5
 return .192+.202*n+.417*main+.208*minor+.029*sin(37*a)
}
export function distanceToWall(site,q,ux,uz){
 const along=q.x*ux+q.z*uz
 const side=q.x*uz-q.z*ux
 const reach=site.radius*.927
 return sqrt(max(0,reach*reach-side*side))-along
}
export function sheetHeight(age,power,f){
    const t=max(0,age-.012*(1-f))
    const launch=(.581+.726*f)*(.353+.59*power)
    return max(0,(launch-5.17*t)*t)
}
export function widthAt(age,power){
 return .041+.048*power*min(1,age*6.71)
}
export function jets(site,q){
 const A=q.amplitude
 const seed0=seed(3.17*q.splash+site.i)*tau
 const drops=[]
 for(let i=0;i<count;i++){
    const j=i+311*seed0
    const a=i*2.399963,dir=a+seed0,ux=cos(dir),uz=sin(dir)
    const f=finger(a)
    const start=.026+.084*seed(4.49*j)
    const size=(.00068+.00264*seed(j+.77)**2+.00181*f**4)*(.58+.419*A)
    const top=sheetHeight(start,A,f)
    const h=top*(.644+.34*seed(j+104))
    const vy=(.28+1.223*seed(j+62)+f*.267)*(.442+.471*A)
    const end=(vy+sqrt(vy*vy+19.62*h))/9.81
    const wall=distanceToWall(site,q,ux,uz)
    if(wall<.02)continue
    const src=min(wall*.89,(widthAt(start,A)+.014*(f-.34))*(.832+.214*seed(j+143)))
    const velocity=min(max(0,(wall-src-.002)/end),.147+.632*seed(j+2))
    const arrival=src+end*velocity
    const fall=start+end
    drops.push({start,fall,a:dir,ux,uz,size,src,h,vy,velocity,
       x:q.x+ux*arrival,z:q.z+uz*arrival})
 }
 drops.sort((a,b)=>a.fall-b.fall)
 return {seed0,drops,landed:0}
}
export function returnDrops(q,t){
 const spray=q.spray
 if(!spray)return
 const {drops}=spray
 const elapsed=t-q.splash
 while(spray.landed<drops.length&&drops[spray.landed].fall<=elapsed){
    const {x,z,size}=drops[spray.landed++]
    if(size>.00184)q.waves.disturb(x,z,.012+size,-.121*size/.004)
 }
 if(elapsed>.601)q.spray=null
}
