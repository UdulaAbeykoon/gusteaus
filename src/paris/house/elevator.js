import * as T from 'three'
import {lift,liftState,back,front} from './lift.js'
import {workshop,half,tau} from './workshop.js'
import {texture} from '../materials.js'
import {hue as h} from './palette.js'
const burgundy=0x821c2a,ink=0x201a22,brass=0xdfab58,trim=0xf6d28d,wood=0xd78056
const {x:X,z:Z,low,high,hx,hz}=lift

function plaque(text,title){
 const map=texture(1024,256,(c,w,y)=>{
    c.fillStyle='#32191e';c.fillRect(0,0,w,y)
    c.strokeStyle='#efb964';c.lineWidth=4;c.strokeRect(8,8,w-16,y-16)
    c.strokeRect(19,19,w-38,y-38)
    c.fillStyle='#ffdf9c';c.textAlign='center';c.font='italic 109px Georgia'
    c.fillText(text,w*.5,129,896);c.font='small-caps 42px Georgia'
    c.fillText(title,w*.5,205,842)
    for(let s of [-1,1]){
      c.save();c.translate(w*.5+s*418,176);c.rotate(.786);c.fillRect(-10,-10,20,20);c.restore()
    }
 })
 return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffbf85,emissiveIntensity:.919,roughness:.37,metalness:.3})
}
function seal(){
 const map=texture(1024,1024,(c,w)=>{
   c.translate(512,512);c.fillStyle='#621724';c.fillRect(-512,-512,w,w)
   for(let i=0;i<1024;i+=3){
      c.fillStyle='#270b191a';c.fillRect(i-512,-512,1,1024)
      c.fillStyle='#ffddc709';c.fillRect(-512,i-512,1024,1)
   }
   c.fillStyle=c.strokeStyle='#e1af68'
   for(let r of [313,329,406,437,467]){
     c.lineWidth=r===437?8:4;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   }
   for(let i=0;i<32;i++){
     c.rotate(tau/32)
     c.save();c.translate(0,372);c.rotate(.7854)
     c.fillRect(-11,-11,22,22);c.restore()
   }
   c.textAlign='center';c.font='italic 418px Georgia';c.fillText('G',-14,116)
   c.font='25px Georgia';c.fillText('P  A  R  I  S',3,195)
   for(let s of [-1,1])for(let t of [-1,1]){
      c.save();c.scale(s,t);c.translate(413,413)
      c.beginPath();c.arc(0,0,61,0,Math.PI*1.664);c.bezierCurveTo(48,-123,-67,-153,-83,-49);c.stroke();c.restore()
   }
 },true)
 return new T.MeshStandardMaterial({map,roughness:.713,bumpMap:map,bumpScale:.00047})
}
// Hand-operated style scissor gates. The links fold horizontally as the ends
// gather by the jambs. A separate mesh for each side follows the car.
function grille(parent,m,face,s){
 const k=workshop(parent,m,'Grille')
 const {edge,bar,oval,box}=k
 const W=hx-.066,H=2.311,D=.093
 for(let j=0;j<8;j++){
   const u=j*W/8
   edge(ink,u,1.162,0,.016,H,.021,m.enamel)
   for(let i=0;i<7;i++){
     const a=i*.314+.058
     for(const d of [0,1])bar(brass,[u,a+d*.313,d*.011],[u+W/8,a+(1-d)*.313,d*.011],.0062,m.gold)
     oval(h.or,u+.0535,a+.156,.018,.012,.012,.008,m.gold)
   }
 }
 edge(wood,W,1.164,.002,.043,H,.051,m.cherry)
 box(trim,W-.012,1.164,-.027,.024,H,.009,m.gold)
 edge(brass,W-.046,1.067,-.065,.018,.323,.019,m.gold)
 for(let y of [.924,1.21])edge(brass,W-.035,y,-.037,.071,.023,.057,m.gold)
 k.close()
 k.group.position.set(s*W,0,face*(hz-.076))
 return t=>{
    k.group.scale.set(-s*(1-.908*t),1,face)
 }
}
function cabin(scene,m){
 const k=workshop(scene,m,'Ascenseur'),{group,edge,box,ring,flat,oval,drum,bar,sparkle}=k
 edge(ink,0,-.074,0,hx*2,.124,hz*2,m.coal)
 edge(0xe2b48f,0,-.01,0,1.796,.019,1.804,m.parquet)
 const carpet=seal()
 flat(0xffffff,0,.0004,0,1.421,1.423,carpet,[-half,0,0])
 for(const s of [-1,1]){
    for(const q of [.702,.737,.794]){
       edge(brass,q*s,.0013,0,.013,.003,1.61,m.gold)
       edge(brass,0,.0013,q*s,2*q,.003,.012,m.gold)
    }
    const U=(hx-.059)*s
    box(0x7a3d2e,U,1.162,0,.085,2.349,1.805,m.cherry)
    for(let i=0;i<4;i++){
       const z=(i-1.5)*.414
       for(let [Y,hgt] of [[.389,.599],[1.498,1.406]]){
          edge(brass,U-s*.041,Y,z,.033,hgt,.367,m.gold)
          edge(wood,U-s*.062,Y,z,.037,hgt-.046,.331,m.cherry)
          edge(hgt>1?0x444353:burgundy,U-s*.085,Y,z,.033,hgt-.103,.288,hgt>1?m.enamel:m.velvet)
          for(let a of [-1,1])oval(h.or,U-s*.103,Y+.348*hgt*a,z,.007,.025,.026,m.gold)
       }
    }
    for(const y of [.071,.691,.746,.789,2.201,2.271])box(brass,s*.759,y,0,.021,.029,1.714,m.gold)
    bar(brass,[s*.679,.911,-.696],[s*.679,.911,.696],.023,m.gold)
    for(const t of [-1,1]){
       bar(brass,[s*.771,.911,t*.602],[s*.679,.911,t*.602],.021,m.gold)
       drum(h.old,s*.824,1.15,t*.785,.041,2.33,m.gold)
    }
    for(let i=0;i<6;i++){
       const y=1.225-.072*i
       oval(brass,U-s*.121,y,.629,.017,.031,.03,m.gold)
       oval(i===0||i===5?0xffdea4:ink,U-s*.132,y,.629,.017,.021,.022,i===0||i===5?m.pearl:m.coal)
    }
    edge(brass,0,2.228,s*.811,1.751,.119,.084,m.gold)
    flat(0xfff4cd,0,2.119,s*.791,1.171,.251,plaque('Gusteau’s','M A I S O N   D E   P A R I S'),[0,s>0?Math.PI:0,0])
 }
 box(0xb56c47,0,2.353,0,1.801,.096,1.78,m.cherry)
 for(const r of [.453,.316,.256])ring(trim,0,2.271,0,r,r,m.gold)
 oval(0xffe8ab,0,2.294,0,.253,.115,.253,m.lit)
 sparkle(0,2.123,0,1.71,1.16)
 k.close()
 const gates=[]
 for(const face of [-1,1])for(const s of [-1,1])gates.push({face,apply:grille(group,m,face,s)})
 group.traverse(o=>{o.userData.architecture=false})
 return (state,visible)=>{
   group.visible=visible
   group.position.set(X,state.y,Z)
   for(const {apply,face} of gates)apply(face>0?state.lower:state.upper)
 }
}
export function elevator(scene,m){
 const k=workshop(scene,m,'Réception')
 k.group.position.y=0
 const {edge,box,bar,ring,oval,drum,flat,arc,lamp,sparkle,shade}=k
 const move=cabin(scene,m)
 // Reception has an inlaid red carpet disappearing into the open car.
 box(0xd2b596,-10,.069,7.073,2.946,.072,2.178,m.marble)
 edge(burgundy,X,.1058,7.537,1.409,.0008,2.710,m.velvet)
 for(const s of [-1,1]){
   for(const d of [.621,.649])box(brass,X+d*s,.1062,7.537,.012,.001,2.705,m.gold)
   const x=-10+1.39*s
   box(0x441921,x,1.576,7.061,.113,2.942,1.973,m.cherry)
   for(let i=0;i<4;i++){
      const z=6.441+i*.423
      edge(0xd09868,x-s*.061,1.58,z,.087,2.741,.394,m.cherry)
      edge(brass,x-s*.106,1.663,z,.023,2.214,.363,m.gold)
      edge(0xb45a50,x-s*.12,1.663,z,.022,2.154,.325,m.velvet)
   }
   lamp(x-s*.291,1.924,7.196,.448)
   for(let j=1;j<5;j++)edge(0x3c2421,x-s*.061,j*.094+.038,7.11,.094,.024,1.971,m.cherry)
   for(const [y,face] of [[low,1],[high,-1]]){
      const z=Z+face*hz
      const u=X+s*(hx-.061)
      box(0xbc764b,u,y+1.212,z,.234,2.442,.259,m.cherry)
      for(const a of [-1,1])edge(brass,u+a*.086,y+1.218,z+face*.145,.029,2.405,.021,m.gold)
      for(const H of [.057,.292,2.232,2.362])edge(brass,u,y+H,z,.316,.066,.329,m.gold)
      if(s===1){
        box(wood,X,y+2.509,z,2.13,.381,.373,m.cherry)
        flat(0xfbd898,X,y+2.523,z+face*.201,1.244,.314,plaque('Ascenseur',face>0?'S A L L E   À   M A N G E R':'R E Z - D E - C H A U S S É E'),[0,face>0?0:Math.PI,0])
        for(let j of [-1,1])oval(0xffdcac,X+j*.799,y+2.487,z+face*.206,.074,.074,.054,m.pearl)
      }
   }
   box(0x3a2932,X+hx*s,high+1.223,Z,.114,2.491,1.854,m.cherry)
   for(let i=-2;i<=2;i++)edge(0xad6f4b,X+hx*s+s*.071,high+1.223,Z+.341*i,.048,2.321,.317,m.cherry)
 }
 edge(burgundy,X,high+1.226,front,2*hx,2.494,.071,m.velvet)
 box(0x632326,X,high+2.61,Z,2.227,.213,2.038,m.cherry)
 for(const v of [2.53,2.714])box(brass,X,high+v,Z,2.237,.071,2.063,m.gold)
 for(const side of [-1,1]){
   const z=Z+side*(hz-.022)
   const start=side>0?2.463:.006,end=side>0?high+2.46:high-.021
   box(ink,X,(end+start)/2,z,2.114,end-start,.038,m.enamel)
   for(let j=0;j<7;j++)box(h.old,X+(j-3)*.265,(end+start)/2,z-side*.032,.019,end-start,.032,m.gold)
   for(let y=start+.29;y<end-.374;y+=.807){
      box(h.iron,X,y,z-side*.034,1.721,.067,.039,m.coal)
      for(let d of [-1,1])box(0xffc274,X+.47*d,y+.162,z-side*.059,.271,.017,.013,m.pearl)
   }
 }
 for(let s of [-1,1])box(0x4d2624,X+s*(hx+.226),1.608,front,.579,3.067,.077,m.cherry)
 k.close()
 return r=>{
    const p=r.pos,near=p.z> -14&&p.z<22&&Math.abs(p.x-X)<23&&p.y<24
    k.group.visible=near
    move(liftState(r),near)
 }
}
