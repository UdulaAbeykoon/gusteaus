import * as T from 'three'
import {portions} from './morsels.js'
import {douceur} from './douceur.js'
import {saintJacques} from './saintJacques.js'
import {tureen} from './potage.js'
import {damask,hasGuests} from './damask.js'
import {couvert} from './couvert.js'
import {random} from '../map.js'
import {texture} from '../materials.js'
import {aroundWell} from './lift.js'
import {footprint} from './tableContact.js'
import {tables,seats,placeAt,columns,walls,chandeliers,chandelierRing,west,pass,vault,depth} from './layout.js'
import {tau,half,lathe,grid,mesh,sweep} from './workshop.js'
import {hue as h} from './palette.js'
const gild=0xf3b857,aged=0xb67238,burgundy=0xa12a29,plum=0x542020,oak=0xd5914d
function linen(table){
 const people=hasGuests(table)
 return mesh('linen'+(people?table.index:''),()=>grid(people?192:96,people?34:17,(u,v)=>damask(people?table:null,u,v)))
}
const seatleg=lathe([[.491,0],[.779,.036],[.674,.145],[.377,.219],[.547,.304],[.697,.75],[.942,.78],[.966,.883],[.724,.919],[.891,1]],12)
const volta=lathe([[0,0],[1,.017],[.897,.073],[.737,.149],[.579,.16],[.559,.239],[.316,.276],[.273,.397],[.388,.624],[.679,.75],[.497,.935],[.81,1]],24)
const nail=new T.SphereGeometry(1,7,5)
const spindle=lathe([[0,0],[.799,.002],[1,.094],[.336,.142],[.201,.331],[.141,.638],[.392,.716],[.431,.783],[.276,1]],15)
function places(k){
 const {put,box,bar,oval,orb,drum,lump,ring,edge,bowl,plate,shade,sparkle,m}=k
 const service=couvert(k)
 const serving=portions(k)
 const rng=random(9215)
 for(const table of tables){
    const {x,z,r,angle}=table
    const Y=.767
    put(volta,oak,x,0,z,.274,.715,.274,m.cherry)
    for(let i=0;i<4;i++)ring(gild,x,.039+i*.024,z,.244-i*.022,.244-i*.022,m.gold)
    shade(x,0,z,r*3.76,r*3.41)
    shade(x,0,z,.942,.942)
    drum(h.brown,x,.721,z,r*.951,.071,m.cherry)
    put(linen(table),[0xfff1de,0xffeed5,0xfff8e7][Math.floor(rng()*3)],x,Y,z,r,1,r,m.linen,[0,angle,0])
    put(spindle,gild,x,Y,z,.089,.271,.089,m.gold)
    ring(gild,x,Y+.014,z,.076,.076,m.gold)
    service.lamp(x,Y+.199,z)
    ring(gild,x,Y+.201,z,.123,.123,m.gold)
    ring(aged,x,Y+.361,z,.074,.074,m.gold)
    orb(0xfff0c4,x,Y+.256,z,.044,.076,.044,m.lit)
    sparkle(x,Y+.301,z,.793,.871,0xffb64b)
    shade(x,Y,z,.251)
    const X=x+.197*Math.cos(angle),Z=z-.21*Math.sin(angle)
    put(volta,h.brass,X,Y,Z,.041,.109,.041,m.gold)
    orb(0xe0cbb2,X,Y+.067,Z,.051,.053,.051,m.china)
    for(let j=0;j<9;j++){
      const a=j*2.4,R=.075*Math.sqrt(j/9)
      const px=X+Math.sin(a)*R,pz=Z+Math.cos(a)*R,y=Y+.221-j*.0066
      bar(0x4e742b,[X,Y+.076,Z],[px,y,pz],.002,m.silk)
      oval(0x384926,px,y-.034,pz,.017,.032,.019,m.silk,[.238,a,.821])
      service.rose(px,y,pz,j)
    }
    for(const c of seats(table)){
       const {x:X,z:Z,a,dx,dz}=c
       const place=(center,u,y,v)=>{const [px,pz]=placeAt(center,c,u,v);return [px,y,pz]}
       const at=(u,y,v)=>place(c,u,y,v)
       const set=(u,y,v)=>place(table,u,y,v)
       // Louis-style upholstered medallion chairs.
       shade(X,.004,Z,.947,.963)
       for(const s of [-1,1]){
          if(c.guest)footprint(c.guest.model,s,(x,z,r)=>{
             const [a,,b]=at(-x,.001,-z)
             shade(a,.0014,b,3.3*r,3.3*r)
          })
          for(const f of [-1,1]){
             const foot=at(s*.174,0,f*.174)
             put(seatleg,0xe2a26d,...foot,.034,.369,.034,m.cherry)
             oval(gild,...at(s*.174,.069,f*.174),.021,.021,.021,m.gold)
             shade(foot[0],.004,foot[2],.154)
          }
          bar(aged,at(s*.157,.369,.191),at(s*.148,.845,.222),.022,m.gold)
       }
       oval(0xe4a963,X,.368,Z,.261,.063,.247,m.cherry,[0,a,0])
       ring(gild,X,.388,Z,.247,.225,m.gold,[half,a,0,'YXZ'])
       orb(0xdf615a,X,.411,Z,.234,.058,.218,m.velvet,[0,a,0])
       orb(0xd5524a,...at(0,.786,.213),.186,.234,.043,m.velvet,[.056,a,0,'YXZ'])
       ring(aged,...at(0,.786,.213),.195,.249,m.gold,[.056,a,0,'YXZ'],2)
       ring(gild,...at(0,.786,.194),.172,.227,m.gold,[.056,a,0,'YXZ'])
       for(let i=0;i<40;i++){
          const t=tau*i/40,h=.213*Math.sin(t)
          put(nail,0xfec570,...at(.157*Math.cos(t),.786+h,.191+.056*h),.0052,.0052,.0052,m.gold)
       }
       for(const s of [-1,1]){
          const stem=at(s*.154,.516,.221),toe=at(s*.17,.735,.209)
          bar(0xcf8153,stem,toe,.021,m.cherry)
          oval(0xfece82,...stem,.027,.029,.027,m.gold)
          oval(0xe4a264,...at(s*.039,1.037,.226),.048,.016,.025,m.gold,[0,a,.205*s,'YXZ'])
       }
       oval(gild,...at(0,1.042,.231),.047,.021,.026,m.gold,[0,a,0])
       // China, folded napkins, clear stemware, spoons and forks.
       const v=r-.193
       const pos=set(0,Y,v)
       plate(...pos,.137,1,true)
       if(c.guest?.meal==='soup'&&!c.guest.order)tureen(k,pos[0],pos[2],serving(c.guest))
       else if(c.guest?.meal==='dessert')douceur(k,pos[0],pos[2],c.guest.model==='elderly-woman',serving(c.guest))
       else if(c.guest?.meal==='savoury')saintJacques(k,pos[0],pos[2],a,table.index*5+c.j,serving(c.guest))
       else if(!c.guest)service.linen(pos,a)
       for(const s of [-1,1]){
          if(s>0&&(c.guest?.model==='teacher'||c.guest?.service))continue
          bar(h.steel,set(s*.163,Y+.007,v+.102),set(s*.163,Y+.007,v-.062),.006,m.inox)
          oval(h.steel,...set(s*.163,Y+.007,v+.089),.011,.004,.032,m.inox,[0,a,0])
          if(s>0)oval(h.steel,...set(s*.163,Y+.009,v-.075),.019,.006,.037,m.inox,[.087,a,0,'YXZ'])
          else{
             edge(h.steel,...set(s*.163,Y+.009,v-.055),.031,.006,.021,m.inox,[0,a,0])
             for(let t=0;t<4;t++)bar(h.steel,set(s*.163+.008*t-.012,Y+.009,v-.061),set(s*.163+.008*t-.012,Y+.012,v-.107),.0023,m.inox)
          }
       }
       for(const f of [0,1]){
          if(!f&&c.guest?.meal==='dessert')continue
          const H=f?.174:.202,R=f?.035:.042
          const [A,B,C]=set(-.09-f*.092,Y+.001,v-.18+f*.047)
          service.stem([A,B,C],H,R,!f&&rng()>.57)
       }
    }
 }
}
const curtain=mesh('curtain',()=>grid(56,28,(u,t)=>{
 const pleat=Math.cos(u*tau*7.09+.36*t)+.342*Math.sin(u*tau*14+.257)+.319*Math.sin(u*tau*4+t)
 const tie=Math.exp(-31*(t-.338)**2),w=.962+.17*t-.65*tie
 return [(u-.5)*w-.222*tie,5.417*t+.041*(1-t)*pleat,.097*pleat*(1-.796*tie)+.183*Math.sin(t*5.31)*Math.sin(2.72*t)+.155*(1-t)]
}))
const valance=mesh('valance',()=>grid(57,18,(u,t)=>{
 const dip=Math.sin(u*Math.PI)
 return [u-.5,-(1-t)*(.128+.414*dip)+.053*(1.-dip),.033*Math.cos(tau*4.497*t+dip*1.6)+dip*.134]
}))
const col=lathe([[0,0],[1,.001],[.964,.016],[.913,.021],[.831,.026],[.889,.036],[.793,.043],[.742,.076],[.684,.151],[.609,.841],[.639,.889],[.719,.922],[.873,.947],[.764,.956],[.917,.979],[1,.987],[1,1],[0,1]],26)
function tassel(k,x,z,f,side,rot=0){
 const {put,orb,ring,bar,curve,shaped,m}=k
 put(curtain,0xcc645d,x,.074,z,1,1,1,m.drape,[0,rot,0])
 const at=(s,y,d)=>[x+Math.cos(rot)*s+Math.sin(rot)*d,y,z+Math.cos(rot)*d-Math.sin(rot)*s]
 for(let i=0;i<3;i++)ring(gild,...at(-.221,1.863+.042*i,.096),.271,.141,m.gold,[half,rot,.103,'YXZ'],2)
 const pt=at(-.221,1.511,.32)
 bar(gild,at(-.116,1.905,.221),pt,.017,m.gold)
 orb(gild,...pt,.054,.068,.054,m.gold)
 put(spindle,gild,pt[0],1.291,pt[2],.066,.22,.066,m.gold)
}
function sconce(k,x,y,z,f){
 const {bar,orb,ring,drum,sparkle,put,m}=k
 drum(aged,x,y,z,.157,.072,m.gold,[half,0,0])
 for(let i=-1;i<=1;i++){
    const X=x+i*.169,Y=y+.156-.076*Math.abs(i),Z=z+.229*f
    bar(gild,[x,y-.084,z],[X,y-.029,Z],.0185,m.gold)
    put(spindle,gild,X,Y-.187,Z,.078,.189,.078,m.gold)
    orb(0xffd2a2,X,Y+.101,Z,.054,.142,.054,m.lit)
    sparkle(X,Y+.111,Z,.723,.766,0xffac4d)
 }
}
function crystal(k,x){
 const {m,put,ring,bar,orb,oval,drum,lump,curve,sparkle}=k
 const z=0,Y=chandelierRing
 drum(aged,x,(vault+Y)/2,z,.031,vault-Y,m.gold)
 for(let i=0;i<7;i++){
   const y=5.176+.144*i
   ring(gild,x,y,z,.044,.091,m.gold,[0,i*half,0],2)
 }
 for(let j=0;j<3;j++){
    const radius=[1.044,.686,.357][j],y=Y+j*.53,N=[18,12,8][j]
    ring(gild,x,y,z,radius,radius,m.gold)
    ring(aged,x,y+.121,z,radius*.969,radius*.969,m.gold,undefined,0)
    ring(gild,x,y-.091,z,radius*.94,radius*.94,m.gold,undefined,0)
    for(let s=0;s<N;s++){
      const a=s*tau/N
      const at=(a,r,h)=>[x+r*Math.cos(a),h,z+r*Math.sin(a)]
      const R=radius+.143
      const p=at(a,R,y+.078)
      bar(gild,at(a,radius*.94,y-.086),p,.019,m.gold)
      bar(gild,at(a,radius*.973,y+.143),at(a,radius*.963,y-.114),.013,m.gold)
      put(spindle,gild,...p,.046,.112,.046,m.gold)
      orb(0xffe3ab,...at(a,R,y+.24),.039,.094,.039,m.lit)
      if(s%2===0)sparkle(...at(a,R,y+.24),.85,.873,0xffb95e)
      for(let n=0;n<13;n++){
         const u=n/13
         const r=radius*(1-.367*u),H=y+.11+.511*u-.067*Math.sin(u*Math.PI)
         const q=a+u*.208
         lump(n%3===0?0xffdfa4:0xf7f4ff,...at(q,r,H),.021,.032,.021,n%4===2?m.pearl:m.jewel,[u*1.42,a,j])
         if(j===0){
            const D=y-.07-.653*u
            const pt=at(a,radius*Math.pow(1-u,2.281)*.928+.067,D)
            lump(0xfbeccd,...pt,.034,.047,.034,n%4?m.jewel:m.pearl,[.396*u,a,j])
         }
      }
      for(let n=0;n<9;n++){
         const u=n/9
         const pt=at(a+u*tau/N,radius*.973,y-.051-Math.sin(u*Math.PI)*.136)
         lump(n%2?0xffda93:0xebf4ff,...pt,.023,.033,.023,m.jewel)
      }
      lump(0xffdea3,...at(a+.51*tau/N,radius*.975,y-.241),.036,.076,.036,m.pearl)
    }
 }
 for(let i=0;i<6;i++)ring(gild,x,Y-.65-i*.042,z,.156-.016*i,.156-.016*i,m.gold,undefined,2)
 lump(0xffedd6,x,Y-.992,z,.098,.176,.098,m.jewel)
 sparkle(x,Y-.914,z,1.13,.674,0xffcc91)
 orb(0xffd593,x,5.032,z,.229,.126,.229,m.gold)
}
export function salon(k){
 const {put,edge,box,orb,oval,bar,shaped,arc,ring,drum,pillow,flat,m,shade,sparkle}=k
 const mid=(pass+west)/2,W=pass-west
 aroundWell(west+.095,pass-.095,-depth+.177,depth-.177,(x,z,w,d)=>box(0xffffff,x,-.0025,z,w,.005,d,m.rug))
 box(0xeabcd0,mid,vault+.132,0,W+.21,.264,depth*2+.164,m.marble)
 box(0xc3c9ed,mid,vault+.282,0,W+.354,.073,depth*2+.32,m.silk)
 const runner=texture(256,2048,(ctx,w,h)=>{
   ctx.fillStyle='#6c1526';ctx.fillRect(0,0,w,h)
   for(const x of [8,16,34,208,222,247]){
     ctx.fillStyle='#cd8b52';ctx.fillRect(x,0,4,h)
   }
   for(let i=0;i<12;i++){
     const y=(i+.5)*h/12
     for(let j=0;j<8;j++){
       ctx.save();ctx.translate(128,y);ctx.rotate(j*tau/8)
       ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(29,37,0,69);ctx.quadraticCurveTo(-27,37,0,0)
       ctx.fillStyle=j%2?'#da915b':'#b8784c';ctx.fill();ctx.restore()
     }
   }
 },true)
 runner.repeat.set(1,6)
 const border=m.light(new T.MeshStandardMaterial({map:runner,roughness:.78}))
 for(const s of [-1,1]){
    for(const [i,x] of walls.entries()){
      if(i%2===0)box(plum,x,vault/2,s*depth,3.88,vault,.27,m.silk)
      else{
         for(const j of [-1,1])box(plum,x+j*1.611,vault/2,s*depth,.628,vault,.27,m.silk)
         box(plum,x,.552,s*depth,2.614,1.104,.27,m.silk)
         box(plum,x,5.539,s*depth,2.614,1.308,.27,m.silk)
      }
    }
    // The enamel splashback on the working side of the swinging doors
    // gives way to cherry wainscot and arched landscape panels in the room.
    const face=pass-.154
    box(0x80332e,face,vault/2,s*4.023,.048,vault,5.542,m.silk)
    for(let n=0;n<8;n++){
       const z=s*(1.267+(n+.5)*.669)
       edge(oak,face-.032,.525,z,.048,1.046,.668,m.cherry)
       edge(aged,face-.059,.533,z,.019,.849,.607,m.gold)
       edge(0xf8a37b,face-.065,.533,z,.017,.822,.579,m.cherry)
    }
    for(const [y,h,w] of [[.06,.095,.097],[1.017,.107,.089],[1.092,.025,.128],[5.452,.118,.141],[5.642,.113,.192],[5.972,.232,.214]])
       edge(y===1.017?oak:gild,face-w*.5,y,s*3.932,w,h,5.364,y===1.017?m.cherry:m.gold)
    for(let n=0;n<2;n++){
       const z=s*(2.616+2.631*n)
       flat(0xffd9be,face-.033,3.241,z,2.323,4.142,m.artwork[s>0?n:1-n],[0,-half,0])
       arc(face-.06,4.264,z,1.181,1.011,.063,gild,m.gold,true)
       arc(face-.061,4.264,z,1.113,.927,.017,gild,m.gold,true)
       for(const sign of [-1,1]){
          const Z=z+sign*1.172
          edge(gild,face-.061,2.682,Z,.07,3.162,.117,m.gold)
          edge(oak,face-.075,2.691,Z,.067,3.128,.091,m.cherry)
          edge(gild,face-.081,4.268,Z,.096,.088,.162,m.gold)
       }
    }
    for(let j=0;j<3;j++){
       const z=s*(1.296+j*2.483)
       flat(0xffffff,mid,.0014,z,.174,W-.11,border,[-half,half,0,'YXZ'])
    }
    const Z=s*(depth-.192),f=-s
    for(let j=0;j<27;j++){
       const x=mid+W*((j+.5)/27-.5)
       edge(oak,x,.512,Z,W/27,.981,.172,m.cherry)
       edge(aged,x,.509,Z+f*.073,W/27-.063,.841,.053,m.gold)
       edge(0xffaf85,x,.509,Z+f*.094,W/27-.093,.815,.049,m.cherry)
    }
    for(let [y,d,r,color] of [[.072,.193,.12,aged],[1.03,.251,.117,oak],[1.094,.297,.031,gild],[5.435,.276,.102,gild],[5.623,.384,.227,aged],[5.76,.489,.076,gild],[6.044,.571,.091,gild]])
      edge(color,mid,y,Z,W,r,d,color===oak?m.cherry:m.gold)
    for(const [i,x] of walls.entries()){
       const F=Z+f*.083
       const rot=[0,s<0?0:Math.PI,0]
       // Oil paintings on the panels below the gilt arcade.
       const art=m.artwork[(i+(s>0?1:0))%2]
       if(i%2===0)flat(0xffe3bd,x,3.267,F,2.775,4.163,art,rot)
       arc(x,4.294,F+.037*f,1.467,1.018,.088,gild)
       arc(x,4.292,F+.041*f,1.345,.886,.031,aged)
       for(let t of [-1,1]){
         const X=x+1.456*t
         edge(gild,X,2.707,F,.14,3.273,.118,m.gold)
         edge(aged,X,4.264,F,.236,.126,.177,m.gold)
         edge(oak,X,2.728,F+f*.037,.102,3.134,.184,m.cherry)
         tassel(k,x+t*1.402,Z+f*.296,f,t,t===1?Math.PI:0)
       }
       put(valance,0xd97f73,x,5.401,F+f*.361,3.483,1.307,f,m.drape)
       for(let j=0;j<31;j++){
          const u=j/30
          oval(gild,x+(u-.5)*3.348,5.169-.494*Math.sin(Math.PI*u),F+f*.47,.024,.047,.024,m.gold)
       }
       if(i%2===0)sconce(k,x,2.729,Z+f*.307,f)
    }
    edge(gild,pass-.244,1.331,s*1.269,.19,2.669,.138,m.gold)
    for(let i=0;i<5;i++){
      const x=mid+W*((i+.5)/5-.5)
      edge(aged,x,6.004,s*4.787,W/5-.173,.119,3.048,m.gold)
      edge(0xc4a18b,x,5.981,s*4.787,W/5-.247,.134,2.98,m.marble)
    }
    for(let j=0;j<3;j++){
       const z=s*(2.578+j*.203)
       edge(j%2?aged:gild,mid,6.036,z,W,.209,.14,m.gold)
    }
 }
 box(0x823933,pass-.154,4.354,0,.049,3.637,2.566,m.silk)
 edge(oak,pass-.193,2.663,0,.116,.184,2.522,m.cherry)
 for(const y of [2.538,2.787,5.467,5.579])edge(gild,pass-.201,y,0,.139,.046,2.647,m.gold)
 // A fanlight and rosette above the pass.
 const F=pass-.199
 for(const r of [1.163,1.081,.736,.431])arc(F,2.859,0,r,r*.812,.021,aged,m.gold,true)
 for(let j=0;j<=12;j++){
    const a=tau*j/24
    bar(gild,[F,2.854,0],[F,2.854+.949*Math.sin(a),1.163*Math.cos(a)],.017,m.gold)
    oval(0xffdc93,F,2.854+.614*Math.sin(a),.751*Math.cos(a),.038,.04,.04,m.gold)
 }
 ring(gild,F,4.516,0,.583,.621,m.gold,[0,half,0])
 ring(aged,F,4.516,0,.659,.717,m.gold,[0,half,0])
 flat(0xffcba4,F,4.516,0,.839,.808,m.artwork[1],[0,-half,0])
 box(0x672538,west,vault/2,0,.293,vault,depth*2,m.silk)
 for(const [i,z] of [-4.27,0,4.27].entries()){
    const x=west+.189
    flat(0xffe3b8,x,2.971,z,3.031,4.414,m.artwork[i%2],[0,half,0])
    arc(x+.074,4.294,z,1.604,.899,.082,h.brass,m.gold,true)
    for(const f of [-1,1]){
       edge(h.brass,x+.053,2.614,z+f*1.608,.155,3.646,.201,m.gold)
       tassel(k,x+.474,z+f*1.628,1,f,half)
    }
    put(valance,0xec9382,x+.376,5.234,z,3.95,1.326,1,m.drape,[0,half,0])
    sconce(k,x+.571,2.57,z,1)
 }
 for(let {x,z} of columns){
    put(col,0x493335,x,0,z,.327,6.133,.327,m.marble)
    for(const y of [.139,.278,.467,5.614,5.806,5.996])ring(h.brass,x,y,z,y===.467?.237:.306,y===.467?.237:.306,m.gold,undefined,2)
    for(let j=0;j<14;j++){
       const a=j*tau/14
       drum(aged,x+.208*Math.cos(a),3.096,z+.208*Math.sin(a),.008,5.076,m.gold)
    }
    shade(x,.004,z,1.343)
    sconce(k,x,2.37,z-Math.sign(z)*.188,-Math.sign(z))
 }
 for(const x of chandeliers){
    for(const [r,y] of [[2.503,6.092],[2.418,6.058],[2.29,6.057],[1.262,6.05],[.84,6.034],[.752,6.032],[.442,5.926]])
      ring(gild,x,y,0,r,r,m.gold,undefined,r>1?0:1)
    drum(0xe1c999,x,6.122,0,2.451,.044,m.marble)
    for(let j=0;j<24;j++){
       const a=j*tau/24
       oval(aged,x+2.066*Math.cos(a),6.097,2.066*Math.sin(a),.324,.093,.088,m.gold,[0,-a,0])
    }
    crystal(k,x)
 }
 places(k)
}
