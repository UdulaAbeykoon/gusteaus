import * as T from 'three'
import {vaisselier} from './vaisselier.js'
import {cutSinks,washStation} from './plonge.js'
import {sections,reducers,well} from './trolley.js'
import {horsDoeuvres} from './canapes.js'
import {chariot,openShelf} from './chariot.js'
import {serviceSurface} from './courses.js'
import {work,benches,serving,fireplace,sky,base} from './layout.js'
import {dinner} from '../../service.js'
import {texture} from '../materials.js'
import {random} from '../map.js'
import {foodShaders} from './ingredients.js'
import {cruets,linen,bakery,herbs} from './pantry.js'
import {evergreen} from './evergreen.js'
import {heat} from './heat.js'
import {saucier} from './saucier.js'
import {batterie} from './batterie.js'
import {tastedPlates} from '../cuisine/plateBites.js'
import {boardJoinery,layCarrots} from '../cuisine/market.js'
import {coppers,soupRange} from './cuivre.js'
import {flour} from './farine.js'
import {butcherBlock} from './planche.js'
import {tagProp,basketFruit,catalogue,tableProps,mainProps,largeCounterProps,counters,drawerBays,board,byGlass,sauteuses,panTrack,rackLevel,ledge,reveal,tileDepth} from './mise.js'
import {hue as h} from './palette.js'
import {tau,half,lathe,grid} from './workshop.js'
import {basketMaker} from './wicker.js'
import {orchard,racines} from './produce.js'
import {profile} from '../cuisine/mill.js'
const grinder=lathe(profile,40)
const ramekin=lathe([[0,0],[.756,0],[.843,.072],[.941,.73],[1,.794],[1,.98],[.97,1],[.899,.99],[.884,.868],[.81,.791],[.751,.22],[.72,.156],[0,.127]])
const jarShape=lathe([[0,0],[.712,0],[.836,.017],[.942,.051],[1,.459],[.962,.721],[.839,.762],[.683,.787],[.64,.829],[.764,.854],[.738,.91],[.687,.922],[.511,.909],[.511,.843],[0,.75]])
const bottle=lathe([[0,.052],[.642,.023],[.897,0],[.98,.034],[1,.11],[.992,.555],[.96,.587],[.894,.612],[.563,.655],[.363,.696],[.286,.734],[.272,.903],[.344,.914],[.351,.976],[.284,.998],[.206,.976],[.211,.825],[0,.805]])
export function prep(k,casserole){
 const {group,m,put,edge,box,ring,bar,tube,drum,bowl,orb,oval,shade,pillow,flat,shaped,curve,arc,sparkle,plate,lump}=k
 k.hardware=new Map()
 k.assembly=(key,build)=>{
    const list=[]
    k.hardware.set(key,list);return k.collect(list,build)
 }
 evergreen(k)
 const pan=batterie(k,casserole)
 const rng=random(290628)
 const food=foodShaders(m)
 const carrot=racines(k,food.carrot)
 const oil=m.glass.clone();oil.opacity=.893;oil.depthWrite=true;oil.metalness=.201
 const {lemon,tomato,garlic,clove,connect,fruit}=orchard(k,food,rng)
 function pepper(x,y,z,H=.242,salt=false){
    const r=H*.224
    put(grinder,salt?0xf1e4d1:0xf6bd83,x,y,z,r,H,r,salt?m.china:m.cherry)
    for(const [a,b] of [[.056,.879],[.201,.721],[.707,.698],[.729,.701]])ring(h.brass,x,y+a*H,z,b*r,r*b,m.gold)
    if(salt){
       // Rolled brass cap and seven open holes that travel with the salt.
       drum(h.brass,x,y+H-.001,z,.013,.007,m.gold)
       ring(h.or,x,y+H+.002,z,.0124,.0124,m.gold)
       for(let i=-1;i<6;i++){
          const u=i<0?0:.0069,a=i*tau/6
          const X=x+u*Math.sin(a),Z=z+u*Math.cos(a)
          drum(0x372126,X,y+H+.00273,Z,.00172,.00055,m.flat)
          ring(h.or,X,y+H+.00294,Z,.00176,.00176,m.gold)
       }
    }else{
       drum(h.or,x,y+H,z,.011,H*.04,m.gold)
       drum(h.old,x,y+H+.005,z,.006,.011,m.gold)
       // The base is normally on the marble. The burr and ring become
       // visible when the player tips the mill towards the counter.
       drum(0x2c1712,x,y-.00049,z,.698*r,.0017,m.flat)
       ring(h.brass,x,y-.00093,z,.662*r,.662*r,m.gold)
       drum(0x33261d,x,y-.00156,z,.525*r,.001,m.inox)
       for(let i=0;i<16;i++){
          const a=i*tau/16
          box(0x74604c,x+.312*r*Math.sin(a),y-.00214,z+.312*r*Math.cos(a),r*.087,.0017,.314*r,m.inox,[0,a+.351,0])
       }
       drum(h.old,x,y-.00235,z,.104*r,.0048,m.gold)
    }
    shade(x,y,z,r*3.381)
 }
 k.ramekins=[]
 function prepCup(x,y,z,r,food){
   const H=.86*r
   put(ramekin,0xfffbf4,x,y,z,r,H,r,m.china)
   ring(0xfff3de,x,y+H,z,r*.961,r*.961,m.china)
   for(let j=0;j<27;j++){
     const a=j*tau/27
     oval(0xe9e3d6,x+.887*r*Math.sin(a),y+H*.419,z+.887*r*Math.cos(a),r*.059,H*.34,r*.064,m.china)
   }
   if(food)k.ramekins.push({key:tagProp('prepCup',x,y,z),x,y,z,r,food})
   shade(x,y,z,r*3.023)
 }
 const cruet=cruets(k,oil,bottle)
 const bouquet=herbs(k,random(191834))
 function jug(x,y,z,H=.154){
   const r=H*.45
   put(jarShape,0xffecd7,x,y,z,r,H,r,m.china)
   drum(0x2e6566,x,y+H*.721,z,r*.965,.007,m.enamel)
   drum(h.old,x,y+H*.944,z,r*.69,H*.09,m.cherry)
   orb(h.brass,x,y+H*1.031,z,r*.163,.013,.011,m.gold)
   shade(x,y,z,3.1*r)
 }
 const towel=linen(k),wicker=basketMaker(k)
 function basket(x,y,z,r=.179){
   wicker(x,y,z,r)
   for(const p of basketFruit(x,y,z,r).slice(0,7))tomato(...p,true)
   shade(x,y,z,r*2.826)
 }
 function whisk(x,y,z){
   shaped([[0,0],[.841,.01],[.921,.04],[1,.961],[.976,1],[.897,.987],[.864,.031],[0,.027]],h.copper,x,y,z,.09,.166,m.copper)
   ring(h.brass,x,y+.162,z,.089,.089,m.gold)
   for(let i=0;i<6;i++){
      const a=i*2.4,X=x+.114*Math.cos(a),Z=z+.112*Math.sin(a),Y=y+.237+rng()*.138
      bar(i%2?0xdaa365:h.steel,[x+.047*Math.cos(a),y+.113,z+.052*Math.sin(a)],[X,Y,Z],.0095,i%2?m.wood:m.inox)
      if(i%2===0)for(let j=0;j<4;j++)ring(h.steel,X,Y+.055,Z,.031,.062,m.inox,[.19,j*.871,.107],0)
      else orb(0xe6c18b,X,Y+.027,Z,.028,.057,.009,m.wood,[.171,a,-.216])
   }
   shade(x,y,z,.267)
 }
 const {serve}=horsDoeuvres(k,food)
 function delivery(x,y,z,r,n,rim,course){
   plate(x,y,z,r,n,rim)
   if(course)serve(x,y+(.056+.061*(n-1))*r,z,r,course)
 }
 const parts=new Map()
 k.pieces=parts
 const objects=catalogue({kettle:soupRange(k),...bakery(k,food),...saucier(k),tomato,lemon,garlic,clove,carrot,pan,plate:delivery,pepper,cruet,bouquet,jug,basket,towel,whisk,prepCup},(spec,fn)=>{
    const list=[];list.free=spec.free
    parts.set(spec.key,{...spec,list})
    return k.collect(list,fn)
 })
 // The main prep surface, glinting steel and a wooden chopping block.
 for(const [i,{x,z,w,d,h:y}] of benches.entries()){
   const butcher=i===2||i===3
   edge(butcher?0xffdb99:0xe3dbd5,x,y-.033-(i===0?.00294:0),z,w,.066,d,butcher?m.wood:m.satin)
   if(i===0)box(0xf8f3ef,x,y-.002,z,w-.047,.004,d-.046,m.worktop)
   edge(h.tin,x,y-.091,z,w-.034,.053,d-.038,m.inox)
   edge(h.tin,x,.187,z,w-.162,.055,d-.16,m.satin)
   shade(x,0,z,w*1.42,d*1.75,true)
   for(const s of [-1,1]){
     bar(h.steel,[x+s*(w/2+.053),y-.106,z-d*.416],[x+s*(w/2+.053),y-.106,z+d*.416],.016,m.inox)
     for(const t of [-1,1]){
       const X=x+s*(w/2-.124),Z=z+t*(d/2-.12)
       drum(h.steel,X,y*.48,Z,.041,y*.96,m.inox)
       drum(h.coal,X,.034,Z,.048,.069,m.coal)
       for(const Y of [.109,.236,y-.119])drum(h.old,X,Y,Z,.049,.034,m.gold)
       bar(h.steel,[X,y-.091,Z],[x+s*(w/2+.052),y-.104,Z],.017,m.inox)
       shade(X,.001,Z,.27)
     }
   }
   tableProps(objects,i,benches[i])
 }
 const y=work.h
 const {group:dish,caps,skins}=dinner(group,serving.x,y+.0004,serving.z)
 k.glaze={caps,skins,dish}
 dish.traverse(o=>{if(o.material)m.light(o.material)})
 dish.scale.setScalar(serving.s);dish.rotation.y=.173;dish.name='Main course'
 shade(serving.x,y,serving.z,.443,.455)
 // A second serving is waiting to be taken out at the window station.
 const second=dish.clone(true)
 second.name='Window course';second.scale.setScalar(byGlass.s)
 second.position.set(byGlass.x,byGlass.h+.0004,byGlass.z);second.rotation.y=.011
 group.add(second);k.bites=tastedPlates(dish,second);shade(byGlass.x,byGlass.h,byGlass.z,.443,.455)
 const vegetables=d=>d.children.filter(o=>o.userData.sections)
 k.glaze.plates={main:vegetables(dish),north:vegetables(second)}
 mainProps(objects,y)
 boardJoinery(k)
 // End-grain chopping board with breadboard ends, brass hanging ring and knife marks.
 const {x:bx,z:bz}=board
 shade(bx,y,bz,.785,.554,true)
 edge(0xffcc8c,bx,y+.0135,bz,.444,.027,.304,m.block)
 for(const s of [-1,1])edge(0xd09752,bx+s*.189,y+.0135,bz,.018,.027,.301,m.block)
 ring(h.old,bx+.223,y+.013,bz,.032,.031,m.gold)
 for(let j=0;j<46;j++){
    const x=bx+(rng()-.5)*.187,z=bz+(rng()-.5)*.091
    box(j%2?0xcc9f61:0x98704c,x,y+.02713,z,.0006,.00007,.067+rng()*.114,m.block,[0,rng()*.51-.228,0])
 }
 layCarrots(k)
 const stem=[];stem.free=true
 parts.set('vine',{list:stem})
 k.collect(stem,connect)
 season(k,fruit)
 chariot(k,objects,food)
 cabinets(k,objects)
 return serviceSurface(dish,second,base)
}
function cabinets(k,p){
 const {put,bar,drum,ring,orb,shaped,m,box,edge,curve,flat,arc,bowl,shade,sparkle}=k
 const rng=random(2923)
 largeCounterProps(p)
 butcherBlock(k)
 flour(k)
 for(const [i,[x,z,w,d,H]] of counters.entries()){
   if(z< -6)openShelf(k,x,z,w,d,H)
   else box(0x231615,x,H*.451,z,w-.109,H*.896,d-.097,m.cherry)
   edge(0xcfad91,x,H-.064,z,w,.049,d,m.inox)
   if(z< -6)recessedRange(k,x,z,w+.023,d+.023,H)
   else edge(0xfff2e1,x,H-.028,z,w+.023,.057,d+.023,m.marble)
   const side=d>w
   shade(x,.001,z,w*1.23,d*1.36,true)
   for(const {x:X,z:Z,w:D,u,v} of drawerBays[i]){
     const facing=side?[0,half,0]:null
     for(const s of [-1,1]){
       const px=X+u*.037,pz=Z+v*.037
       k.assembly(tagProp('drawer',X,.457+s*.176,Z),()=>{
       edge(0xd09868,X,.457+s*.176,Z,D-.016,.335,.076,m.cherry,facing)
       edge(0xb57652,px,.457+s*.176,pz,D-.084,.267,.041,m.cherry,facing)
       edge(0xd49e6f,px+u*.023,.457+s*.176,pz+v*.023,D-.117,.231,.021,m.cherry,facing)
       orb(h.brass,X+u*.097,.517+s*.176,Z+v*.097,.021,.023,.021,m.gold)
       for(const side of [-1,1]){
          const dx=Math.abs(v)*side*.38*D,dz=Math.abs(u)*side*.38*D
          orb(h.old,px+dx+u*.035,.47+s*.176,pz+dz+v*.035,.0054,.0054,.0054,m.gold)
       }
       })
     }
   }
 }
 // A service window is surrounded by hanging, hammered copper saucepans.
 function rack(X,Y,Z,count=5,turn=0){
   const a=Math.cos(turn),b=Math.sin(turn),width=count*.429
   const at=(x,y,z)=>[X+x*a+z*b,Y+y,Z+z*a-x*b]
   bar(h.brass,at(-width*.55,0,0),at(width*.55,0,0),.022,m.gold)
   for(const n of [-1,1]){
     orb(h.brass,...at(n*width*.552,0,0),.042,.042,.042,m.gold)
     bar(h.old,at(n*width*.473,0,-.17),at(n*width*.473,0,.043),.029,m.gold)
   }
   for(let j=0;j<count;j++){
      const q=(j-(count-1)*.5)*.427,r=.117+rng()*.073,H=.293+rng()*.18+r
      const rot=new T.Quaternion().setFromEuler(new T.Euler(half-.163,turn,0,'YXZ'))
      ring(h.old,...at(q,-.045,0),.039,.071,m.gold,[0,turn+half,0],2)
      bar(h.iron,at(q,-.091,0),at(q,-H,.046),.017,m.coal)
      bar(h.old,at(q,-H+r*.812,.028),at(q,-H+r*1.314,.038),.029,m.copper)
      shaped([[0,0],[.883,0],[.962,.027],[1,.126],[1,.809],[.946,.994],[.229,1],[0,.99]],h.copper,...at(q,-H,-.079),r,.126+r*.356,m.copper,rot,28)
      const center=at(q,-H+.028,.078+r*.265)
      ring(0xe99b62,...center,r*.834,r*.834,m.copper,[0,turn,0],0)
      ring(h.old,...at(q,-H,-.057),r*1.016,r*1.016,m.gold,[0,turn,0],0)
   }
 }
 smallRack(k)
 coppers(k)
 for(const x of [-6.858,6.672])rack(x,2.708,-6.482,3)
 for(const s of [-1,1]){
    rack(-8.044,s>0?2.206:2.536,4.114*s,8,half)
    for(let j=0;j<3;j++){
       const y=2.617+j*.389,z=s*4.142
       edge(h.brown,-7.965,y,z,.427,.069,4.13,m.cherry)
       edge(h.brass,-7.749,y+.022,z,.012,.049,4.142,m.gold)
    }
 }
 rack(7.248,2.272,3.664,9,-half);vaisselier(k)
 for(const x of [-5.124,5.12])rack(x,2.037,6.472,5,Math.PI)
 washStation(k)
 const {z}=fireplace
 heat(k)
 sparkle(6.136,1.16,z,2.104,.827,0xff682c)
 for(let j=-3;j<=3;j++)p.jug(6.497,2.6255,z+j*.398,.223+rng()*.11)
}

// The low rack is in the playable close-up. An open rolled rim, rivets,
// concentric turning marks and the full bracket are modelled on both sides.
function smallRack(k){
 const {bar,drum,ring,orb,shaped,edge,curve,m}=k
 const Y=rackLevel
 const front=x=>tileDepth(x)+(x<reveal.x-reveal.run?.131:.072)
 const bend=reveal.x,left=bend-reveal.run
 const chain=[[-6.856,front(-6.856)],[left-.029,-6.534],[left-.029,front(left)+.019],[left,front(left)],[bend,front(bend)],[-5.797,front(-5.797)]]
 for(const [i,[x,z]] of chain.entries()){
    if(i>0)bar(h.brass,[chain[i-1][0],Y,chain[i-1][1]],[x,Y,z],.0054,m.gold)
    if(i&&i<chain.length-1)orb(0xc17a37,x,Y,z,.0058,.0058,.0058,m.gold)
 }
 edge(0xead2ad,-5.28,ledge-.0195,-6.552,1.248,.039,.231,m.marble)
 edge(h.old,-5.28,ledge-.038,-6.441,1.259,.011,.016,m.gold)
 const bronze=0xae673b,patina=0x773921,edgeTint=0xf5ac71
 for(const x of [-6.815,-6.177,-5.809]){
   const Z=panTrack(x),back=tileDepth(x)
   edge(bronze,x,Y,back,.037,.057,.017,m.gold,[0,x<bend&&x>left?.558:0,0])
   for(const s of [-1,1]){
     orb(0xe29558,x,Y+s*.019,back+.009,.004,.004,.005,m.gold)
     edge(patina,x,Y+s*.019,back+.013,.0053,.00086,.001,m.gold,[0,0,.836*s])
   }
   bar(h.old,[x,Y,back-.014],[x,Y,Z+.014],.0075,m.gold)
   orb(bronze,x,Y,Z,.014,.014,.014,m.gold)
   ring(edgeTint,x,Y,Z+.011,.009,.009,m.gold)
 }
 for(const [x,y,z,r,d,a,b] of sauteuses)k.assembly(tagProp('rack',x,y,z),()=>{
   const tint=a<0?0xd8734d:0xc95b41
   const q=new T.Quaternion().setFromEuler(new T.Euler(-.137,a,b,'YXZ'))
   const rot=q.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),half))
   const at=(u,v,w)=>new T.Vector3(u,v,w).applyQuaternion(q).add(new T.Vector3(x,y,z)).toArray()
   // Tinned lip rolled back over a slightly convex, plannished copper base.
   // Keeping a little curvature in the base breaks up the reflected lights.
   const path=[[0,.044],[.873,.057],[.929,.074],[.951,.124],[.959,.934],[1.016,.963],[1.024,.994],[1.011,1],[.993,.986],[.982,.94],[.979,.146],[.968,.094],[.939,.067],[.892,.043],[.814,.032],[.731,.024],[.642,.021],[.515,.014],[.257,.004],[0,0]]
   shaped(path.map(([h,v])=>[h,.5-v]),tint,...at(0,0,0),r,d,m.lowCopper,rot,56)
   for(const [rad,w,color] of [[1.008,-.458,bronze],[1.025,-.494,edgeTint],[.982,-.43,patina],[.985,.359,tint],[.914,.446,0xcf7453]]){
     ring(color,...at(0,0,d*w),r*rad,r*rad,m.lowCopper,q,0)
   }
   const v=at(0,r*.957,-d*.088)
   const X=v[0]-.009*Math.sign(b),B=Y-.021,Z=panTrack(X)
   const iron=0x322830
   // Closed eye in the grip, threaded on a separate S-hook over the rail.
   const eyeTurn=[0,.24*a,.064]
   ring(iron,X,B,Z+.005,.0064,.0081,m.coal,eyeTurn,2)
   ring(iron,X,B,Z+.0039,.0065,.0082,m.coal,eyeTurn,2)
   curve([[0,-.009,-.008],[0,.001,-.008],[0,.009,-.003],[0,.007,.007],[0,-.004,.009],[0,-.008,-.001],[0,-.014,.001],[0,-.014,.009],[0,-.009,.012]],.00176,0x593e2e,X,Y,Z,m.gold,1,undefined,24)
   const heel=at(0,r+.009,-d*.089)
   const stem=[[0,0,0],heel.map((n,i)=>n-v[i]),[X-v[0]+.003*b,.024,Z-v[2]+.004],[X-v[0],B-v[1]-.013,Z-v[2]+.004],[X-v[0],B-v[1]-.006,Z-v[2]+.004]]
   curve(stem,r>.061?.0056:.00376,iron,...v,m.coal,1,undefined,24)
   orb(iron,...at(0,r*.962,-d*.101),.0163,.0051,.012,m.coal,q)
   bar(0x413131,v,heel,.0069,m.coal)
   for(const sign of [-1,1]){
      orb(0xdda168,...at(.0118*sign,r*.982,-d*.114),.00255,.002,.0026,m.gold,q)
      orb(0xb87f4b,...at(.0118*sign,r*.886,-d*.114),.0025,.0025,.0021,m.gold,q)
   }
 })
}

// Sauces are kept just off the boil on two inset cast-iron grates. Model
// these separately so each of the collars and ribs catches its own light.
function recessedRange(k,x,z,w,d,H){
 const {box,edge,ring,orb,drum,bar,m}=k
 // Fold the steel down the front of the worktop. The flat and rolled
 // pieces meet at the tangency, so the walking surface stays level.
 const front=z+d*.5,radius=.0053,shoulder=front-radius
 sections(x,z,w,d,(a,b,c,d)=>cutSinks(a,b,c,d,(u,v,W,D)=>{
    const trim=Math.abs(v+D*.5-front)<.0001?radius:0
    box(0xbcb0ae,u,H-.028,v-trim*.5,W,.057,D-trim,m.worktop)
 }))
 const band=grid(12,17,(s,t)=>{
    const j=Math.round(t*17),top=j>=9
    const a=half*(top?(j-9)/8:j/8-1)
    const y=(top?.0005-radius:-.0565+radius)+Math.sin(a)*radius
    return [(s-.5)*w,y,Math.cos(a)*radius]
 })
 const norm=band.getAttribute('normal')
 for(let j=0;j<18;j++)for(let i=0;i<13;i++){
    const a=half*(j>=9?(j-9)/8:j/8-1)
    norm.setXYZ(j*13+i,0,Math.sin(a),Math.cos(a))
 }
 k.put(band,0xbcb0ae,x,H,shoulder,1,1,1,m.worktop)
 edge(0x776961,x,H-.0586,shoulder-.007,w-.001,.004,.009,m.inox)
 edge(0xceaca0,x,H-.065,shoulder-.007,w-.003,.008,.007,m.inox)
 const {x:X,z:Z,w:W,d:D,support,bed}=well
 box(0x302830,X,bed-.003,Z,W,.006,D,m.coal)
 for(const s of [-1,1]){
   const side=X+s*(W*.5-.005),rim=Z+s*(D*.5-.004)
   edge(0x513c31,side,H-.019,Z,.012,.042,D,m.coal)
   edge(0x342d30,X,H-.018,rim,W,.042,.01,m.coal)
   edge(0xb99965,side,H+.001,Z,.004,.002,D,m.gold)
   edge(0x796756,X,H+.001,rim,W,.002,.005,m.inox)
   for(const t of [-1,1])orb(0xae8561,side,H+.002,Z+t*D*.429,.004,.0016,.004,m.gold)
 }
 for(const {x,z,r} of reducers){
   const s=r*1.37
   drum(0x252433,x,bed+.001,z,s,.003,m.coal)
   drum(0x755747,x,bed+.005,z,r*.673,.008,m.gold)
   ring(0x1f1c21,x,bed+.012,z,s,s,m.coal,undefined,2)
   for(let j=0;j<6;j++){
     const a=tau*j/6+.261,dx=Math.cos(a),dz=Math.sin(a)
     edge(0x352e31,x+dx*r,support-.006,z+dz*r,r*.973,.012,.008,m.coal,[0,-a,0])
     bar(0x463f36,[x+dx*s,bed,z+dz*s],[x+dx*r*.946,support-.006,z+dz*r*.946],.003,m.coal)
   }
 }
 for(const dx of [-.177,0,.177])edge(0x312a2d,X+dx,bed+.012,Z,.008,.022,.236,m.coal)
 for(const dz of [-.096,.096])edge(0x272830,X,H-.023,Z+dz,W,.008,.007,m.coal)
}

// Two light pinches of salt and cracked pepper. Settle each shard on a
// facet of its own, away from the fruit, rim and board.
function season(k,fruit){
 const rng=random(7218)
 const flakes=new T.DodecahedronGeometry(1,0)
 const chips=new T.IcosahedronGeometry(1,0)
 const taken=[...fruit,[serving.x,serving.z,1.54*serving.s]]
 const v=new T.Vector3(),q=new T.Quaternion()
 const dry=[0xc79567,0x4a3224,0x81603c,0x4f3229,0x924032,0x382c24]
 const coarse=[0xffecd6,0xfff1d2,0xfffee8,0xfcead7,0xf7ebe4]
 for(const [X,Z,N,A,B] of [[.462,3.548,38,.037,.032],[.342,3.634,28,.069,.036],[.251,3.566,21,.038,.054],[-.275,3.537,33,.056,.046],[-.24,3.601,34,.045,.028],[-.38,3.68,18,.059,.028]]){
   for(let i=0;i<N;i++){
     const a=rng()*tau,r=Math.min(2.91,Math.sqrt(-2*Math.log(.00001+rng()*.99999)))
     const x=X+r*A*Math.sin(a),z=Z+r*B*Math.cos(a)
     const salt=rng()<.57,g=salt?flakes:chips
     const s=.00039+.00128*rng()**2,L=s*(.85+.63*rng()),W=s*(.51+rng()*.48),H=s*(salt?.22+.39*rng():.48+.44*rng())
     if(z<3.421&&x>.218||taken.some(([u,v,d])=>(u-x)**2+(v-z)**2<(d+L)**2))continue
     q.setFromEuler(new T.Euler(rng()*.57-.285,rng()*tau,rng()*.67-.335,'YXZ'))
     let b=0
     const arr=g.attributes.position
     for(let j=0;j<arr.count;j++){
        v.fromBufferAttribute(arr,j)
        b=Math.min(b,v.set(v.x*L,v.y*H,v.z*W).applyQuaternion(q).y)
     }
     const colors=salt?coarse:dry
     k.put(g,colors[Math.floor(colors.length*rng())],x,work.h-b-.000011,z,L,H,W,salt?k.m.china:k.m.flat,q)
     taken.push([x,z,L])
   }
 }
}
