import {gasDial} from './gaz.js'
import {controls,valve} from '../cuisine/flames.js'
import {simmering} from '../cuisine/stock.js'
import * as T from 'three'
import {handle} from './grip.js'
import {warmer,hood,tagProp} from './mise.js'
import {passRack} from './rail.js'
import {texture} from '../materials.js'
import {random} from '../map.js'
import {stoves,sky,fireplace,attended,heating} from './layout.js'
import {hue as h} from './palette.js'
import {tau,half,lathe,mesh,grid} from './workshop.js'
const dark=0x172432,brass=0xe3a655,bright=0xfac475,tarnish=0x966531
// Draw a turned grip right between the palm and the folded fingertips.
// Set the free ear of the small pot sideways to clear the splashback.
function workingHandles(k,x,y,z,r){
 const {bar,curve,m,orb}=k
 const counter=z< -5
 const {x:dx,y:h,z:dz,angle}=handle(counter)
 for(const s of [-1,1]){
    const stowed=s<0&&counter
    const sign=counter?-s:s
    const a=stowed?-half:angle
    const u=Math.cos(a)*sign,v=-Math.sin(a)*sign
    const cx=stowed?r+.068:dx*sign,cz=stowed?0:dz*sign
    const L=stowed?.049:.069
    const point=t=>[x+cx+u*t,y+h,z+cz+v*t]
    bar(0x662815,point(-L),point(L),.0106,m.cherry)
    for(const end of [-1,1]){
       const t=end*L,px=cx+u*t,pz=cz+v*t
       const theta=Math.atan2(cz,cx)+end*(stowed?.311:.357)
       const X=Math.cos(theta),Z=Math.sin(theta)
       const A=r*.979
       const ax=A*X,az=A*Z
       // Die-forged return, boss and two raised rivets.
       curve([[ax,-.057,az],[(A+.017)*X,-.053,(A+.017)*Z],
              [.612*ax+.388*px,-.033,.612*az+.388*pz],
              [.215*ax+.785*px+u*end*.009,-.009,.215*az+.785*pz+v*end*.009],
              [px+u*end*.007,-.002,pz+v*end*.007],
              [px-u*end*.008,0,pz-v*end*.008]],.0087,brass,x,y+h,z,m.gold)
       bar(brass,point(t-end*.012),point(t+end*.003),.0119,m.gold)
       bar(bright,point(t-end*.017),point(t-end*.015),.011,m.gold)
       orb(tarnish,x+ax,y+h-.057,z+az,.009,.027,.018,m.gold,[0,-theta,0])
       for(const d of [-1,1])orb(bright,x+(A+.009)*X,y+h-.057+d*.016,z+(A+.009)*Z,.005,.005,.005,m.gold)
    }
 }
}
function makeCocotte(k,casserole){
 const {put,m,shade,drum,shaped,ring,orb,bar,curve,lump,oval}=k
 const parts=[],rng=random(19987)
 // Mirror transforms are on the nodes, even when glTF instantiates
 // both handles from a single geometry. Apply these before batching.
 casserole.updateMatrixWorld(true)
 const neutral=new T.Matrix4()
 const lip=mesh('cannelure',()=>new T.TorusGeometry(.986,.011,8,112))
 casserole.traverse(node=>{
  if(!node.isMesh)return
  const name=node.material.name
  const [color,mat]=name==='PolishedCopper'?[h.copper,m.copper]:name==='Steel'?[h.steel,m.inox]:
     name==='Hammered'?[0xb14f2e,m.copper]:[h.brass,m.gold]
  const geo=node.matrixWorld.equals(neutral)?node.geometry:node.geometry.clone().applyMatrix4(node.matrixWorld)
  parts.push([geo,color,mat,name])
 })
 return (x,y,z,r,height,lid=false,turn=0,steel=false,tended=false,steamer=false)=>{
   for(const [geo,tint,mat,n] of parts){
     if(tended&&n==='ForgedBrass')continue
     const copper=n==='PolishedCopper'
     put(geo,copper&&steel?h.steel:tint,x,y,z,r/.761,height/.804,r/.761,copper&&steel?m.inox:mat===m.copper&&x< -5.2&&z< -5.76?m.lowCopper:mat,[0,turn,0])
   }
   put(lip,tarnish,x,y+height*.929,z,r,r,r,m.gold,[half,0,0])
   shade(x,y,z,r*2.93)
   if(tended)workingHandles(k,x,y,z,r)
   else for(let i of [-1,1])for(let j of [-1,1]){
     const a=j*.177+turn,X=i*r*Math.cos(a),Z=-i*r*Math.sin(a),Y=y+height*.669
     orb(tarnish,x+.987*X,Y,z+.987*Z,r*.029,r*.089,r*.068,m.gold,[0,a,0])
     orb(brass,x+1.002*X,Y,z+1.002*Z,r*.04,r*.078,r*.059,m.gold,[0,a,0])
     for(const s of [-1,1])orb(bright,x+1.031*X,Y+s*.052*r,z+1.031*Z,r*.016,r*.016,r*.016,m.gold)
     orb(h.steel,x+.938*X,Y,z+.938*Z,r*.012,r*.043,r*.043,m.inox,[0,a,0])
   }
   if(steamer){
     // A rolled adapter collar seats the smaller pan clear of the water below.
     shaped([[.583,0],[.875,0],[.946,-.018],[1.,-.024],[1.004,.019],[.912,.035],[.583,.036],[.583,0]],0xdbc3a6,x,y+height,z,r,r,m.inox)
   }else if(lid){
     k.assembly(tagProp('lid',x,y,z),()=>{
     shaped([[0,-.063],[1.012,-.063],[1.05,0],[1.04,.04],[.914,.073],[.75,.137],[.152,.219],[0,.216]],steel?h.steel:0xe59d6c,x,y+height,z,r,r,steel?m.inox:m.copper)
     ring(h.steel,x,y+height+.034*r,z,1.034*r,r*1.034,m.inox,undefined,0)
     curve([[-.318,.129,0],[-.26,.36,0],[0,.426,0],[.26,.36,0],[.316,.129,0]],.056,bright,x,y+height,z,m.gold,r,[0,turn,0])
     })
   }
   if(!steamer){
     if(simmering.some(p=>Math.abs(p.x-x)<.001&&Math.abs(p.z-z)<.001))return
     const surface=y+height*.883
     drum(0x983620,x,surface-.005,z,r*.95,.008,m.water)
     for(let j=0;j<47;j++){
       const a=j*2.398,R=Math.sqrt(rng())*r*.851,X=x+Math.sin(a)*R,Z=z+Math.cos(a)*R
       if(j%4===0){
         oval(0xecab69,X,surface-.003,Z,.003+rng()*.007,.003,.003+rng()*.007,m.water)
       }else{
         lump([0xbb311b,0xe9772e,0xd3934e,0x7e8b32,0xe0b973][j%5],X,surface-.002,Z,.007+rng()*.012,.004+rng()*.004,.007,m.china,[rng(),a,.43])
       }
     }
     if(!tended&&r>.21)bar(0xba6831,[x+.35*r,surface-.067,z],[x+1.242*r,y+height+.21,z+.072],.009,m.wood)
   }
 }
}
export function batterie(k,casserole){
 const {group,put,box,oval,drum,bowl,shaped,tube,edge,pillow,ring,bar,orb,arc,curve,flat,shade,sparkle,plate,m}=k
 const rng=random(721),pan=makeCocotte(k,casserole),rack=passRack(k)
 const gas=gasDial(k)
 const dialMap=texture(256,256,c=>{
    c.fillStyle='#281915';c.fillRect(0,0,256,256)
    c.translate(128,128)
    for(let i=0;i<40;i++){
      c.fillStyle='#ffcd75';c.fillRect(-2,99,4,i%5?17:25);c.rotate(tau/40)
    }
 })
 const dial=new T.MeshStandardMaterial({map:dialMap,roughness:.233,metalness:.46})
 const emblem=texture(384,176,(c,w)=>{
   c.fillStyle='#1c2124';c.fillRect(0,0,384,176);c.strokeStyle='#edb45c';c.lineWidth=5;c.strokeRect(8,8,368,160)
   c.font='italic bold 64px Georgia';c.fillStyle='#ffdb91';c.textAlign='center';c.fillText('Gusteau’s',w/2,99,316)
   c.font='27px Georgia';c.fillText('P  A  R  I  S',w/2,142)
 })
 const badge=new T.MeshStandardMaterial({map:emblem,metalness:.32,roughness:.328})
 const taper=mesh('canopy',()=>{
    const geom=new T.BoxGeometry(1,1,1),p=geom.attributes.position
    for(let i=0;i<p.count;i++){
       if(p.getY(i)<0)continue
       p.setX(i,p.getX(i)*.683);p.setZ(i,p.getZ(i)*.587)
    }
    geom.computeVertexNormals();return geom
 })
 for(const {x,z,w,d,h:y,side} of stoves){
   // Deep enamel, porcelain knobs and copper reveals on both working faces.
   shade(x,.001,z,w*1.55,d*1.693,true)
   box(0x141216,x,.372,z,w-.17,.659,d-1.18,m.coal)
   edge(dark,x,.439,z,w,.713,d-1.096,m.enamel)
   for(const sign of [-1,1]){
      edge(dark,x+sign*(w*.5-.031),.441,z,.062,.707,d,m.enamel)
      edge(dark,x+sign*.484,.413,z,.067,.53,d,m.enamel)
   }
   edge(dark,x,.117,z,w,.072,d,m.enamel)
   edge(dark,x,.706,z,w,.182,d,m.enamel)
   for(let s of [-1,1]){
      const f=z+s*d*.5
      const orientation=[s*half,0,0]
      for(let j=-1;j<2;j++){
         const xx=x+j*.968
         for(const a of [-1,1]){
           edge(tarnish,xx,.389+a*.235,f,.929,.029,.062,m.gold)
           edge(0x433729,xx+a*.451,.389,f,.04,.467,.061,m.coal)
           edge(tarnish,xx+a*.452,.389,f+s*.036,.03,.479,.021,m.gold)
         }
         k.assembly(tagProp('oven',xx,.148,f+s*.054),()=>{
         edge(0x141417,xx,.389,f,.897,.468,.041,m.coal)
         edge(tarnish,xx,.389,f+s*.021,.89,.483,.033,m.gold)
         edge(0x202538,xx,.389,f+s*.039,.865,.457,.043,m.enamel)
         edge(0x0d1323,xx,.385,f+s*.055,.796,.387,.021,m.enamel)
         edge(0x192434,xx,.383,f+s*.07,.773,.361,.029,m.enamel)
         for(const a of [-1,1]){
            drum(brass,xx+a*.297,.158,f+s*.069,.016,.116,m.gold,[0,0,half])
            edge(h.old,xx+a*.297,.163,f+s*.052,.109,.058,.049,m.gold)
         }
         if(!j)flat(0xffe3ad,xx,.36,f+s*.087,.289,.115,badge,[0,s===1?0:Math.PI,0])
         })
         k.assembly(tagProp('oven',xx,.148,f+s*.054)+'-rail',()=>{
            const level=valve.top-valve.radius
            bar(bright,[xx-.316,level,f+valve.rail*s],[xx+.316,level,f+valve.rail*s],valve.radius,m.gold)
            for(const a of [-1,1]){
               const X=xx+a*.309
               bar(tarnish,[X,level,f+s*.082],[X,level,f+(.006+valve.rail)*s],.026,m.gold)
            }
         })
         for(const a of [-1,1]){
            if(a===-s){
               gas(controls.find(q=>q.side===side&&q.v===s&&q.j===j))
               continue
            }
            drum(h.coal,xx+a*.21,.738,f+s*.031,.074,.037,m.coal,orientation)
            drum(h.brass,xx+a*.21,.738,f+s*.059,.067,.027,m.gold,orientation)
            put(mesh('dial',()=>new T.CircleGeometry(.062,26)),0xffffff,xx+a*.21,.738,f+s*.074,1,1,1,dial,[0,s===1?0:Math.PI,0])
            drum(brass,xx+a*.21,.738,f+s*.083,.047,.042,m.gold,orientation)
            edge(bright,xx+a*.21,.738,f+s*.108,.036,.083,.036,m.gold,[0,0,.37+j*1.41])
         }
      }
      for(const [level,height,color] of [[.082,.037,brass],[.656,.022,tarnish],[.816,.03,brass]]){
         edge(color,x,level,f,w+.009,height,.059,m.gold)
         edge(color,x+s*w/2,level,z,.069,height,d+.047,m.gold)
      }
      const sideX=x+s*w/2
      edge(h.old,sideX,.418,z,.048,.556,d-.164,m.gold)
      edge(enamel(),sideX+s*.019,.418,z,.063,.538,d-.194,m.enamel)
      edge(0x191e2b,sideX+s*.048,.424,z,.053,.432,d-.317,m.coal)
      for(let j=0;j<14;j++)edge(0x080914,sideX+s*.081,.418,z+(j-6.5)*.096,.012,.287,.024,m.coal)
      for(let t of [-1,1]){
         const xx=x+t*(w*.5-.031)
         drum(h.brass,xx,.415,f,.046,.789,m.gold)
         bowl(h.old,xx,.091,f,.076,.089,m.gold)
         drum(brass,xx,.04,f,.055,.083,m.gold)
         orb(bright,xx,.808,f,.053,.053,.053,m.gold)
      }
      bar(bright,[sideX+s*.121,.794,z-d*.437],[sideX+s*.121,.794,z+d*.437],.023,m.gold)
      for(const j of [-1,1])bar(h.old,[sideX,.794,z+j*d*.429],[sideX+s*.121,.794,z+j*d*.429],.027,m.gold)
   }
   edge(h.steel,x,.847,z,w+.074,.077,d+.082,m.inox)
   edge(0x131015,x,.875,z,w-.069,.035,d-.084,m.coal)
   for(const j of [-1,0,1])for(const s of [-1,1]){
      const X=x+j*.969,Z=z+s*.451
      const cooking=!(j*side===1&&s===1||!j&&s<0)
      bowl(h.coal,X,y-.025,Z,.273,.033,m.coal)
      ring(0x443433,X,y-.01,Z,.162,.162,m.inox,undefined,2)
      for(let i=0;i<6;i++){
        const a=i*tau/6
        edge(0x332c2d,X+Math.sin(a)*.226,y-.003,Z+Math.cos(a)*.226,.036,.042,.18,m.coal,[0,a,0])
      }
      ring(0x342727,X,y-.014,Z,.291,.291,m.coal)
      if(cooking){
        const on=heating(side,j,s),tended=attended(side,j,s)
        const r=j===0?.232:.18,height=j===0?.37:j===-side?.254:.173
        pan(X,y+.016,Z,r,height,!on,tended?.735:.361-1.118*rng(),j===side,tended)
        if(on){
          sparkle(X,y+.015,Z+.19,.55,.659,0x2c77ff)
        }
      }
   }
   rack({x,z,side,h:y})
   // Riveted extractor and warm under-hood light strips.
   const H=2.177,W=w+.36,D=d+.381
   edge(0x142431,x,H+.122,z,W,.249,D,m.enamel)
   edge(0x302a2c,x,H+.018,z,W-.079,.096,D-.099,m.satin)
   put(taper,0x29373a,x,H+.539,z,W-.024,.584,D-.018,m.enamel)
   for(const [level,w1,t,d1] of [[H+.018,W+.054,.058,D+.066],[H+.217,W+.047,.061,D+.051],[H+.823,W*.703,.039,D*.613],[H+.895,W*.659,.136,D*.577]])
     edge(level>3?tarnish:brass,x,level,z,w1,t,d1,m.gold)
   edge(0x393336,x,(3.011+sky)/2,z,.999,sky-3.011,.942,m.coal)
   for(let j=0;j<5;j++)edge(j%2?brass:tarnish,x,3.101+j*.421,z,1.051,.049,1.009,m.gold)
   for(const s of [-1,1]){
     const Z=z+s*D*.5
     flat(0xffffff,x,H+.116,Z+s*.011,.387,.153,badge,[0,s===1?0:Math.PI,0])
     for(let j=-4;j<=4;j++){
       const u=j/4
       bar(h.old,[x+u*W*.494,H+.212,Z],[x+u*W*.336,H+.822,z+s*D*.296],j%4?.012:.035,m.gold)
       if(j!==0)for(const level of [H+.071,H+.17])oval(h.or,x+u*W*.457,level,Z+.007*s,.012,.012,.012,m.gold)
     }
     bar(brass,[x+s*W*.447,H-.131,z-D*.416],[x+s*W*.447,H-.131,z+D*.416],.021,m.gold)
     for(const f of [-1,1])bar(brass,[x+s*W*.447,H-.131,z+f*D*.41],[x+s*W*.447,H+.029,z+f*D*.41],.023,m.gold)
     for(let j=-2;j<=2;j++)bar(tarnish,[x+s*W*.5,H+.204,z+j*.54],[x+s*W*.343,H+.846,z+j*.31],.017,m.gold)
     for(const f of [-1,1]){
        edge(h.steel,x+f*.829,H-.027,z+s*.681,.587,.023,.199,m.inox)
        edge(0xfff0c6,x+f*.829,H-.044,z+s*.681,.503,.023,.139,m.lit)
        sparkle(x+f*.829,H-.074,z+s*.681,.849,.672)
     }
   }
   for(let i=-12;i<=12;i++)box(0x796b63,x+i*.091,H-.027,z,.041,.023,.944,m.inox)
   for(let j=-2;j<=2;j++){
      const X=x+side*W*.446,Z=z+j*.326
      ring(h.brass,X,H-.176,Z,.052,.051,m.gold,[0,half,0],2)
      const len=.233+rng()*.163
      drum(j%2?h.old:h.steel,X,H-.181-len*.5,Z,.01,len,m.satin)
      if(j%2)orb(h.steel,X+.019,H-.167-len,Z,.039,.087,.056,m.inox)
      else spoon(k,X,H-.15-len,Z)
   }
 }
 cornerStation(k,pan)
 return pan
}
function enamel(){return dark}
function spoon(k,x,y,z){
 const {m,put}=k
 put(lathe([[0,0],[.281,.024],[.72,.173],[.974,.484],[1,.671],[.955,.673],[.903,.48],[.78,.349],[.59,.214],[0,.063]],22),h.steel,x,y-.059,z,.079,.079,.079,m.inox,[.324,.341,-.513])
}
// Smaller copper canopy on the long window run. Its spun skirt and hasps
// intentionally differ from the rectangular hoods over the double ranges.
function cornerStation(k,pan){
 const {x,z,r,h:y,height}=warmer
 const {m,put,edge,bar,orb,sparkle,ring,drum,bowl,curve,shaped}=k
 edge(0x262135,x,y+.015,z,warmer.width,.028,warmer.depth,m.coal)
 ring(0x202427,x,y+.029,z,.115,.115,m.coal,undefined,2)
 for(let i=0;i<6;i++){
    const a=i*tau/6
    edge(0x221c21,x+.104*Math.sin(a),y+.029,z+.104*Math.cos(a),.02,.027,.059,m.coal,[0,a,0])
 }
 pan(x,y+.041,z,r,height,false,.682,false,true)
 sparkle(x,y+.045,z+.135,.441,.487,0x3e7fff)
 const {y:Y,z:Z,r:R}=hood
 const profile=[[.928,.059],[.977,.011],[1,.014],[.993,.072],[.981,.094],[.976,.298],[.988,.307],[.968,.322],[.786,.472],[.559,.774],[.41,1.047],[.328,1.169],[.294,1.237],[0,1.236]]
 put(lathe(profile,96),0x292135,x,Y,Z,.954,1.023,R,m.enamel)
 // Spun copper belt with a rolled top and lower edge. Its highlights
 // separate the dark vitreous enamel from the shaded baffles underneath.
 const trim=lathe([[.994,.047],[1,.053],[.992,.088],[.99,.119],[.99,.243],[.995,.277],[1,.301],[.99,.312]],66)
 put(trim,0x99503b,x,Y,Z,.954,1.023,R,m.copper)
 for(const y of [.029,.312])ring(0xd39650,x,Y+y,Z,.953,R,m.gold,undefined,0)
 for(const [y,r] of [[.089,.992],[.247,.99],[.324,.981],[.811,.559],[1.129,.379],[1.236,.328]])ring(h.brass,x,Y+y,Z,r*.954,r*R,m.gold,undefined,0)
 const shaft=Y+1.228
 drum(0x523e36,x,(4.94+shaft)/2,Z,.273,4.94-shaft,m.satin)
 for(const y of [3.459,3.722,4.181])ring(h.old,x,y,Z,.277,.277,m.gold,undefined,2)
 for(let i=0;i<12;i++){
    const a=Math.PI*(i-5.5)/11,X=Math.sin(a)*.958,W=Math.cos(a)*(R+.008)
    orb(h.or,x+X*.987,Y+.163,Z+W*.987,.015,.015,.015,m.gold)
    if(i%3===1){
       const points=[[.97,.33],[.786,.484],[.562,.792],[.377,1.129]].map(([r,h])=>[X*r,h,W*r])
       curve(points,.012,h.brass,x,Y,Z,m.gold)
    }
 }
 // A rolled return and two recessed filter cassettes inside the
 // canopy. Thick folded fins cast alternating bands over the fire.
 put(lathe([[.936,.021],[.914,.029],[.906,.053],[.906,.226],[.831,.237],[.802,.284],[.704,.323],[.663,.336],[0,.336]].reverse(),96),
       0x98664c,x,Y,Z,.954,1,R,m.satin)
 for(const [H,w] of [[.04,.929],[.212,.903],[.306,.716]])
    ring(0x966440,x,Y+H,Z,.954*w,R*w,m.gold,undefined,0)
 for(const side of [-1,1]){
    for(let j=-9;j<=9;j++){
       const u=.0411*j
       const centre=Z+side*.285
       edge(0xb68759,x+u,Y+.247,centre,.026,.05,.483,m.satin,[0,0,.528])
       edge(0xcdaa73,x+u-.014,Y+.226,centre,.019,.011,.482,m.inox,[0,0,.248])
    }
    for(const q of [-1,1])edge(0x86603c,x+q*.403,Y+.224,Z+side*.285,.039,.092,.523,m.gold)
    edge(0x906d48,x,Y+.221,Z+side*.522,.829,.071,.039,m.gold)
    for(const q of [-1,1]){
       const X=x+side*.596,D=Z+q*.201
       drum(0x332525,X,Y+.211,D,.098,.109,m.coal)
       ring(0xeb9752,X,Y+.159,D,.092,.092,m.gold,undefined,2)
       orb(0xffcb93,X,Y+.161,D,.051,.012,.051,m.pearl)
       sparkle(X,Y+.113,D,.28,.122)
    }
    bar(h.old,[x+side*.189,3.081,Z+.199],[x+side*.604,2.533,Z+.558],.012,m.gold)
 }
 edge(0x482f20,x,Y+.203,Z,.837,.106,.069,m.coal)
 edge(h.old,x,Y+.154,Z,.874,.016,.079,m.gold)
 for(let i=-4;i<=4;i++)orb(h.or,x+i*.094,Y+.141,Z,.006,.006,.006,m.gold)
}
