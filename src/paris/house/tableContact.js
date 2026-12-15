// Measurements in the seated model's coordinate system. Use each shoe's
// actual outline. A single box across two feet closes the aisle to a rat.
// Positions in the fit table are millimetres, the simulation uses metres.
const fit={
 teacher:{
   shoe:[[143,286,72,113],[151,359,76,93],[176,414,69,81],[182,482,66,66]],
   left:[6,10],leg:[152,296,343,88],body:[232,1145,1373,1551,171]},
 judge:{
   shoe:[[134,269,57,105],[140,316,63,89],[149,378,57,73],[154,423,54,61]],
   left:[6,56],leg:[134,281,319,73],body:[194,1072,1316,1449,128]},
 'business-woman':{
   shoe:[[119,287,49,107],[123,348,53,86],[138,396,49,62],[146,436,41,52]],
   left:[6,58],leg:[128,302,343,68],body:[176,1017,1252,1368,116]},
 'elderly-man':{
   shoe:[[141,272,67,125],[154,334,89,95],[179,384,89,82],[203,435,71,75]],
   left:[-1,57],leg:[144,296,326,85],body:[196,1102,1341,1526,182]},
 'elderly-woman':{
   shoe:[[130,298,47,112],[142,361,52,101],[167,413,57,95],[175,477,52,73]],
   left:[7,62],leg:[139,322,348,78],body:[184,1027,1281,1475,143]},
 man:{
   shoe:[[139,284,53,115],[155,352,63,96],[184,404,65,86],[191,477,61,63]],
   left:[3,56],leg:[143,321,347,75],body:[204,1094,1364,1474,124]}
}
export function footprint(id,s,put){
 const {shoe,left}=fit[id]
 for(const [x,z,r,y] of shoe){
   put(s*(x+(s>0?left[0]:0))*.001,(z+(s>0?left[1]:0))*.001,r*.001,y*.001)
 }
}
export function guestPieces(c,disk,bake,floor){
 const {id,model}=c.guest
 const {leg:[x,heel,knee,r],left,body:[w,h,neck,top,skull]}=fit[model]
 const parts=[]
 function piece(u,v,r,y,t,kind='guest',travel=0){
   const X=c.x-c.dz*u-c.dx*v,Z=c.z+c.dx*u-c.dz*v
   if(bake)return disk(X,Z,r,y,t-y,kind,4)
   // Index the reach of the joint once. The narrow cylinder follows the
   // same pose as the skin. Moving it never rebuilds the spatial index.
   const b=disk(X,Z,r+travel,y,t-y,kind)
   if(!b)return
   b.person=id
   if(travel){
     const d=r*2
     b.w=b.d=d;b.round=r
     function position(x,z,lo,hi){
        const a=c.x-c.dz*x-c.dx*z,k=c.z+c.dx*x-c.dz*z
        b.x=a;b.z=k;b.l=a-r;b.r=a+r;b.n=k-r;b.s=k+r
        b.y0=floor+lo;b.top=floor+hi
     }
     b.moving=true;position(u,v,y,t)
     parts.push(b)
     return position
   }
 }
 for(const s of [-1,1]){
   const X=x*s*.001,K=knee*.001,H=(heel+(s>0?left[1]:0))*.001,R=r*.001
   footprint(model,s,(x,z,r,y)=>piece(x,z,r,0,y,'shoe'))
   piece(X,H,R,.053,.252,'leg')
   piece(X,.69*K+.31*H,R,.182,.48,'leg')
   piece(X,K-.028,R,.401,.563,'knee')
   piece(X,.177,R+.009,.435,.59,'knee')
   piece(s*w*.000411,.014,w*.000599,.454,.617)
   piece(s*w*.000428,.022,w*.000617,.568,h*.001)
 }
 if(bake){
   piece(0,.11,skull*.001,h*.001,top*.001)
   return
 }
 const head=piece(0,.114,skull*.001,neck*.001-.121,top*.001,'guest',.172)
 const arms=[]
 for(const s of [-1,1]){
   const link=(r,z,reach)=>piece(.193*s,z,r,.806,1.04,'sleeve',reach)
   arms.push([link(.077,.073,.241),link(.069,.115,.276),link(.063,.207,.312),link(.051,.273,.281),link(.064,.318,.319)])
 }
 const glass=c.guest.meal==='dessert'&&piece(-.15,.424,.035,.85,1.039,'glass',.192)
 const menu=model==='business-woman'&&[-2,-1,0,1,2].map(j=>piece(.055*j,.478,.03,.826,1.03,'menu',.102))
 const spoon=(model==='teacher'||c.guest.service)&&piece(0,.471,.028,.814,.842,'spoon',.341)
 return {id,c,parts,head,arms,glass,menu,spoon,height:top*.001}
}
