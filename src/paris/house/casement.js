import {casement,depth,hatch,panelTravel} from './layout.js'
import {hue as h} from './palette.js'
import {half,mesh,grid,workshop} from './workshop.js'
import {random} from '../map.js'
import {noise} from '../drifts.js'
import {geranium} from '../pelargonium.js'

// Glazed service hatch. Both leaves are slid back on parallel tracks.
export function frenchDoors(k,scans){
 const {box,flat,edge,orb,oval,drum,bar,ring,put,shaped,m}=k
 const {half:a,jamb:b,sill,lintel,glass}=casement
 const z=depth,wood=0xe2b799,berry=0x9a5244,centre=(a+b)/2,w=b-a
 edge(h.old,0,.007,z,2*b,.016,.328,m.gold)
 for(const d of [-.146,-.089,-.063,.063,.089,.146]){
    box(h.brass,0,sill-.002,z+d,2*b,.004,.012,m.gold)
 }
 for(let i=-9;i<=9;i++)for(const u of [-1,1]){
   drum(0xce9962,i*.12,.0159,z+u*.116,.0038,.0018,m.gold)
 }
 for(const s of [-1,1]){
   const x=s*centre
   const A=(color,u,y,d,W,H,D,mat=m.cherry)=>edge(color,s*(a+u),y,z+d,W,H,D,mat)
   for(const u of [.051,w-.041])A(wood,u,lintel*.5,0,u<.1?.103:.083,lintel,.092)
   // A heavy recessed panel below the glass and narrow raised mouldings.
   A(0xf4c897,w/2,.176,0,w-.072,.266,.051)
   for(const f of [-1,1])flat(0xd8cbab,x,.541,z+.024*f,w-.099,.392,f>0?m.coolPane:m.pane,[0,f<0?Math.PI:0,0])
   for(const [y,t] of [[.102,.166],[glass-.053,.106],[lintel-.05,.104]])A(wood,w/2,y,0,w,t,.09)
   for(const f of [-1,1]){
     A(berry,w/2,.202,.032*f,w-.321,.113,.018)
     for(const u of [.129,w-.129]){
       A(wood,u,.217,.034*f,.037,.141,.025)
       A(h.old,u,.217,.048*f,.008,.14,.009,m.gold)
     }
     for(const y of [.153,.275]){
       A(wood,w/2,y,.033*f,w-.263,.032,.029)
       A(h.old,w/2,y,.049*f,w-.232,.008,.008,m.gold)
     }
     A(h.old,.054,1.097,f*.051,.063,.306,.012,m.gold)
     A(h.or,.041,1.097,f*.058,.005,.284,.005,m.gold)
     for(const y of [.975,1.219]){
       drum(h.brass,s*(a+.053),y,z+.08*f,.016,.056,m.gold,[half,0,0])
       orb(h.brass,s*(a+.053),y,z+.109*f,.019,.026,.021,m.gold)
     }
     drum(h.brass,s*(a+.053),1.097,z+.107*f,.014,.239,m.gold)
     for(const y of [1.012,1.182])ring(h.or,s*(a+.053),y,z+.107*f,.015,.015,m.gold)
   }
   // Tall narrow glazing. Let the actual kitchen show through each light
   // and retain the condensation around the perimeter on the outside.
   const step=(lintel-glass-.086)/4
   for(let i=0;i<4;i++){
      const y=glass+step*(i+.5)
      if(i)A(wood,w/2,y-step*.5,0,w-.141,.037,.049)
      for(const t of [-1,1]){
         const u=x+t*(w-.154)/4
         flat(0xc2d7ed,u,y,z,(w-.191)*.5,step-.018,m.pane)
         flat(0xadc9f2,u,y,z+.006,(w-.192)*.5,step-.024,m.coolPane)
      }
   }
   A(wood,w/2,(lintel+glass)/2,0,.033,lintel-glass,.048)
   for(const u of [.105,w-.083]){
      A(h.old,u,(lintel+glass-.086)/2,.023,.011,lintel-glass-.075,.012,m.gold)
   }
   // Oxidised outer nosing, raised kickplate and old bulb seals.
   A(h.iron,.003,lintel*.5,0,.006,lintel,.053,m.coal)
   A(h.old,w/2,.09,.048,w-.033,.076,.004,m.gold)
   for(let i=0;i<7;i++)oval(h.or,s*(a+.039+(w-.078)*i/6),.09,z+.051,.003,.003,.002,m.gold)
   bar(h.or,[s*(a+.106),glass-.012,z+.044],[s*(b-.09),glass-.012,z+.044],.007,m.gold)
 }
 // Brass-lined stool, underside plugs and an open fanlight. A low rat
 // still sees the tiled floor beneath the sill on the way to the awning.
 const Y=hatch.edge,Z=hatch.z,W=hatch.half,A=hatch.head,stile=a-W
 // The two recessed screens slide underneath a limestone apron. A
 // second narrow course projects out below the open window and holds a
 // bank of windblown snow. There is still room to walk underneath.
 const low=hatch.lower,high=Y-hatch.bar
 const powder=scans.snow.clone()
 powder.emissive.set(0x5667a0)
 powder.normalScale.multiplyScalar(.461)
 powder.aoMapIntensity=.52
 const span=hatch.lip-.034
 edge(0xcea482,0,(high+low)*.5,z,a*2,high-low,.119,m.cherry)
 for(let s of [-1,1]){
    edge(0xe1be99,0,(high+low)*.5,z+s*.061,a*2-.077,high-low-.048,.016,m.cherry)
    for(const u of [-.306,0,.306])edge(h.old,u,(high+low)*.5,z+s*.072,.007,high-low-.024,.006,m.gold)
 }
 for(const [y,w,H,d,color] of [[.022,2.149,.044,.161,0x987459],[.047,2.198,.014,.201,0x85563c],
    [.06,2.219,.019,.233,0xbf9975],[.076,2.238,.02,.273,0xe1c2a4]]){
    edge(color,0,low+y,z+.034+span*d/.546,w,H,span*d/.273,m.marble)
 }
 const snowBed=low+.086
 const bank=mesh('snow on limestone return',()=>grid(216,45,(u,v)=>{
    const X=2*u-1,x=X*1.108,s=1-v
    const patch=noise(x*11.714+1.343,s*3.63)-.5
    const grit=noise(x*58.746,v*17.71)-.5
    const lump=noise(x*5.431-21,7.137)-.5
    const rim=Math.min(1,(1-X**12)*1.17)
    const H=.098+.037*patch+.048*lump+.014*grit+.006*(noise(x*147.9,v*53)-.5)
    const front=.028*patch+.015*grit+.019*lump
    // Roll the near edge back below the coping. At the low walking
    // angle a flat cut into the drift exposes the board through it.
    const bend=Math.min(1,v*45)
    const nose=Math.max(0,1-v*6.8)
    const height=rim*H*Math.sin(v*Math.PI)**.443-.012
    const z=.064+s*(hatch.lip-.048+front*.91)+.035*nose
    return [x,height,.98*(1-bend)*(hatch.lip-.007)+bend*z]
 }))
 put(bank,0xcadfff,0,snowBed,z,1,1,1,powder)
 const crumbs=random(12891)
 for(let i=0;i<116;i++){
    const x=2.194*(crumbs()-.5),d=hatch.lip-.023+crumbs()*.021,r=.003+.0074*crumbs()
    oval(0xe8f3ff,x,snowBed,z+d,r*1.37,r,r*1.123,powder)
 }
 edge(0xddaf88,0,Y-.044,Z,2.258,.074,hatch.d-.017,m.marble)
 edge(0xffe5ca,0,Y-.008,Z,2.279,.016,hatch.d,m.marble)
 for(const f of [-1,1]){
   edge(0xdcb58d,0,Y-.027,Z+f*.144,2.272,.036,.018,m.marble)
   edge(h.brass,0,Y-.016,Z+f*.148,2.264,.004,.004,m.gold)
   edge(h.old,0,Y-.049,Z+f*.144,2.264,.003,.004,m.gold)
   edge(0xf2bb94,f*(W+stile*.5),.5*(A+Y),z,stile,A-Y,.119,m.cherry)
   edge(h.brass,f*(W+.084),.5*(A+Y),z+.061,.006,A-Y,.008,m.gold)
   for(let i=0;i<6;i++)drum(h.brass,f*(W+.063),Y+.057+i*.207,z+.06,.0052,.0054,m.gold,[half,0,0])
   const latch=f*(W+.06)
   edge(h.old,latch,Y+.566,z+.061,.047,.181,.011,m.gold)
   for(const y of [Y+.5,Y+.633])orb(0xf7bd71,latch,y,z+.069,.006,.006,.004,m.gold)
   drum(h.brass,latch,Y+.565,z+.078,.013,.026,m.gold,[half,0,0])
   bar(h.brass,[latch,Y+.565,z+.091],[latch+f*.047,Y+.585,z+.094],.008,m.gold)
 }
 // A deep reveal catches the light on the left-hand return.
 for(const f of [-1,1]){
    edge(0xd2a280,f*(W+.033),.5*(A+Y),z+.064,.061,A-Y,.014,m.cherry)
    edge(0xb87741,f*(W+.015),.5*(A+Y),z+.076,.019,A-Y,.018,m.cherry)
    edge(0x714231,f*(W+.028),.5*(A+Y),z+.073,.005,A-Y,.005,m.cherry)
 }
 for(let i=0;i<6;i++)edge(i%2?0xe7c7a7:0xd8b490,-.568,.219+i*.433,z+.08,.339,.431,.282,m.marble)
 edge(0xefd0a5,-.414,1.3,z+.225,.049,2.6,.044,m.marble)
 edge(0xdca77e,0,A+.034,z,a*2,.068,.132,m.cherry)
 edge(h.old,0,A+.014,z+.067,2*a,.004,.005,m.gold)
 const step=(lintel-A-.074)/2
 for(let i=0;i<2;i++){
    const y=A+.074+(i+.5)*step
    edge(0xe7be97,0,y+step*.5,z,2*a,.061,.094,m.cherry)
    flat(0xdfc2a1,0,y,z,2*a-.093,step-.039,m.pane)
    flat(0x9ac4ec,0,y,z+.006,2*a-.093,step-.039,m.coolPane)
 }
 for(const side of [-1,1])edge(0xd9b189,side*(a-.028),.5*(lintel+A),z,.056,lintel-A,.097,m.cherry)
 // The exterior corner catches a stippled bank of windblown snow.
 const rime=mesh('service ledge snow',()=>grid(112,21,(u,v)=>{
    const x=2*u-1,t=noise(x*13.279,v*3.91),grains=noise(x*88,v*16)
    const cap=(.084+.025*t+.017*grains)*Math.min(1,.243+12.92*x*x)*(1-x**8)
    const bank=.168-.138*v+.011*(t-.419)+.009*(grains-.5)
    return [.79*x,cap*Math.sin(v*Math.PI)**.537-.006,v===0?.137:bank]
 }))
 put(rime,0xe6efff,0,Y,Z,1,1,1,powder)
 const rng=random(8193)
 for(let i=0;i<134;i++){
    const x=.782*(rng()*2-1),d=.05+.092*rng(),r=.0021+.0064*rng()
    oval(0xfffaf3,x,Y-.001,Z+d,r*1.11,r,r*1.23,powder)
 }
 const pot=(x,size)=>{
    const h=.128*size,r=.089*size
    shaped([[.56,0],[.595,.057],[.614,.211],[.846,.782],[.929,.806],[.961,.88],[.961,.964],
      [.922,.99],[.843,.988],[.831,.91],[.768,.84],[.677,.72],[0,.718]],
      0xad4224,x,Y,Z+.018,r,h,m.satin)
    drum(0x30191a,x,Y+h*.837,Z+.018,r*.778,h*.063,m.flat)
    ring(0xe88a4e,x,Y+.683*h,Z+.018,.797*r,.797*r,m.satin)
    geranium(k,rng,x,Y+.88*h,Z+.018,.736*r,.672*size,35,7,true,1)
 }
 pot(.343,1.113);pot(-.692,.829)
}

// Two small recessed panels run on the inner rails below the sill.
// Render them separately from the fixed joinery. Keep the portal open
// until both the animal and the camera have cleared the woodwork.
export function draughtScreens(scene,m){
 const pair=[]
 const w=casement.half,H=hatch.lower-casement.sill
 for(const s of [-1,1]){
    const k=workshop(scene,m,'Bas de porte')
    const {edge,drum}=k,y=casement.sill+H/2,z=depth
    const x=s*w/2
    edge(0xbe956b,x,y,z,w,H-.005,.019,m.wood)
    for(const f of [-1,1]){
       edge(0xb98765,x,y,z+f*.011,w-.068,H-.059,.006,m.cherry)
       for(const a of [-1,1]){
          edge(h.old,x+a*(w/2-.029),y,z+f*.015,.005,H-.049,.004,m.gold)
          edge(h.old,x,y+a*(H/2-.026),z+f*.015,w-.053,.005,.004,m.gold)
          drum(h.or,s*.021,y+.071*a,z+.018*f,.0043,.005,m.gold,[half,0,0])
       }
       edge(0xac6e43,s*.012,y,z+f*.012,.024,H-.003,.012,m.cherry)
       edge(h.old,s*.0026,y,z+f*.019,.005,H-.004,.002,m.gold)
       edge(h.old,x,.044,z+.018*f,w-.036,.031,.002,m.gold)
    }
    pair.push({group:k.group,after:k.close(),s})
 }
 return (p,eye,r,night)=>{
    const d=panelTravel(p,eye,r.fromAwning)
    for(const {s,group,after} of pair){
       group.position.x=s*d
       after(p,night)
    }
 }
}
