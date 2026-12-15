import * as T from 'three'
import {kit,white} from './kit.js'
import {butte,flights,stepHeight,stepsPerFlight,going,risers,stairZ,apron,startZ} from './hill.js'
import {ridgeHaze} from './relief.js'
import {alabaster,votive,kits,decorator,stone,pearl,ivory,ochre,slate,smoke,recess,deep,amber,aqua,green,rosette} from './calcaire.js'
import {random} from './map.js'
const {x:X,z:Z,terrace:H,shoulder:Y}=butte
const PI=Math.PI,tau=2*PI,half=PI*.5,sides=[-1,1]
const A=(u,h,v)=>[X+u,H+h,Z+v]
const turn=(u,v,a,dx,dz)=>[u+Math.cos(a)*dx+Math.sin(a)*dz,v+Math.cos(a)*dz-Math.sin(a)*dx]
const V=(x,y,z)=>new T.Vector3(x,y,z)

function volumes({hill,k,stoneMat:m,g}){
 const {box,put,range}=k
 for(const b of hill.details){
    if(b.dome||b.gable||b.kind==='statue'||b.kind==='gallery')continue
    const h=b.top-b.y0,t=(b.top+b.y0)/2
    const r=b.round
    const layer=(c,y,d,extra)=>{
       if(!r)box(c,b.x,y,b.z,b.w+extra,d,b.d+extra,m)
       else put(r>5?g.round:g.shaft,c,b.x,y,b.z,r+extra*.5,d,r+extra*.5,m)
    }
    layer(stone,t,h,0)
    if(h<2)continue
    const head=b.top
    layer(ivory,head-.914,.247,.358)
    layer(slate,head-.623,.13,.314)
    layer(stone,head-.492,.276,.673)
    layer(pearl,head-.173,.347,.8)
    range(189)
    if(b.y0===H){
       layer(ochre,b.y0+.449,.896,.457)
       layer(pearl,b.y0+.879,.231,.591)
       layer(ivory,b.y0+1.04,.212,.388)
       layer(stone,b.y0+1.247,.293,.22)
    }
    range(0)
 }
}

function lanterns({hill,k,stoneMat:m,glass,g,lancet}){
 const {box,put,bar,tube,oval,range,sparkle}=k
 const formed=new Map()
 for(const drum of hill.drums){
    const {r,x,y,z,section,tip,main}=drum
    const tall=main||r>5,bell=!main&&r>5
    const id=r.toFixed(3)+'-'+drum.scale
    if(!formed.has(id)){
       const shape=section.map(([R,h])=>new T.Vector2(R,h-y))
       shape.push(new T.Vector2(0,tip-y))
       formed.set(id,new T.LatheGeometry(shape,tall?64:32))
    }
    put(formed.get(id),pearl,x,y,z,1,1,1,m)
    const n=main?24:tall?16:12
    for(const [height,w,h,c] of [[0,1.05,.416,stone],[-.41,1.082,.208,ivory],[-.714,1.03,.331,ochre],[-.89,1.059,.091,smoke]]){
       put(tall?g.round:g.shaft,c,x,y+height,z,r*w,h,r*w,m)
    }
    const Q=(a,d,t)=>[x+Math.sin(a)*d,t,z+Math.cos(a)*d]
    range(main?338:217)
    for(let j=0;j<n;j++){
       const a=tau*j/n
       const v=main?.116:bell?.083:.063
       for(let i=1;i<section.length-(main?5:1);i++){
          const [f,b]=section[i-1],[e,u]=section[i]
          bar(stone,Q(a,f+.017,b),Q(a,e+.017,u),v,m)
       }
    }
    range(0)
    const h=main?9.57:bell?4.81:r>4?3.569:3.011
    const w=main?1.474:bell?1.125:r*.227
    for(let j=0;j<n;j++){
       const a=tau*(j+.5)/n
       const [u,l,v]=Q(a,r-.056,y-h-1.304)
       const [cx,cy,cz]=Q(a+PI/n,r+.033,l)
       range(tall?516:246)
       lancet(u,l,v,w,h,a,j%5===4?null:j%3===1?0xffba5f:0xffe1ad,tall?3:0)
       if(tall){
          put(g.shaft,pearl,cx,cy+h*.497,cz,w*.243,h*1.021,w*.243,m)
          for(const t of [0,h]){
             tube(ochre,cx,cy+t,cz,w*.363,.437,m)
             tube(stone,cx,cy+t+.216,cz,w*.425,.109,m)
          }
          for(const d of [-1,1]){
             const R=r+.051,px=x+Math.sin(a)*R+d*w*.129*Math.cos(a)
             const pz=z+Math.cos(a)*R-d*w*.129*Math.sin(a)
             box(0x624832,px,l+h*.416,pz,.051,h*.795,.077,m,[0,a,0])
          }
       }
       range(0)
       // Far windows use the same angular spacing as the lancets.
       // These lie behind the reveal at street level.
       const s=tall?1.18:.65
       box(0x312837,...Q(a,r+.028,l+h*.461),w*s,h*.842,.123,null,[0,a,0])
       if(main||bell)sparkle(...Q(a,r+.43,l+h*.623),2.473,.918,0xffbf65)
    }
    const cap=main?tip-3.182:tip
    if(main){
       put(g.shaft,amber,x,tip-2.166,z,1.093,1.889,1.093,glass)
       for(let i=0;i<12;i++){
         const a=i*PI/6
         tube(stone,...Q(a,1.099,tip-2.116),.097,1.981,m)
       }
       for(const [h,r] of [[cap,1.375],[cap+2.061,1.311],[cap+.121,1.27]])put(g.shaft,ivory,x,h,z,r,.137,r,m)
       sparkle(x,tip-2.01,z,6.68,1.748)
    }
    const scale=tall?1:.496
    put(g.shaft,ivory,x,tip+.121*scale,z,.175*scale,.486*scale,.175*scale,m)
    oval(ochre,x,tip+.32*scale,z,.19*scale,.209*scale,.195*scale,m)
    box(ochre,x,tip+1.036*scale,z,.107*scale,1.503*scale,.088*scale,m)
    box(ochre,x,tip+1.269*scale,z,.819*scale,.106*scale,.086*scale,m)
 }
}

function facade({k,g,stoneMat:m,lancet,column,glass,metal}){
 const {box,put,bar,oval,tube,range,sparkle}=k
 const B=(c,x,y,z,w,h,d,mat=m,rot=null)=>box(c,...A(x,y,z),w,h,d,mat,rot)
 const P=(shape,c,x,y,z,w,h,d,mat=m,a=0)=>put(shape,c,...A(x,y,z),w,h,d,mat,[0,a,0])
 const r1=4.932,r2=14.069
 // Narthex. The soffit extends back as far as the entrance itself.
 for(const s of [-1,0,1]){
   const x=s*(r1+r2)*.5,R=s?3.865:4.263
   const bay=s?9.137:9.864
   P(g.reveal,stone,x,5.739,15.527,bay*.5,4.313,7.126)
   for(const [rad,depth,c,form] of [[R+.91,19.12,ivory,g.crown],[R+.633,19.186,pearl,g.flourish],
     [R+.456,19.12,stone,g.flourish],[R+.316,19.053,ochre,g.crown],[R+.082,18.964,ivory,g.crown],
     [R-.047,18.701,pearl,g.crown],[R-.25,18.526,ochre,g.crown]]){
     P(form,c,x,5.736,depth,rad,rad,.387)
   }
   P(g.quarter,ochre,x,5.75,12.528,3.737,3.712,.645)
   P(g.quarter,stone,x,5.74,12.257,3.212,3.171,.526)
   P(g.lunette,deep,x,5.536,12.021,2.987,2.98,.319)
   B(deep,x,2.764,12.039,5.982,5.566,.477)
   for(const side of sides){
      B(0x655038,x+side*1.436,2.753,12.329,2.828,5.496,.13,metal)
      for(let i=0;i<4;i++)for(let j=0;j<2;j++){
         B(0x83664a,x+side*(.773+j*1.355),.778+i*1.314,12.413,1.172,1.189,.111,metal)
         B(0x443d35,x+side*(.773+j*1.355),.778+i*1.314,12.489,.964,.996,.073,metal)
         P(g.oculus,0xc9a26b,x+side*(.773+j*1.355),.778+i*1.314,12.536,.34,.34,.693,metal)
      }
      column(...A(x+side*3.217,0,12.304),.349,5.787,m)
   }
   for(let j=0;j<19;j++){
      const a=PI*j/18
      bar(0x907245,A(x+Math.cos(a)*.744,5.51+Math.sin(a)*.746,12.213),
         A(x+Math.cos(a)*2.833,5.51+Math.sin(a)*2.833,12.213),.036,metal)
   }
   P(g.oculus,ochre,x,5.612,12.227,.871,.883,1.51)
   P(g.lunette,amber,x,5.54,12.21,.771,.755,.003,glass)
   tube(smoke,...A(x,8.547,15.549),.034,3.04,metal)
   oval(0xffce81,...A(x,7.24,15.549),.418,.665,.418,glass)
   sparkle(...A(x,7.24,15.548),5.08,1.97)
   for(const side of sides)B(ivory,x+side*(bay*.5-.52),2.866,17.846,1.199,5.729,2.131)
 }
 for(const s of sides){
    for(const r of [r1,r2]){
       B(ivory,r*s,4.133,17.922,1.321,8.26,2.32)
       for(const f of sides){
          column(...A(r*s+f*.522,0,18.928),.367,5.682,m)
          for(let i=0;i<4;i++){
             const u=f*(.603+i*.132)
             column(...A(r*s+u,0,18.698-i*.306),.213,5.746,m)
          }
       }
       B(pearl,r*s,5.721,17.905,2.634,.381,2.841)
       B(ivory,r*s,1.146,17.855,1.946,2.251,2.417)
       B(pearl,r*s,2.231,17.949,2.123,.268,2.559)
    }
    const a=half*s
    P(g.reveal,stone,14.17*s,5.737,15.398,3.629,4.29,1.416,m,a)
    P(g.quarter,pearl,14.945*s,5.742,15.383,3.808,4.317,.295,m,a)
    for(const u of [-1,0,1]){
       lancet(...A(18.284*s,17.776+Math.abs(u)*.017,7.38+u*2.038),1.166,6.413-1.65*Math.abs(u),a,u===1?0xffc46a:0,1)
    }
 }
 for(const [y,h,w,z,d,c] of [[13.791,.519,32.152,15.601,7.693,stone],[12.663,.176,31.227,15.492,7.967,ivory],
    [11.86,.294,30.594,15.52,7.922,pearl],[11.057,.082,30.425,15.538,7.794,ochre]]){
    B(c,0,y,z,w,h,d)
 }
 for(let i=-20;i<=20;i++){
   B(stone,i*.746,11.533,19.361,.347,.554,.536)
   B(ochre,i*.746,11.309,19.498,.212,.347,.156)
 }
 B(0x644a37,0,12.817,19.344,29.188,.404,.092,metal)
 for(let i=-28;i<=28;i++){
   B(i%4?stone:ivory,i*.502,12.814,19.411,.306,.323,.12)
 }
 // A high pointed frontispiece encloses the recessed wheel of glass.
 P(g.gable,stone,0,27.704,8.421,14.91,9.964,6.764)
 for(const s of sides)for(const [y,r,d,c] of [[27.853,.412,11.914,pearl],[27.467,.161,12.333,ochre],[27.118,.087,12.053,stone]]){
    bar(c,A(s*15.084,y,d),A(0,y+10.144,d),r,m,'box')
 }
 P(g.lunette,recess,0,21.657,11.939,9.343,9.343,.371)
 B(recess,0,18.239,11.921,18.714,6.847,.33)
 for(let j=0;j<5;j++){
    const r=9.696-j*.269
    P(g.flourish,j%2?stone:ivory,0,21.68,12.387-j*.044,r,r,.341)
 }
 for(let i=-3;i<=3;i++){
    const h=12.956-5.64*(i/3)**2
    lancet(...A(i*2.448,15.849,12.163),1.919,h,0,[0x836d52,0xdf9d6e,0xdcbc91,0xffbf78,0xc67c57,0xe6b792,0x725f4a][i+3],4)
    if(i!==3)column(...A(i*2.448+1.222,15.374,12.34),.201,h-.103)
 }
 for(const side of sides)for(let j=0;j<3;j++){
    column(...A(side*(8.722+j*.513),14.311,12.317-j*.192),.325,7.484)
 }
 // Carved relief around the crest.
 for(const s of sides){
   B(pearl,s*7.926,15.349,12.149,14.783,1.271,.881)
   for(let j=0;j<12;j++){
      const t=j/11
      B(ivory,s*(1.179+11.788*t),35.482-7.934*t,11.977,.396,.582,.62)
   }
 }
 B(ochre,0,32.414,12.534,3.642,.423,1.841)
 oval(stone,...A(0,33.621,12.824),.731,1.624,.581,m)
 put(new T.CylinderGeometry(.573,.948,2.767,14),pearl,...A(0,33.919,12.661),1,1,1,m)
 oval(stone,...A(0,35.754,12.781),.471,.623,.473,m)
 for(const s of sides){
    bar(pearl,A(s*.313,35.067,12.721),A(s*.991,34.733,13.131),.244,m)
    bar(stone,A(s*.995,34.733,13.131),A(s*.955,35.342+.338*s,13.456),.189,m)
 }
 for(const s of sides){
    const u=s*14.107
    B(stone,u,15.147,17.617,3.021,1.152,4.116)
    B(ivory,u,15.644,17.618,3.143,.186,4.29)
    equestrian(k,u,15.712,17.537,s,metal)
 }
}

function equestrian(k,x,h,z,s,metal){
 const {oval,bar,cone}=k
 const at=(u,y,v)=>A(x+s*u,h+y,z+v)
 const limb=(a,b,r,c=aqua)=>bar(c,at(...a),at(...b),r,metal)
 const mass=(c,u,y,v,a,b,d,q=0)=>oval(c,...at(u,y,v),a,b,d,metal,[q,0,0])
 mass(aqua,0,1.886,-.168,.602,.627,1.348)
 mass(green,0,2.187,.909,.429,.87,.533,.531)
 mass(aqua,0,2.648,1.126,.414,.781,.424,.316)
 mass(green,0,2.973,1.437,.301,.373,.651,.422)
 mass(aqua,0,2.719,1.911,.274,.234,.198)
 for(const side of sides){
    const u=side*.321
    for(const f of sides){
      const v=f*.933+(side<0?.134:0),knee=f>0&&side===1
      mass(green,u,1.687,v,.286,.557,.421)
      limb([u,1.763,v],[u,.922+(knee?.36:0),v+.216],.159)
      limb([u,.928+(knee?.36:0),v+.216],[u,.181+(knee?.477:0),v-.076],.103)
      mass(aqua,u,.116+(knee?.477:0),v-.033,.15,.117,.21)
    }
    cone(aqua,...at(u*.68,3.329,1.194),.109,.358,metal)
    limb([u*1.047,2.717,-.113],[u*1.934,2.091,.283],.16,green)
    limb([u*1.928,2.138,.273],[u*1.884,1.569,.009],.13)
    limb([u,3.532,-.188],[u*1.268,3.212,.19],.166,green)
    limb([u*1.263,3.212,.19],[u*.713,3.243,.774],.127)
    limb([u*.712,3.25,.751],[u*.886,2.763,1.904],.026)
 }
 mass(aqua,0,1.344,-1.466,.268,.965,.301,.211)
 mass(green,0,3.084,-.234,.449,.751,.417)
 mass(aqua,0,2.67,-.619,.579,1.041,.397,.328)
 mass(aqua,0,3.938,-.179,.296,.351,.365)
 mass(green,0,4.162,-.226,.341,.196,.398)
}

function campanile({hill,k,g,lancet,stoneMat:m}){
 const {x,z}=hill.bell
 const {box,bar,tube,put,range}=k
 for(const [y,h,w,c] of [[27.112,.49,12.23,ivory],[35.87,.379,12.51,pearl],[38.21,.681,12.779,stone],
    [49.61,.871,12.325,ivory],[50.16,.284,12.647,pearl],[60.91,.296,12.16,ochre],
    [61.376,.216,12.397,pearl],[62.971,.361,12.721,ivory]]){
    box(c,x,H+y,z,w,h,w,m)
 }
 for(let j=0;j<4;j++){
    const a=j*half
    for(const d of [-1,0,1]){
       const [X,Z]=turn(x,z,a,d*2.738,5.802)
       for(const [y,w,h] of [[18.773,1.32,6.53],[28.172,1.437,6.771],[39.75,1.562,8.47],[51.328,1.437,8.49]]){
          lancet(X,H+y,Z,w,h,a,y>50||y>39&&d?amber:0,3)
       }
    }
    const [u,v]=turn(x,z,a,5.398,5.398)
    put(g.shaft,pearl,u,H+35.928,v,.751,52.52,.751,m)
    put(g.shaft,stone,u,H+63.653,v,1.23,3.255,1.23,m)
    for(const [y,w,h] of [[62.611,1.39,.341],[65.36,1.36,.31],[65.71,1.064,.281]]){
       put(g.shaft,ivory,u,H+y,v,w,h,w,m)
    }
    put('spire',stone,u,H+67.18,v,.813,2.935,.813,m)
    range(209)
    for(const s of sides){
       const [U,V]=turn(x,z,a,s*1.398,5.897)
       for(const y of [27.264,39.236,50.434]){
         tube(stone,U,H+y+4.191,V,.282,8.382,m)
         tube(ochre,U,H+y,V,.417,.299,m)
       }
    }
    for(let j=-5;j<=5;j++){
       const [U,V]=turn(x,z,a,j*.928,5.937)
       box(ivory,U,H+61.641,V,.35,.593,.358,m)
    }
    range(0)
 }
}

function flanks({hill,k,stoneMat:m,g,glass,lancet}){
 const {put,box,bar,range}=k
 for(const sign of sides){
    // Arched openings in the transept and apsidal chapels.
    for(const [side,x,v,low,n,spacing,h,base] of [
     [half*sign,14.66*sign,-24.657,18.966,4,2.89,5.941,0],
     [half*sign,20.44*sign,-6.47,12.307,5,3.26,9.75,0],
     [half*sign,24.571*sign,-24.126,7.44,5,2.551,7.86,0],
     [PI,7.496*sign,-34.862,19.121,3,3.924,6.41,0],
     [PI,5*sign,-43.92,4.996,4,2.475,9.736,0]
    ]){
      for(let j=0;j<n;j++){
         const [u,w]=turn(x,v,side,(j-(n-1)*.5)*spacing,.011)
         lancet(...A(u,low,w),spacing*.519,h,side,j%3===2?0:rosette[j%7],4)
      }
    }
    // Projecting buttresses and the two triangular gables over the transept.
    for(const j of [-1,1]){
       const u=sign*20.138,v=-6+j*8.613
       box(ivory,...A(u,12.884,v),2.173,25.768,1.773,m)
       for(const y of [1.76,15.53,22.874,25.961])box(pearl,...A(u,y,v),2.814,.436,2.296,m)
       bar(pearl,A(u,26.62,v),A(u,33.443,-6),.369,m,'box')
    }
    put(g.gable,stone,...A(17.759*sign,26.713,-6),9.338,6.674,5.365,m,[0,half*sign,0])
    put(g.oculus,pearl,...A(20.687*sign,27.43,-6),2.685,2.685,3.741,m,[0,half,0])
    put(g.round,amber,...A(20.559*sign,27.43,-6),2.543,.116,2.543,glass,[0,0,half])
    for(let i=0;i<12;i++){
       const a=i*PI/6
       bar(smoke,A(sign*20.655,27.43,-6),A(sign*20.66,27.43+Math.sin(a)*2.437,-6+Math.cos(a)*2.437),.046,m)
    }
 }
}

function steps({hill,k,stoneMat:m,g,scans}){
 const {put,box,bar,oval,tube,lump,range,lamp,sparkle}=k
 const p=hill.parvis,rng=random(23882)
 box(0xc4b6a3,p.x,(p.top+p.y0)*.5,p.z,p.w,p.top-p.y0-.471,p.d,m)
 for(const [c,w,h,y] of [[ochre,.309,.189,-1.124],[ivory,.431,.326,-.791],[stone,.527,.287,-.359]]){
   box(c,p.x,H+y,p.z,p.w+w,h,p.d+w,m)
 }
 for(const sign of sides){
   box(0x776755,p.x+sign*(p.w*.25+6.531),H-.044,p.z+p.d*.5,35.06,.082,.534,m)
   for(let i=0;i<8;i++)lamp(X+46.762*sign,H+3.21,Z-50.147+i*11.374,1.084,true)
 }
 range(219)
 for(let i=0;i<18;i++)for(let j=0;j<16;j++){
   const w=p.w/18,d=p.d/16
   box(white,p.l+(i+.5)*w,H-.039,p.n+(j+.5)*d,w-.003,.078,d-.003,scans.walkway)
 }
 for(let i=1;i<=risers;i++){
   const z=stairZ(i),y=Y+i*stepHeight
   box(i%3?0xa99989:0xbba38a,X,(y+Y-.136)*.5,z,26.24,y-Y+.136,going+.0004,m)
   box(0xeadac8,X,y-.031,z+going*.5,26.24,.063,.068,m)
   if(i%stepsPerFlight===0){
      const l=z-going*.5-apron*.5
      box(0xc4bca8,X,(y+Y-.121)*.5,l,26.252,y-Y+.121,apron+.0006,m)
      box(0xe4d7c1,X,y-.016,l+apron*.276,26.205,.032,.036,m)
   }
 }
 for(const p of hill.gardens){
   const f=p.x<X?-1:1
   box(0x967963,p.x,(p.top+Y)*.5,p.z,p.w,p.top-Y,p.d,m)
   box(0x354f3b,p.x,p.top-.151,p.z,p.w,.285,p.d-.296)
   box(white,p.x,p.top-.026,p.z,p.w,.042,p.d-.487,scans.snow)
   for(const v of [13.553,41.184]){
      const x=X+v*f
      box(ivory,x,(p.top+Y-.042)*.5,p.z,1.072,p.top-Y+1.11,p.d,m)
      box(pearl,x,p.top+.505,p.z,1.236,.187,p.d,m)
      box(white,x,p.top+.681,p.z,1.251,.165,p.d-.025,scans.snow)
      const light=hill.anchors.find(a=>Math.abs(a.x-x)<.12&&Math.abs(a.z-p.z)<.13)
      if(light)lamp(x,p.top+3.472,p.z,.939,true)
   }
   for(let i=0;i<12;i++){
      const x=p.x+(i-5.5)*2.28,y=p.top,h=.377+rng()*.538
      lump(0x274133,x,y+h*.5,p.z-.491,1.18,h,.821,null,[.036,.174*rng(),.049])
      lump(white,x,y+h*1.273,p.z-.533,1.099,h*.318,.772,scans.snow)
   }
 }
 // Openwork parapet, overlooking the city on three sides.
 const balustrade=(a,b)=>{
   const [x,z]=a,l=Math.hypot(x-b[0],z-b[1]),n=Math.round(l/.478)
   bar(ivory,[x,H+.114,z],[b[0],H+.114,b[1]],.246,m,'box')
   bar(pearl,[x,H+1.149,z],[b[0],H+1.149,b[1]],.199,m,'box')
   for(let i=0;i<=n;i++){
      const X=x+i/n*(b[0]-x),Z=z+i/n*(b[1]-z)
      if(i%8===0){
         box(stone,X,H+.671,Z,.619,1.318,.613,m)
         box(pearl,X,H+1.267,Z,.712,.18,.711,m)
      }else put(g.baluster,stone,X,H+.214,Z,.179,.878,.179,m)
   }
 }
 for(const f of sides){
   const x=X+47.367*f
   balustrade([x,Z-52.73],[x,Z+31.529])
   balustrade([x,Z+31.529],[X+13.836*f,Z+31.529])
 }
 balustrade([X-47.323,Z-52.73],[X+47.323,Z-52.73])
 range(0)
}
export function basilique(scene,map,scans){
 const group=new T.Group();group.name='Sacré-Cœur';scene.add(group)
 const uniforms={nuit:{value:1}}
 const k=kit(group,84),hill=map.hill,g=kits(),stoneMat=alabaster(uniforms),glass=votive(uniforms)
 const metal=new T.MeshStandardMaterial({roughness:.493,metalness:.684})
 ridgeHaze(metal)
 const context={k,g,stoneMat,glass,metal,...decorator(k,stoneMat,glass,g),hill,scans}
 volumes(context)
 lanterns(context)
 facade(context)
 flanks(context)
 campanile(context)
 steps(context)
 const active=k.close()
 return (p,night)=>{
   uniforms.nuit.value=night
   active(p,night)
 }
}
