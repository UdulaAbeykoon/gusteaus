import * as T from 'three'
import {relieveCornice} from '../marquise.js'
import {geranium} from '../pelargonium.js'
import {ledge} from './mise.js'
import {west,east,base,sky,vault,pass,depth,parapet,geraniumX,stoves,walls,northGlass,southGlass} from './layout.js'
import {aroundWell,front as carEntry,back as carWall} from './lift.js'
import {marquee} from './marquee.js'
import {hue as h} from './palette.js'
import {grid,tau,half,mesh,workshop} from './workshop.js'
import {texture} from '../materials.js'
import {random} from '../map.js'
import {noise} from '../drifts.js'
import {detailKit} from '../details.js'
export function facade(scene,m,scans){
 const k=workshop(scene,m,'Façade')
 k.group.position.y=0
 const rng=random(752219)
 const {garland,bow}=detailKit(k.group,k,scans)
 const {put,bar,box,drum,edge,ring,orb,oval,lump,tube,shaped,curve,arc,sign,sparkle,flat,lamp,range}=k
 const ivory=0xf0d6b9,honey=0xbda187,paper=0xf6e2cd,night=0x223046,oxblood=0x7b1e2b,stone=0xd0ae91
 const snow=0xf4f8ff
 const glass=scans.windows,brushed=m.gold
 // Broken banks of powder sit on the exterior ledge of the window
 // counter. Continuous geometry is visible on both sides of the glass.
 const frost=mesh('north bay powder',()=>grid(172,29,(u,v)=>{
    const x=u*2-1,t=1-v
    const detail=noise(31*x+48,t*5.2)-.5,grain=noise(124*x,t*21)-.5
    const y=(1-x**16)*(.041+.027*detail+.013*grain+.022*noise(9*x+4,t*3.5))*Math.sin(Math.PI*v)**.533
    return [x*1.139,y-.004,-.156+v*(.299+detail*.034)]
 }))
 edge(0xd6b89a,-4.638,base+ledge-.028,-6.914,2.477,.098,.36,m.marble)
 put(frost,0xe7f4ff,-4.638,base+ledge+.022,-6.914,1,1,1,scans.snow)
 for(let i=0;i<146;i++){
    const x=noise(78+i*5.7,8.77)*2.23-1.115
    const r=.0017+.0068*noise(i*.851,15.3)
    oval(0xe7eeff,-4.638+x,base+ledge+.022,-6.793+.059*noise(i,42),r*1.2,r,r*1.04,scans.snow)
 }
 const trim=new T.MeshStandardMaterial({color:0xf9e6d5,roughness:.689,bumpMap:m.wear,bumpScale:.06})
 const warm=new T.MeshStandardMaterial({map:scans.shops,emissiveMap:scans.shops,emissive:0xffd2b9,emissiveIntensity:1.68,roughness:.234,metalness:.143})
 warm.map=warm.emissiveMap=scans.shops.clone()
 warm.map.repeat.set(.344,.31);warm.map.offset.set(.019,.368);warm.map.needsUpdate=true
 const crimson=new T.MeshStandardMaterial({roughness:.647,bumpMap:m.wear,bumpScale:.068,emissive:0x39121b,emissiveIntensity:.287})
 const front=8.0
 const opening=(color,y,w,H,d,mat=trim)=>{
   if(y<3.076){
     box(color,-10,y,(carWall-d/2)/2,w,H,d/2+carWall,mat)
     for(const s of [-1,1])box(color,-10+s*(w/2+1.417)/2,y,(carWall+d/2)/2,w/2-1.417,H,d/2-carWall,mat)
   }else aroundWell(-10-w*.5,-10+w*.5,-d*.5,d*.5,(x,z,W,D)=>
       relieveCornice(x,z,W,D,y-H*.5,y+H*.5,(u,v,w,d)=>box(color,u,y,v,w,H,d,mat)))
 }
 opening(honey,1.526,35.98,3.052,15.99)
 opening(honey,9.526,35.98,12.948,15.99)
 box(0x988e88,-10,.056,0,37.769,.1,17.799)
 opening(0xd8c2ac,15.917,36.287,.138,16.215)
 opening(0xe4d9d7,15.996,36.067,.017,16.133,scans.snow)
 // Wind-blown snow collects against the two leaves on the broad stone
 // threshold. Keep the worn centre clear and the edge flush with the sill.
 box(0xbd9982,0,base-.072,depth+.161,2.402,.141,.37,trim)
 edge(0xe1c2a6,0,base-.04,depth+.346,2.411,.051,.049,trim)
 box(h.old,0,base-.073,depth+.351,2.405,.007,.008,m.gold)
 for(const s of [-1,1]){
    const frost=mesh('frost on threshold '+s,()=>grid(71,29,(u,v)=>{
       const x=(s<0?1-u:u),z=1-v
       const grain=noise(x*15,z*5+s*123)-.5
       const grit=noise(x*57,z*21)-.5
       const rim=Math.max(0,Math.sin(x*Math.PI))**.57
       const y=rim*(1-z**2.3)*(.057+grain*.039+.019*noise(7*x,z*2+.62*s))+.009*grit-.004
       return [s*(.187+x*.979+z*.063*grain),y,.069+z*(.294+.066*grain+.024*grit)]
    }))
    put(frost,snow,0,base+.003,depth,1,1,1,scans.snow)
    for(let j=0;j<29;j++){
       const x=.236+.889*noise(2.38*j+s,s*3.19),r=.0021+.004*noise(j*4,s*17.82)
       const z=.319+.024*Math.sin(4.139*j)
       oval(snow,s*x,base-.001,depth+z,r*1.37,r,r*1.21,scans.snow)
    }
 }
 // Warm light falls on a broad snowy limestone return on each side
 // of the summer canvas. A rolled terracotta pot sits behind the coping.
 const potRng=random(84272)
 for(const s of [-1,1]){
    const w=parapet-1.36,x=s*(1.36+w/2)
    edge(0xdcb597,x,base+.191,7.095,w,.359,.346,trim)
    edge(0xe7c9ae,x,base+.375,7.137,w+.049,.084,.422,trim)
    edge(0xb59981,x,base+.319,7.222,w,.042,.195,trim)
    edge(0xf8dbbc,x,base+.433,7.179,w+.014,.035,.321,trim)
    const crown=mesh('south ledge '+s,()=>grid(117,25,(u,v)=>{
       const rim=Math.sin(u*Math.PI)**.33
       const t=noise(u*14,s*5.63+v*3),cap=.049+.026*t+.009*noise(u*98,v*14)
       return [w*(u-.5),rim*Math.sin(v*Math.PI)**.62*cap-.006,.216-v*(.411+.034*t)]
    }))
    put(crown,0xf2f7ff,x,base+.45,7.149,1,1,1,scans.snow)
    const X=s*geraniumX,y=base+.446,Z=7.18
    shaped([[0,0],[.617,0],[.694,.109],[.864,.79],[.964,.823],[.971,.925],[.944,.96],[.876,.975],[.813,.923],[.789,.791],[0,.742]],0xaf4222,X,y,Z,.171,.214,crimson)
    drum(0x311916,X,y+.173,Z,.143,.017,m.flat)
    ring(honey,X,y+.162,Z,.151,.151,m.satin,undefined,0)
    geranium(k,potRng,X,y+.184,Z,.128,1.512,53,13,true,1)
    const start=[X+.187*s,base+.632,7.033],end=[s*(parapet+.32),base+1.201,7.039]
    garland(start,end,.187,.104,1.019)
    bow(...end,.03,.616)
    sparkle(X,base+.916,Z+.11,.642,.671,0xff9953)
 }
 // Order the limestone bands by storey and recess each window behind a sill.
 for(let [y,rise,offset,col] of [[.36,.466,.19,night],[3.877,.29,.223,ivory],[4.117,.146,.289,honey],[7.647,.129,.155,stone],[11.107,.27,.32,ivory],[14.453,.181,.16,honey],[14.697,.372,.256,ivory],[15.801,.148,.36,ivory],[15.934,.107,.421,snow]]){
   opening(col,y,36+offset*2,rise,16+offset*2)
 }
 for(const s of [-1,1]){
   for(const side of [0,1]){
      const wall=side?-10+18*s:front*s,n=side?5:11,span=side?16/5:36/11
      const dir=side?[0,half*s,0]:[0,s===1?0:Math.PI,0]
      const at=(u,y,z)=>side?[wall+s*z,y,u]:[u-10,y,wall+s*z]
      const wallBox=(col,x,y,d,w,h,t,mat=trim)=>box(col,...at(x,y,d),side?t:w,h,side?w:t,mat)
      for(let i=0;i<n;i++){
        const x=span*(i-(n-1)/2)
        const porte=!side&&i===5
        // Ground-floor patisserie and reception glazing behind painted oak.
        if(!porte||s<0)wallBox(0x253036,x,1.982,.036,span-.016,3.838,.079,m.enamel)
        if(porte&&s>0){
          wallBox(0x521524,x,3.391,.058,3.114,.696,.134,m.cherry)
          for(const t of [-1,1]){
            const door=(col,u,y,d,w,h,depth,mat=m.cherry)=>box(col,-10+t*(1.342-.239*u-.971*d),y,8.044+.971*u-.239*d,w,h,depth,mat,[0,-t*1.329,0])
            for(const dx of [.053,1.222])door(0x9e4434,dx,1.527,0,.117,2.819,.108)
            for(const y of [.161,.812,2.862])door(0x9e4434,.641,y,0,1.243,.116,.115)
            door(0x9f513a,.641,.476,0,1.077,.544,.071)
            door(0xca7545,.641,.476,.039,.928,.437,.043)
            door(h.brass,.641,.237,.068,1.029,.022,.026,m.gold)
            door(0xc99672,.641,1.851,.053,1.072,1.963,.029,m.glass)
            door(h.brass,1.096,1.358,.108,.032,.57,.031,m.gold)
            for(const y of [1.11,1.62])door(h.old,1.096,y,.066,.04,.04,.102,m.gold)
          }
          sign('Gusteau’s',...at(x,3.362,.245),2.783,.593,0)
        }else if(porte){
          for(const t of [-1,1]){
            wallBox(0x501823,x+t*.63,1.555,.113,1.235,2.926,.131,m.enamel)
            flat(0xffd389,...at(x+t*.63,1.749,.191),1.041,2.128,warm,dir)
            wallBox(h.brass,x+t*.139,1.136,.248,.038,.718,.056,brushed)
            wallBox(0x612738,x+t*.623,.437,.195,.93,.342,.062,m.enamel)
          }
          sign('Gusteau’s',...at(x,3.361,.245),2.793,.591,s>0?0:Math.PI)
        }else flat(0xffe0b1,...at(x,1.946,.088),span-.511,2.68,warm,dir)
        for(let a of [-1,1]){
           const P=x+a*(span/2-.111)
           wallBox(0x5e342a,P,1.984,.124,.249,3.961,.197,m.cherry)
           wallBox(h.brass,P,1.987,.225,.074,3.661,.039,brushed)
           wallBox(0x321d22,P,.348,.188,.341,.49,.319,m.cherry)
           wallBox(h.brass,P,3.34,.173,.356,.199,.296,brushed)
           if(!porte)wallBox(0x35241f,x+span*a*.148,1.925,.124,.044,2.71,.059,m.cherry)
        }
        if(!porte){
           wallBox(h.brass,x,2.721,.127,span-.23,.045,.053,brushed)
           wallBox(oxblood,x,3.491,.382,span+.004,.354,.85,crimson)
           wallBox(h.or,x,3.341,.833,span+.005,.032,.034,brushed)
        }
        for(let j=0;j<3;j++){
           const y=[5.846,9.37,12.882][j],H=j===2?2.448:2.678
           const win=glass[(i+j+(s>0?1:3))%6]
           wallBox(0x523e42,x,y,.051,1.784,H,.089)
           flat(0xffdbbf,...at(x,y,.107),1.621,H-.127,win,dir)
           wallBox(0x4f342a,x,y,.16,.053,H-.074,.062,m.cherry)
           wallBox(0x534239,x,y+.563,.146,1.687,.078,.092,m.cherry)
           wallBox(honey,x,y-H*.5,.183,2.11,.183,.491)
           wallBox(snow,x,y-H*.5+.117,.251,2.084,.059,.391,scans.snow)
           wallBox(ivory,x,y+H*.5,.144,2.141,.19,.379)
           for(let f of [-1,1])wallBox(stone,x+f*.932,y,.078,.188,H,.224)
           wallBox(0xccac84,x,y+H*.5+.08,.238,.369,.276,.261)
           const Y=y-H*.5+.117
           wallBox(h.iron,x,Y+.686,.506,1.931,.055,.06,m.coal)
           wallBox(h.iron,x,Y+.112,.506,1.931,.051,.06,m.coal)
           for(let f=-5;f<=5;f++)wallBox(h.iron,x+f*.181,Y+.383,.506,.021,.602,.03,m.coal)
           if(j===0||j===2)for(let f=-2;f<=2;f++)ring(h.iron,...at(x+f*.361,Y+.37,.515),.147,.229,m.coal,dir)
        }
        for(let j=0;j<6;j++)wallBox(ivory,x+(j-2.5)*span/6,14.927,.198,.167,.437,.191)
        wallBox(honey,x,15.49,.032,span-.031,.492,.137)
        wallBox(0xaa846d,x,15.512,.109,span-.521,.196,.076)
        for(let j=0;j<13;j++)wallBox(stone,x-span*.5,4.502+j*.777,.032,.501,.736,.108)
      }
   }
   const at=(x,y,z)=>[x,y,s*z]
   for(let side of [-1,1]){
      const x=-10+side*2.223
      lamp(...at(x,2.256,8.546),.683)
      bar(h.old,at(x,2.86,8.16),at(x,2.583,8.535),.047,m.gold)
      drum(h.brass,...at(x,.611,9.531),.044,1.139,m.gold)
      orb(h.brass,...at(x,1.159,9.531),.084,.09,.084,m.gold)
      drum(h.old,...at(x,.153,9.531),.201,.087,m.gold)
      curve([[0,0,0],[.204,-.154,.422],[.257,0,.813]],.033,oxblood,...at(x,.984,8.72),crimson,1,[0,s===1?0:Math.PI,0])
   }
   for(let j=0;j<17;j++){
     const x=-10+(j-8)*.349
     const col=j%2?0x982436:0x781929
     box(col,x,3.361,s*9.138,.352,.134,2.16,crimson,[.132*s,0,0])
     box(col,x,3.12,s*10.19,.352,.312,.073,crimson)
     oval(col,x,2.994,s*10.19,.175,.111,.039,crimson)
     oval(0xfdd196,x,3.158,s*10.239,.021,.023,.023,m.lit)
     if(j%2===0)sparkle(x,3.176,s*10.3,.51,.668)
   }
   sign('Gusteau’s',-10,3.295,10.259*s,4.24,.737,s===1?0:Math.PI)
   garland(at(-13,3.769,8.718),at(-10,3.666,8.712),.354,.152,1.172)
   garland(at(-10,3.666,8.712),at(-7,3.769,8.718),.354,.152,1.172)
   bow(-10,3.612,s*8.923,0,1.23)
 }
 // A double cornice, tall arched openings and stone pilasters wrap the top floor.
 for(let s of [-1,1]){
   const F=s*(depth+.173)
   for(const [l,r,H] of [[west,pass,vault],[pass,east,sky]]){
     const x=(l+r)/2,w=r-l
     for(const [y,D,height,col] of [[.181,.261,.326,honey],[.833,.244,.12,ivory],[.925,.307,.078,snow],[H-.383,.192,.071,honey],[H-.268,.237,.092,ivory],[H-.064,.333,.14,stone],[H+.091,.421,.167,ivory],[H+.198,.47,.065,snow]])
        if(s===1&&r===east&&y<1){
          for(const [a,b] of [[l,-1.322],[1.322,r]])box(col,(a+b)/2,base+y,F,b-a,height,D,trim)
        }else box(col,x,base+y,F,w+.11,height,D,trim)
     const n=Math.ceil(w/.426)
     for(let i=0;i<n;i++)box(0xbe9e85,l+(i+.5)*w/n,base+H-.161,F,.137,.192,.231,trim)
     // Continuous snowy eaves, low balustrade and cast iron uprights.
     for(let j=0;j<3;j++){
        if(s===1&&r===east){
           for(const [a,b] of [[l,-parapet],[parapet,r]])box(j===2?0xdfb789:h.iron,(a+b)/2,16.253+j*.271,7.774*s,b-a,.048,.059,m.coal)
        }else box(j===2?0xdfb789:h.iron,x,16.253+j*.271,7.774*s,w,.048,.059,m.coal)
     }
     for(let j=0;j<2*n;j++){
        const X=l+(j+.5)*w/(2*n),door=s===1&&Math.abs(X)<parapet
        if(door)continue
        box(h.coal,X,16.439,7.781*s,.029,.812,.029,m.coal)
        if(j%4===0)oval(h.brass,X,16.849,7.781*s,.054,.062,.054,m.gold)
     }
   }
   const cuts=[pass]
   const holes=(s<0?northGlass:southGlass).map(x=>[x,s<0?1.219:1.065])
   if(s>0)holes.splice(2,0,[0,1.249])
   for(const [x,r] of [...holes,[east,0]]){
      const edge0=cuts.at(-1)
      const w=x-r-edge0
      if(w>0)box(0xe2c9af,edge0+w/2,base+sky/2,F,w,sky,.079,trim)
      if(r){
        if(x!==0)box(0xd9b698,x,base+.521,F,r*2,1.038,.079,trim)
        box(0xd9b698,x,base+4.533,F,r*2,.773,.079,trim)
        if(x!==0){
           arc(x,base+3.485,F+s*.062,r,.681,.124,ivory,trim)
           arc(x,base+3.485,F+s*.125,r,.682,.042,h.brass,m.gold)
           for(let j of [-1,1])box(honey,x+r*j,base+2.281,F,.125,2.489,.238,trim)
           box(honey,x,base+4.16,F+s*.017,.267,.297,.244,trim)
        }
      }
      cuts.push(x+r)
   }
   const win=s===1?0:2
   for(const [i,x] of walls.entries()){
      // Alternating bays are real windows. The mural bays use illuminated
      // exterior panes backed by the solid fresco panels.
      const open=i%2===1
      const X=x
      for(const t of [-1,1]){
        const u=X+1.63*t
        box(0xdbc0a1,u,base+vault*.478,F,.671,vault-.238,.15,trim)
        box(0xd3af8d,u+t*.098,base+2.993,F+s*.138,.371,5.132,.178,trim)
        for(const y of [.441,.552,5.491,5.636]){
          box(y<1?honey:ivory,u+t*.086,base+y,F+s*.18,.491,.125,.298,trim)
        }
      }
      box(0xdbc0a1,x,base+.59,F,2.664,1.18,.109,trim)
      box(0xdbc0a1,x,base+5.53,F,2.687,1.303,.112,trim)
      const r=1.296,z=F+.113*s
      const rot=[0,s===1?0:Math.PI,0]
      if(!open){
         box(0x392432,x,base+3.036,F,2.74,3.839,.096,m.cherry)
         for(let t of [-1,1])flat(0xf2d6bb,x+t*.646,base+3.021,z,1.253,3.697,glass[(i+win)%6],rot)
      }else flat(0x7e96d6,x,base+3.021,z,2.591,3.74,m.pane,rot)
      arc(x,base+4.191,z,r,.874,.119,ivory,trim)
      arc(x,base+4.191,z+.074*s,r-.054,.804,.036,h.brass,m.gold)
      for(let j=-2;j<=2;j++){
        const H=j%2===0?3.039:2.967
        box(0x463432,x+j*.65,base+2.668,z+s*.021,j%2?.046:.084,H,.082,m.cherry)
      }
      for(let j=0;j<5;j++)box(0x4a332a,x,base+1.183+j*.751,z+s*.014,2.67,j%2?.041:.077,.068,m.cherry)
      for(let j=1;j<7;j++)bar(0x3e2e28,[x,base+4.197,z],[x+Math.cos(j*Math.PI/7)*r,base+4.197+.796*Math.sin(j*Math.PI/7),z],.028,m.cherry)
      box(0xf9ebd4,x,base+1.137,z,2.898,.109,.441,trim)
      box(snow,x,base+1.216,z+s*.107,2.861,.059,.214,scans.snow)
      box(honey,x,base+5.062,z,.297,.332,.242,trim)
      if(s===1){
        lamp(x+1.901,base+2.754,z+s*.369,.491)
        garland([x-1.43,base+1.211,z+s*.269],[x+1.43,base+1.211,z+s*.269],.277,.093,1.09)
      }
   }
   for(const t of [-1,1]){
      const Z=t*6.616,X=s===1?east+.23:west-.232,H=s===1?sky:vault
      box(0xc8a481,X,base+H*.5,Z,.442,H,.413,trim)
      box(h.brass,X+s*.348,base+H*.5,Z,.137,H+.225,.132,m.copper)
      for(let i=0;i<7;i++)box(h.old,X+s*.348,base+i*H/7,Z,.167,.049,.17,m.gold)
   }
   const H=s<0?vault:sky,x=s<0?west-.17:east+.181
   box(ivory,x,base+H*.5,0,.11,H,13.46,trim)
   for(let i=-2;i<=2;i++){
     const z=i*2.581,rot=[0,s*half,0]
     box(0x443841,x+s*.105,base+2.447,z,.129,2.991,1.96,m.cherry)
     flat(0xefddca,x+s*.179,base+2.462,z,1.837,2.81,glass[i+2],rot)
     box(h.brown,x+s*.196,base+2.462,z,.068,2.897,.083,m.cherry)
     box(0xf1d2af,x+s*.174,base+.971,z,.385,.129,2.156,trim)
     box(0xe3c597,x+s*.073,base+4.048,z,.247,.282,2.161,trim)
     for(let j=0;j<2;j++)box(0x623f37,x+s*.219,base+1.911+j*1.122,z,.088,.073,1.887,m.cherry)
   }
 }
 const H=base+vault+.313
 box(snow,(pass+west)/2,H-.024,0,pass-west+.257,.052,13.886,scans.snow)
 for(const s of [-1,1]){
   box(snow,(pass+east)/2,base+sky+.308,s*4.753,east-pass+.384,.065,4.749,scans.snow)
   for(const j of [-1,1])box(0xf6f8ff,(pass+east)/2+j*5.95,base+sky+.316,1.131*s,4.258,.048,2.611,scans.snow)
 }
 // Riveted stove flues reach the open air. A snowy ridge borders the skylight.
 for(const {x,side} of stoves){
    const A=x+.251*side,z=-3.252,y=base+sky+.343
    drum(0x565361,A,y+.662,z,.415,1.338,m.inox)
    box(0xa3a7b6,A,y+.112,z,1.093,.273,1.096,scans.slate)
    for(let j=0;j<4;j++)drum(0x806758,A,y+.31+j*.321,z,.427,.051,m.copper)
    for(let j=0;j<6;j++)tube(h.coal,A+.341*Math.cos(j*tau/6),y+1.4,z+.341*Math.sin(j*tau/6),.027,.291,m.coal)
    drum(h.iron,A,y+1.55,z,.526,.123,m.satin)
    oval(snow,A,y+1.617,z,.528,.087,.514,scans.snow)
 }
 for(const s of [-1,1]){
    const X=-18.077+s*7.363
    for(const z of [-4.67,4.73]){
       box(0xe4bf97,X,H+.741,z,1.279,1.497,2.073,scans.brick)
       box(honey,X,H+1.439,z,1.495,.231,2.238,trim)
       box(snow,X,H+1.647,z,1.504,.193,2.316,scans.snow)
       for(let i=-1;i<=1;i++){
          drum(0xa25234,X,H+1.923,z+i*.584,.211,.639,m.satin)
          ring(honey,X,H+2.22,z+i*.584,.217,.217,m.satin,undefined,2)
       }
    }
    for(let i=0;i<31;i++){
       const x=-27.42+i*1.112
       const y=x<pass?H:base+sky+.326
       oval(snow,x,y,6.768*s,rng()*.881+.667,.083+rng()*.071,.159+rng()*.286,scans.snow)
    }
 }
 for(let j=0;j<6;j++)bar(h.iron,[-27.629,H+.05,-5.902+j*2.313],[-8.611,H+.05,-5.902+j*2.313],.043,m.satin,'box')
 marquee(k,-17.961,H+.893,3.682)
 return k.close()
}
