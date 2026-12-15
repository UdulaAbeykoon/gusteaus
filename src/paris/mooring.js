import {berth,seine} from './seine.js'
const {x:X,z:Z,y:Y,beam,length}=berth
const L=length*.5,R=beam*.5
export const gangway={x:8.381,a:2.684,b:5.813,w:1.61}
export const cabin={x:0,w:13.402,d:4.191,h:2.423,r:.73}
export const lounge=[-4.86,-2.43,0,2.43,4.86]
export const bridgeHouse={x:-4.617,w:3.179,d:3.118,h:2.173}
export const stack=1.876
export const stationary=x=>Math.abs(x)<8.679
export function beamAt(x){
 const a=x<0?8.71:10.729
 const q=Math.max(0,Math.min(1,(Math.abs(x)-a)/(L-a)))
 return R*(x<0?1-.969*q**1.964:Math.sqrt(1-.946*q*q))
}
export function crownAt(z){
 return cabin.h-.11*(z/2.243)**2
}
// The launch is moored at two points. Long wake waves pitch the hull,
// while the shorter transverse waves roll it against the fenders.
export function tide(t,float){
 float.h=.021*Math.sin(t*1.144)+.008*Math.sin(t*2.46+.72)
 float.heel=.00521*Math.sin(t*.682+.47)+.00194*Math.sin(t*1.573+.91)
 float.trim=.00163*Math.sin(t*.963-.134)-.00094*Math.sin(t*1.724)
}
export const offsetAt=(float,x,z)=>float.h+float.heel*(z-Z)+float.trim*(x-X)
export function wetDeck(b,x,z){
 const f=b.berth
 if(b.tether)return lineHeight(b,onLine(b,x,z))
 if(b.gangway){
    const {a,b}=gangway
    const blend=Math.min(1,Math.max(0,(b+Z-z)/(b-a)))
    return seine.quay+.012+blend*(Y-seine.quay+offsetAt(f,x,Z+a))
 }
 return b.top+offsetAt(f,x,z)+(b.camber?crownAt(z-Z)-cabin.h:0)
}
export const railStops=[]
for(let i=0;i<=42;i++){
 const x=L*(2*i/42-1)+(i===40?.159:0)
 for(const s of [-1,1])railStops.push({x,z:s*(beamAt(x)-.075),side:s,last:i===42,next:L*(2*(i+1)/42-1)+(i===39?.159:0)})
}
export const alongRail=(x,s)=>s<0||Math.abs(x-gangway.x)>1.061
// A taut line running to a moving cleat. Its curve is also the rat's
// support surface. Height denotes the crown of the rope, in metres.
export const onLine=(b,x,z)=>Math.min(1,Math.max(0,((x-b.x)*b.ux+(z-b.z)*b.uz)/b.length))
export const offLine=(b,x,z)=>(x-b.x)*b.uz-(z-b.z)*b.ux
export const bedAt=(b,t)=>Math.max(0,Math.min(1,(t*b.length-.182)/(b.length-.364)))
export const lineHeight=(b,t)=>{
   const y=Y+.383+offsetAt(b.berth,b.endX,b.endZ)
   // The line beds into each fitting before it starts to hang. Flatten
   // the last few centimetres at either end, including at low tide.
   const u=bedAt(b,t)
   return b.top+(y-b.top)*u-4*u*(1-u)*b.sag
}
function tether(ring,u,float){
   const endX=X+u,endZ=Z+beamAt(u)-.431
   const {x,z,top}=ring,dx=endX-x,dz=endZ-z,length=Math.hypot(dx,dz)
   return {x,z,endX,endZ,top,ux:dx/length,uz:dz/length,length,sag:length*.0271,
        kind:'line',berth:float,tether:true}
}
export function shipPlan(slab,anchor,rings){
 const float={}
 tide(0,float)
 const solids=[]
 const add=(x,z,w,d,y,h,kind)=>{
    const b=slab(X+x,Z+z,w,d,Y+y+h,Y+y,kind)
    b.berth=float;solids.push(b)
    return b
 }
 const round=(x,z,r,y,h,kind)=>{
    const b=add(x,z,r*2,r*2,y,h,kind);b.round=r
    return b
 }
 const {x,a,b,w}=gangway
 const link=slab(X+x,Z+(a+b)*.5,w,b-a,seine.quay+.003,seine.quay-.145,'gangway')
 link.rise=.265;link.berth=float;link.gangway=true
 for(const s of [-1,1]){
    const u=X+x+s*(w*.5-.043),z=Z+(a+b)*.5
    slab(u,z,.044,b-a,seine.quay+1.129,seine.quay+.116,'rail')
 }
 const left=-8.71,right=10.729,hold=(u,v)=>add((u+v)*.5,0,v-u,2*beamAt((u+v)*.5),-2.33,2.33,'deck')
 hold(left,right)
 for(let i=0;i<26;i++){
    hold(-L+(L+left)*i/26,-L+(L+left)*(i+1)/26)
    hold(right+(L-right)*i/26,right+(L-right)*(i+1)/26)
 }
 // Leave the central aisle, the promenade and both doorways open.
 const r=cabin.w*.5,q=cabin.d*.5
 for(let s of [-1,1]){
    add(0,q*s,cabin.w,.112,0,2.329,'coaming')
    for(let t of [-1,1]){
       add(r*t,s*(q+cabin.r)*.5,.136,q-cabin.r,0,2.337,'coaming')
    }
    add(r*s,0,.137,2*cabin.r,2.121,.184,'lintel')
    for(const x of lounge){
       add(x,1.784*s,2.34,.527,0,.458,'seat')
       add(x,1.989*s,2.34,.124,.458,.627,'seat')
       round(x,1.071*s,.176,0,.043,'plinth')
       round(x,1.071*s,.055,.043,.648,'stanchion')
       round(x,1.071*s,.364,.691,.073,'table')
       round(x,1.153*s,.074,.764,.318,'lantern')
       for(const j of [-1,1])round(x+j*.196,1.071*s,.047,.764,.076,'coffee')
    }
    for(const x of [-9.672,11.481]){
       const z=s*(x<0?1.428:1.577)
       add(x,z,1.84,.51,0,.435,'seat')
       add(x,z+s*.224,1.85,.07,.424,.448,'seat')
    }
    for(const x of [-10.957,-7.33,7.097,10.966,13.019]){
       if(!alongRail(x,s))continue
       round(x,s*(beamAt(x)-.431),.139,0,.383,'cleat')
    }
 }
 const roof=add(0,0,cabin.w+.467,cabin.d+.374,2.141,cabin.h-2.141,'awning')
 roof.camber=true;roof.rise=.015
 const B=bridgeHouse
 add(B.x,0,B.w,B.d,cabin.h-.07,B.h+.07,'helm')
 add(B.x,0,B.w+.169,B.d+.18,cabin.h+B.h,.108,'canopy')
 round(stack,0,.571,cabin.h,3.792,'funnel')
 round(12.422,0,.048,0,3.399,'mast')
 round(-12.971,0,.041,0,2.076,'mast')
 for(const node of railStops){
    const {x,z,side}=node
    if(alongRail(x,side))round(x,z,.029,0,.933,'railing')
    if(!node.last&&alongRail(x+.35,side)){
       const v=(x+node.next)*.5
       add(v,side*(beamAt(v)-.075),node.next-x+.02,.048,.891,.044,'rail')
    }
 }
 anchor(X+B.x,Y+cabin.h+B.h+.327,Z,'post')
 anchor(X+stack,Y+cabin.h+3.794,Z,'post')
 anchor(X+12.422,Y+3.409,Z,'post')
 const bank=rings.filter(b=>b.z>Z&&Math.abs(b.z-Z)<7.7)
 const lines=[tether(bank.filter(b=>b.x<X-L).at(-1),-10.957,float),
              tether(bank.find(b=>b.x>X+L),13.019,float)]
 return {float,solids,link,lines}
}
