// One section through the covered passage between the two roof terraces.
// Datum in metres above the street. The short copper chute remains on its west side.
export const passage={l:-1.675,r:1.143,n:67.08209637380205,s:72,low:22.6,high:23,underside:19.43}
export const slope=(passage.high-passage.low)/(passage.s-passage.n)
export const passageY=z=>Math.max(passage.low,Math.min(passage.high,passage.low+slope*(z-passage.n)))
export const crossTube=69.185
// The eastern half of the attic steps down to a recessed terrace.
// The outer cheek is slate and carries a raised zinc seam every 58 cm.
export const east={drop:2.189,crest:passage.r,toe:3.234}
export const eastDrop=x=>east.drop*unit((x-east.crest)/(east.toe-east.crest))
export const inletY=(x,z)=>passage.low-eastDrop(x)+gableRise(x,z)
export const gable={l:-1.572,r:.674,c:-.423,n:59.565,s:66.856,height:.416}
const unit=t=>Math.min(1,Math.max(0,t))
export function gableRise(x,z){
 const {l,r,c,n,s,height}=gable
 if(x<=l||x>=r||z<=n||z>=s)return 0
 const u=unit(Math.min((z-n)/2.781,(s-z)/3.186))
 return height*(u*u*(3-2*u))*Math.min((r-x)/(r-c),(x-l)/(c-l))
}
export function passagePlan(slab){
 const {l,r,n,s,low,high,underside}=passage
 const b=slab(.5*(l+r),.5*(n+s),r-l,s-n,low,underside,'building')
 b.drift='ridge';b.rise=high-low+.341
}

// Two slopes on either side of the low folded seam. The hip disappears
// into the slate at both ends of the run. Keep the scans continuous there.
export function foldedRoof(roof,b,k){
 const {l,r,c,n,s}=gable
 const {crest:A,toe:B,drop}=east
 const h=passage.low,y=h-drop
 const {box,bar}=k
 const edge=(x,z)=>[x,h-eastDrop(x),z]
 for(const [x,X] of [[b.l,A],[A,B],[B,b.r]]){
    roof.add(edge(x,b.s),edge(X,b.s),edge(X,b.n),edge(x,b.n),(x-b.l)/11,0,(X-b.l)/11,b.d/11)
    if(x>=B)continue
    for(const f of [-1,1]){
       const Z=b.z+f*b.d*.5
       const [a,c]=f>0?[x,X]:[X,x]
       roof.add([a,y,Z],[c,y,Z],edge(c,Z),edge(a,Z),0,0,(X-x)/7,.38)
       const u0=Math.max(x,f>0?1.19:2.158)
       if(u0<X)bar(0xe4eeff,edge(u0,Z),edge(X,Z),.074)
    }
 }
 roof.add([b.l,y,b.n],[b.l,y,b.s],edge(b.l,b.s),edge(b.l,b.n),0,0,b.d/7,.382)
 box(0xe1eafa,b.r-.047,y+.052,b.z,.179,.093,b.d+.023)
 box(0xe1eafa,b.l+.047,h+.046,b.z,.193,.096,b.d+.023)
 k.range(80)
 for(let j=1;j<=24;j++){
    const Z=b.n+b.d*j/25
    bar(0x494963,edge(A,Z),edge(B,Z),.023,'bronze')
    if(j%4===1)bar(0xdce8fa,[A,h+.012,Z],edge(A+.324,Z),.036)
 }
 for(let t of [A,B]){
    const H=h-eastDrop(t)
    bar(0x523c31,[t,H+.018,b.n],[t,H+.018,b.s],.032,'bronze')
    for(let i=0;i<8;i++){
       const Z=b.n+.138+i*(b.d-.276)/7
       box(0xad794a,t,H+.021,Z,.114,.044,.053,'bronze')
    }
 }
 k.range(0)
 const z=i=>n+(s-n)*i/73
 const point=(x,t)=>[x,inletY(x,t)+.00139,t]
 for(let i=0;i<73;i++){
    const p=z(i+1),q=z(i)
    for(const [a,f] of [[l,c],[c,r]])roof.add(point(a,p),point(f,p),point(f,q),point(a,q),
       (a-b.l)/11,(b.s-p)/11,(f-b.l)/11,(b.s-q)/11)
 }
}

// A glazed iron passage, its decking carried on three pairs of corbels.
// The solid roof and its folded zinc edges follow the walking surface.
export function gallery(k,roof){
 const {box,bar,oval,range,sparkle}=k
 const {l,r,n,s,low,high,underside}=passage
 const x=(l+r)/2,z=(s+n)/2,y=(low+high)/2
 const d=s-n,w=r-l,H=low-underside
 const rot=[-Math.atan(slope),0,0],len=d*Math.hypot(1,slope)
 const iron=0x273338,verdigris=0x48645e,trim=0x966341,sill=0xc7a184,metal='bronze'
 roof.add([l,high,s],[r,high,s],[r,low,n],[l,low,n],(8+l)/11,16/11,(8+r)/11,(16+len)/11)
 range(90)
 box(iron,x,underside+.127,z,w,.254,d)
 box(0x564438,x,underside+H*.487,z,w-.16,H*.878,d)
 box(iron,x,low-.27,z,w-.016,.459,d)
 box(iron,x,y-.312,z,w-.015,.571,len+.087,metal,rot)
 for(const frac of [.04,.268,.5,.732,.96]){
   const Z=n+frac*d
   box(verdigris,x,underside-.034,Z,w+.111,.116,.103,metal)
   for(const X of [l+.219,x,r-.219])oval(trim,X,underside-.087,Z,.031,.029,.031,metal)
 }
 for(const sign of [-1,1]){
    const X=sign<0?l:r
    const at=(u,v,f=0)=>[X+sign*f,underside+v,n+u]
    box(verdigris,X,y-.153,z,.104,.274,len+.024,metal,rot)
    box(iron,X,y-.036,z,.087,.062,len+.057,metal,rot)
    bar(0xd2d8ec,[X,low+.012,n],[X,high+.012,s],.028,metal)
    for(const [h,t,c] of [[.046,.084,trim],[.248,.094,iron],[.516,.061,sill],[2.104,.037,iron],[2.64,.095,verdigris],[2.781,.052,trim]]){
       box(c,X,underside+h,z,.149,t,d,metal)
    }
    for(let i=0;i<=4;i++){
       const a=d*i*.25
       box(verdigris,...at(a,1.508),.162,2.541,.127,metal)
       for(let h of [.376,2.491]){
          box(iron,...at(a,h),.209,.223,.188,metal)
          box(trim,...at(a,h+(h>.99?.096:-.096)),.241,.019,.216,metal)
       }
       if(i===4)continue
       const m=a+d*.125
       box(i%3===1?0x7a4735:0xbc733c,...at(m,1.552,-.044),.028,2.142,d*.244,'lit')
       for(let t of [-.153,0,.153])box(iron,...at(m+t*d*.5,1.554),.064,2.184,.032,metal)
       for(let t of [-1,1])bar(iron,at(m+t*.547,2.109),at(m,2.648),.02,metal)
       if(i===2)sparkle(...at(m,1.787,.101),2.428,.38)
    }
 }
 range(0)
}
