import * as T from 'three'
import {chefDetail} from './preparation.js'
import {Surface,mix,ease,clamp,PI,TAU,sin,cos,V,abs,min,max,pigment,tint,wash,profile,gaussian as g} from './atelier.js'
import {collarStand} from './collar.js'
import {pattern,crown} from './armhole.js'
import {tailoring} from './pleating.js'
import {uniform} from './coutil.js'
import {glance} from '../cuisine/attention.js'
import {portrait} from './portrait.js'
import {chefs} from '../house/layout.js'
import {portraits} from './portraits.js'

const cotton=pigment(0xf7f5ed),flax=pigment(0xf9f4ea),boot=pigment(0x362529),black=pigment(0x171a20)
const sideOf=s=>s>0?'Left':'Right'
const waist=['Hips','Spine02','Spine01','Spine','neck']
const actorCut=[
 // coat height, base of apron, apron tie, collar, neck radius, first button
 [1416,532,978,1524,40,1386],
 [1274,573,947,1343,42,1228],
 [1386,414,936,1503,62,1342],
 [1267,572,940,1303,52,1206]
]
// Chest panels, y, half-width, depth in front, depth behind, centre offset.
const bodice=[
 [[574,157,141,117,5],[733,157,117,115,9],[872,147,112,103,11],[954,132,98,92,17],
  [991,143,104,101,19],[1155,132,106,107,17],[1312,149,117,114,29],[1398,153,112,97,37],
  [1430,147,101,96,39],[1452,123,91,87,43],[1471,73,74,71,49],[1479,27,42,48,48]],
 [[619,178,116,122,-44],[781,186,124,132,-49],[914,142,109,113,-53],[955,121,96,96,-51],
  [1018,127,119,99,-52],[1126,153,168,118,-48],[1198,162,151,114,-56],[1241,159,119,106,-56],
  [1277,135,91,91,-58],[1285,97,86,77,-61],[1297,64,67,71,-64],[1306,24,41,49,-64]],
 [[465,215,171,138,1],[704,211,164,149,3],[821,208,149,147,8],[923,202,144,141,11],
  [1001,211,149,152,18],[1151,219,171,159,27],[1287,237,178,163,34],[1372,246,154,133,37],
  [1414,223,139,119,41],[1441,172,116,109,47],[1462,101,93,86,48],[1467,55,61,62,51]],
 [[584,188,197,162,-39],[662,213,204,169,-41],[783,218,206,179,-43],[852,204,199,161,-43],
  [943,185,184,155,-51],[981,176,176,149,-51],[1091,169,163,144,-53],[1196,164,143,124,-54],
  [1245,173,117,114,-54],[1278,143,102,109,-58],[1294,106,91,99,-61],[1302,53,68,76,-66]]
]
export function dress(m,actor,who,scale,skinTone){
 const woman=who===1||who===3,chief=who===3,apprentice=who===0
 const design=portraits[who],colour=skinTone.toArray()
 const root=actor
 const joints={},list=[]
 let source
 root.traverse(o=>{
   if(o.isSkinnedMesh)source=o
   if(o.isBone){joints[o.name]=o;list.push(o)}
 })
 // Keep the authored grips and arm solve; fit a fresh costume, face
 // and shoes to a clean skeleton so the bind pose is never visible.
 source?.removeFromParent()
 root.updateWorldMatrix(true,true)
 const local=o=>root.worldToLocal(o.getWorldPosition(V())).multiplyScalar(1000)
 const bone=name=>local(joints[name])
 const position=(name,x,y,z)=>{
   const o=joints[name],point=root.localToWorld(V(x,y,z).multiplyScalar(.001))
   o.position.copy(o.parent.worldToLocal(point))
   o.updateWorldMatrix(false,true)
 }
 const head=bone('Head')
 const ankleY=woman?127:99
 const hip=bone('Hips')
 // Lower the whole upper rig, retaining the wrist spans needed to work.
 // Bring the trousers and shoes back to the top of the wooden step.
 const hem=chief?316+1000*chefs.commis.shorten/scale:0
 const pts={}
 for(const s of [-1,1]){
   const k=sideOf(s)
   if(apprentice||chief){
     const w=apprentice?105:123,r=apprentice?82:81
     position(k+'UpLeg',r*s,apprentice?857:837,hip.z)
     position(k+'Leg',(w+r)*.5*s,apprentice?483:691,hip.z+19)
     position(k+'Foot',w*s,apprentice?ankleY:hem+88,hip.z-14)
   }
   for(const name of ['Foot','Leg','UpLeg','Arm','ForeArm','Hand'])pts[k+name]=bone(k+name)
 }
 const byName=Object.fromEntries(list.map((o,i)=>[o.name,i]))
 const shape=new Surface(),index=[],weight=[],clothFit=tailoring()
 const [crest,apronEdge,tie,collar,neckR,first]=actorCut[who]
 const spine=waist.map(name=>[name,bone(name).y])
 const suit=(assigned,amount=1)=>{
    for(let i=index.length/4;i<shape.p.length/3;i++){
       const x=shape.p[3*i],y=shape.p[3*i+1],z=shape.p[3*i+2]
       const [a,b=a,t=0,c=a,w=0,d=a,l=0]=typeof assigned==='string'?[assigned]:assigned(x,y,z)
       if(byName[a]===undefined||byName[b]===undefined)throw Error('Unknown costume joint '+a+' '+b)
       index.push(byName[a],byName[b],byName[c],byName[d])
       const blend=clamp(t*amount)
       weight.push(1-(blend+w+l),blend,w,l)
    }
 }
 const spineAt=(x,y,z)=>{
   let j=0
   while(j<2&&y>spine[j+1][1])j++
   const [a,u]=spine[j],[b,v]=spine[j+1]
   return [a,b,ease(u-22,v+22,y)]
 }
 const matter=profile(bodice[who])
 const crease=(a,y)=>{
    // Cloth stretched from the collar toward each sleeve and gathered at the waist.
    const bell=sin(7*a+y*.017)+.47*cos(11*a-.012*y)
    const ridge=sin(.069*y+cos(3*a)*2.1+sin(a*7))
    const vertical=cos(14*a+1.34*cos(.031*y-4*a))
    const wrinkled=ease(tie-23,tie+22,y)*ease(crest-12,tie+62,y)
    // Shallow diagonal tension creases from each armhole.
    const pull=abs(a)-1.016
    const strain=g(pull/.63,(y-crest+136-pull*74)/89)
    const tuck=cos(.127*(y-crest-61*pull)-2.2*cos(3*a))
    const gather=g((y-tie-62)/54)
    return 1.25*bell+wrinkled*(ridge*3.37+vertical*2.07)+strain*(2.53*tuck-.826)+2.294*gather*cos(23*a+.021*y)
        +g((abs(a)-1.267)/.462,(y-crest+135)/103)*(1.976*sin(12*a+sin(.064*y))-.86*cos(17*a-.044*y))
 }
 function panel(a,y,layer=0){
   const [w,front,back,axis]=matter(y)
   const ripple=crease(a,y)+layer
   // Give the close-set shoulders room at the bottom of the armhole.
   const hollow=woman?(chief?35:45)*g((abs(a)-PI/2)/.692,(y-(chief?1151:1164))/105):0
   const x=sin(a)*(w+ripple-hollow)
   const z=axis+cos(a)*((cos(a)>=0?front:back)+ripple)
   return [x,y,z]
 }
 const front=(x,y,layer=0)=>panel(Math.asin(clamp(x/matter(y)[0],-.998,.998)),y,layer)[2]
 const seamA=woman?.447:.491
 const {edge,around}=pattern(shape,who,bodice[who][0][0],bodice[who].at(-1)[0],panel,(a,y)=>{
    const s=a/TAU+.5,seam=a-seamA
    const fold=ease(tie-11,tie+41,y)*ease(crest+51,crest-13,y)
    const overlap=fold*(1.83*ease(-.012,.017,-seam)-1.12*g((seam-.025)/.019))
    const ao=1-.229*g((y-tie-15)/17)-.323*g(seam/.024)*fold-.127*ease(crest+3,crest+71,y)
    const shade=ao-.321*g((abs(a)-1.354)/.466,(y-crest+73)/116)-.116*g((abs(a)-PI)/.034)
    return [...panel(a,y,overlap),tint(cotton,shade),s*8.5,y/120]
 })
 const stitch=[],turn=[],ridge=[]
 for(let i=0;i<=64;i++){
   const u=1-(1-i/64)**1.57,y=mix(tie,bodice[who].at(-1)[0]-3,u)
   const r=seamA*(1-.904*ease(.834,.993,u))
   stitch.push([...panel(r,y,2.401),.72])
   turn.push([...panel(r-.038,y,1.84),.64])
   ridge.push([...panel(r+.003,y,1.342),1.772,1.067])
 }
 shape.stroke(ridge,tint(cotton,.699),7,129)
 shape.stroke(stitch,tint(flax,.851),6,123)
 shape.stroke(turn,tint(cotton,1.118),6,123)
 const rear=t=>panel(PI,mix(tie,crest+22,t),.63)
 const pleat=Array.from({length:51},(_,i)=>[...rear(i/50),1.197,.694])
 shape.stroke(pleat,tint(cotton,.802),5,67)
 for(const s of [-1,1]){
    const n=chief?3:4
    for(let i=0;i<n;i++){
       const y=mix(first,tie+65,i/(n-1))
       const x=s*min(68,matter(y)[0]*.38),z=front(x,y)
       const tilt=Math.atan2(front(x-3,y)-front(x+3,y),6)
       const r=chief?9:10.8
       const orientation=[-.03,tilt,.04]
       shape.egg(x,y-1,z+2,r*1.22,r*1.19,3,tint(flax,.51),orientation)
       shape.egg(x+sin(tilt)*4,y,z+4.6,r,r,4.21,cotton,orientation)
       shape.egg(x+sin(tilt)*7,y,z+7.18,r*.759,r*.759,2,tint(flax,.828),orientation)
       for(const k of [-1,1])shape.egg(x+sin(tilt)*9+k*2.191,y,z+9.198-tilt*k*2,1.18,1.29,.438,tint(flax,.41),orientation,8,5)
       shape.stroke([[x+sin(tilt)*9-2,y,z+9.36+tilt*2,.51],[x+sin(tilt)*9,y,z+9.92,.54],[x+sin(tilt)*9+2,y,z+9.36-tilt*2,.51]],cotton,6,5)
    }
 }
 suit(spineAt)
 collarStand(shape,suit,woman?-62:52,crest,collar,neckR,head,colour,cotton,flax,who)

 const apron=(a,t,offset=0)=>{
   const y=mix(apronEdge,tie+17,t)+2.67*cos(6*a+sin(3*a))*(1-t)
   const [w,front,back,axis]=matter(y)
   const pleat=sin(8*a+.92*cos(y*.014+a)+.4*who)
   const wave=cos(16*a+.93*sin(4*a-3.1*t)-1.91*t)
   const tension=cos(14*t-3.68*abs(a)+.6*sin(a*3-.8))
   const pull=g((abs(a)-1.037)/.63,(t-.668)/.278)
   const ripple=crease(a,y)*(.86+t)+(1-t)*(6.61*pleat+wave*3.46)
       +3.87*tension*pull+2.674*wave*g((t-.863)/.143)+1.68*g((t-.021)/.011)
   const bias=(1-t)*(apprentice?33:16)
   const x=(w+7.84+bias+ripple+offset)*sin(a)
   const z=axis+cos(a)*((cos(a)>0?front:back)+8.2+bias+ripple+offset)
   return [x,y,z]
 }
 shape.patch(104,53,(u,t)=>{
    const a=mix(-2.942,2.942,u)
    const hemShadow=g((t-.039)/.015),hollow=cos(16*a+.93*sin(4*a-3.1*t)-1.91*t)
    const ao=.982-.179*hemShadow-(.135-.069*hollow)*ease(.827,.949,t)+.034*hollow*(1-t)
    return [...apron(a,t),tint(flax,ao),u*9.11,t*(tie-apronEdge+17)/120]
 })
 const creaseLine=Array.from({length:42},(_,i)=>[...apron(mix(-2.942,2.942,i/41),.011,1),1.14])
 shape.stroke(creaseLine,tint(cotton,.91),6,88)
 for(const s of [-1,1]){
    const path=Array.from({length:14},(_,i)=>[...apron(s*2.942,i/13),2])
    shape.stroke(path,flax,7,17)
 }
 // Draw the folded waistband tight and knot the strings at the back.
 shape.patch(68,11,(u,t)=>{
   const a=TAU*u,tieY=tie+48*(t-.5)+sin(a*2)*2.94
   const p=panel(a,tieY,14.3+sin(PI*t)*2.3+sin(TAU*t)*1.7)
   return [...p,tint(flax,.912+.076*sin(PI*t)-.106*g((t-.93)/.046)),u*9,t*.432]
 },false,true)
 const back=apron(PI,.943)
 shape.egg(4,tie,back[2]-11.8,18.2,19.5,15.4,cotton,[.16,.77,-.36])
 for(const s of [-1,1]){
   const point=(x,y,z,r,d)=>[s*x,tie+y,back[2]+z,r,d]
   shape.stroke([point(0,1,-7,7,4),point(39,13,-22,11,4),point(59,6,-19,14,4),point(43,-7,-21,11,4),point(4,2,-9,6,4)],tint(cotton,.911))
   shape.stroke([point(4,0,-5,7,4),point(22,-35,-13,12,3.5),point(36,-94,-26,13,3.4),point(31,-131-s*26,-28,11,2.34)],flax)
 }
 suit(spineAt)
 if(chief){
    for(const s of [-1,1]){
       const path=[[0,1317,-133,18],[s*65,1319,-94,28],[s*75,1304,-9,23],[s*58,1274,35,19],[s*16,1259,67,17]]
       shape.stroke(path,flax,14,24)
       shape.stroke([[s*5,1250,74,13],[s*28,1234,79,13],[s*41,1204,84,15],[s*36,1181,93,6]],flax)
    }
    shape.egg(0,1253,73,27,22,19,cotton)
    suit(spineAt)
 }
 for(const s of [-1,1]){
   const id=sideOf(s),hip=pts[id+'UpLeg'],knee=pts[id+'Leg'],sole=pts[id+'Foot']
   const bottom=hem+(chief?73:woman?91:78)
   const legTop=hip.y+44
   const pale=pigment(apprentice?0x888181:chief?0xb3abad:0xa19c9d)
   const checks=apprentice?30:chief?34:woman?32:38
   // Keep a continuous surface down to the heel. Reserve the negative
   // side of U for the checked fabric to keep a single skinned draw.
   shape.patch(34,chief?32:65,(u,v)=>{
      const a=TAU*u,y=mix(bottom,legTop,v)
      const l=clamp((y-bottom)/(knee.y-bottom)),b=clamp((y-knee.y)/(legTop-knee.y))
      const bundle=g((y-bottom-39)/41)
      const seam=g((cos(a))/.09)
      const offset=sin(.097*y+2.137*a)*(1.05+2.84*bundle)+cos(a*5+.043*y)*.978+seam*1.211
      const r=(apprentice?39:chief?47:woman?49:64)+18*b+offset+5.27*g((y-bottom-19)/9)
      const x=mix(mix(sole.x,knee.x,l),hip.x,b),d=mix(mix(sole.z,knee.z,l),hip.z,b)
      const shade=1-.553*ease(apronEdge-181,apronEdge,y)-.17*seam
      return [x+r*sin(a),y,d+r*cos(a)*1.141,tint(pale,shade),-1-u*checks/12,(y-bottom)/(chief?108:120)]
   },false,true)
   suit((x,y,z)=>[id+'Leg',id+'UpLeg',ease(knee.y-49,knee.y+51,y)])
   const X=sole.x,Y=hem,Z=sole.z
   const l=chief?.816:woman?.922:1
   const rot=[.013,.139*s,0]
   shape.egg(X,Y+71*l,Z,58*l,71*l,69*l,boot,rot,31,19)
   shape.egg(X+s*11,Y+46*l,Z+72*l,69*l,43*l,119*l,boot,rot,36,22)
   shape.egg(X+s*10,Y+16*l,Z+59*l,71*l,15.4*l,141*l,black,rot,35,10)
   shape.egg(X,Y+13*l,Z-13*l,61*l,12.9*l,63*l,black,rot,19,9)
   for(let j=0;j<4;j++){
      const y=Y+l*(111-j*7),z=Z+l*(34+j*13)
      shape.stroke([[X-37*l,y-11,z,3],[X,y,z+4,3.3],[X+38*l,y-9,z,3]],tint(boot,.52),5,6)
   }
   suit(id+'Foot')
 }

 for(const s of [-1,1]){
    const id=sideOf(s),arm=pts[id+'Arm'],elbow=pts[id+'ForeArm'],palm=pts[id+'Hand']
    const L=elbow.distanceTo(arm),R=palm.distanceTo(elbow)
    const shoulder=apprentice?50:chief?68:woman?57:78
    const widest=apprentice?44.7:chief?61:woman?52:71
    const wrist=woman?35:apprentice?41:49
    const sleeve=profile([[-.286,.13],[-.259,shoulder*.488],[-.213,shoulder*.728],[-.105,shoulder*.942],[.12,shoulder],[.549,widest],
         [.824,widest*.927],[1,widest*.94],[1.21,widest*1.048],[1.471,widest*.928],[1.732,wrist],[2,wrist*.638]])
    const upper=elbow.clone().sub(arm).normalize(),lower=palm.clone().sub(elbow).normalize()
    const start=(apprentice?2.417:2.031)*shoulder/L,end=2-(woman?64:86)/R
    function pointAt(t,a,another){
       const along=upper.clone().lerp(lower,ease(.696,1.312,t)).normalize()
       const normal=V(0,0,1)
       const across=V().crossVectors(normal,along).normalize()
       const tangent=V().crossVectors(along,across)
       const x=sin(a),z=cos(a)
       const into=sin(3*a-.023*t*(L+R))
       const fold=1.671*g((t-1)/.634)*cos(t*49.1+.711*sin(3*a+.44*t)+2.43*z)
       const pleat=cos(11*a+3.91*t)*g((t-.088)/.147)
       const ripple=sin(33.41*t+2.996*x+.472*sin(7*a))*g((t-.912)/.46)
       const r=another??(sleeve(t)[0]+ease(-.27,-.13,t)*(1.982*into+fold-.937*pleat+1.633*ripple+1.372*g((t-.107)/.027)))
       const center=arm.clone().addScaledVector(upper,L*min(1,t)).addScaledVector(lower,R*max(t-1,0))
       const p=center.addScaledVector(across,x*r).addScaledVector(tangent,z*r)
       return p.toArray()
    }
    const at=shape.p.length/3
    const rings=23
    shape.patch(around,rings,(u,t)=>{
       const a=TAU*u
       const p=crown(edge,s,arm,upper,shoulder,L*start,a,t,pointAt(start,a))
       const under=.493*g((1+s*sin(a))/.511)*g((t-.169)/.588)
       const seam=.392*g((t-.031)/.044)+.076*g((t-.114)/.051)
       const gather=sin(12*a+.894*t+1.79*sin(a*3))
       const shade=1-under-.67*seam+.114*g((t-.204)/.229)*gather
       return [...p,tint(cotton,shade),u*3.13,(start+(t-1)*.397)*(L+R)/240]
    },true,true)
    let j=0
    suit((x,y,z)=>{
       const row=Math.floor(j++/(around+1))
       const [a,b,f]=spineAt(x,y,z)
       // Spread torsion gradually, keeping the entire first row welded.
       const v=ease(0,.983,row/rings)
       const head=(1-v)*(1-v)
       return [a,b,f*head,id+'Sleeve',2*v*(1-v),id+'Arm',v*v]
    })
    const last=shape.p.length/3
    shape.patch(around,74,(u,v)=>{
       const t=mix(start,end,v),a=TAU*u
       const along=upper.clone().lerp(lower,ease(.696,1.312,t)).normalize()
       clothFit.sleeve(shape.p.length/3,t,a,L,R,along,start)
       const creases=.073*g((t-1)/.381)*(.5-.5*cos(33.41*t+2.996*sin(a)+.472*sin(7*a)))
       const c=tint(cotton,1-.196*g((t-.079)/.021)-.16*ease(1.583,1.837,t)-creases)
       return [...pointAt(t,a),c,u*3.13,t*(L+R)/240]
    },true,true)
    suit((x,y,z)=>{
       const p=V(x,y,z).sub(elbow)
       const u=p.dot(upper.clone().add(lower).normalize())
       return [id+'Arm',id+'ForeArm',ease(-64,69,u)]
    })
    for(let j=0;j<=around;j++)shape.seams.push(at+rings*(around+1)+j,last+j)
    if(!woman){
       const rolls=[[-112,48,.691],[-111,56,.873],[-108,60,.97],[-102,61,.931],[-99,61.3,.991],
         [-88,61,1],[-56,58.7,.987],[-39,57,.934],[-37,56.7,.846],[-34,57,.923],[-30,56,.974],
         [-28,52,.891],[-30,47,.694],[-39,45,.463],[-64,41,.187],[-83,31,.119],[-85,2,.094],[-93,2,.121],[-96,42,.463],[-112,48,.71]]
       for(let j=0;j<rolls.length-1;j++){
          shape.patch(31,1,(u,v)=>{
             const [along,r,gain]=rolls[j+Math.round(v)]
             const roll=(apprentice?.882:1)*r+.968*cos(3*TAU*u+along*.038)+.671*sin(7*TAU*u+.011*along)
             return [...pointAt(2+along/R,TAU*u,roll),tint(cotton,gain),u*3.08,along/120]
          },true,true)
       }
       // Bind the inside of each turned cuff all the way round.
       // The sculpted wrist continues into this lining.
       for(const [h,radius,tone] of [[-98,61.58,.72],[-36,57.48,.784]]){
          const stitch=[]
          for(let j=0;j<=40;j++){
             const a=TAU*j/40
             const roll=(apprentice?.882:1)*radius+.968*cos(3*a+h*.038)+.671*sin(7*a+.011*h)
             stitch.push([...pointAt(2+h/R,a,roll),.633])
          }
          shape.stroke(stitch,tint(flax,tone),5,72)
       }
       suit(id+'ForeArm')
    }
 }
 const geometry=shape.geometry()
 clothFit.bind(geometry)
 geometry.scale(.001,.001,.001)
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
 const cloth=uniform(m)
 const suitMesh=new T.SkinnedMesh(geometry,cloth)
 suitMesh.name=design.name+' · veste'
 suitMesh.castShadow=suitMesh.receiveShadow=true
 root.add(suitMesh)
 root.updateWorldMatrix(true,true)
 suitMesh.bind(new T.Skeleton(list))
 suitMesh.boundingSphere=new T.Sphere(V(0,.997,.061),1.274)
 const face=portrait(m,who,chefDetail(who))
 const sizes=[1.12,1.013,1.078,1.211]
 const chin=[1545,1341,1551,1309][who]
 face.root.position.set(0,chin*.001,(head.z+[3,1,-3,13][who])*.001)
 face.root.scale.multiplyScalar(sizes[who])
 root.add(face.root)
 joints.Head.attach(face.root)
 const shift=who*1.39
 function play(time,p,expression,signal){
    const target={x:.066*sin(2.094*time+shift),y:[-.239,-.171,-.111,-.124][who],surprise:0,focus:who===2?.03:.061}
    const beat=sin(time*1.73+shift)
    // Change fixation in a brief sweep, with a long hold on the work.
    // The shift into the rat's eyeline precedes the turn of the head.
    const cycle=(time+3.631*who)%7.936
    const sweep=(a,b)=>ease(a,a+.122,cycle)*(1-ease(b,b+.189,cycle))
    const aside=sweep(.59,1.275)+.723*sweep(4.06,4.739)
    if(!p)Object.assign(target,expression)
    const study=expression?.work??.65
    const attention=study*(1-aside)
    const mark=expression?.ingredient
    let interest=0
    if(mark){
       const aim=face.root.worldToLocal(V().copy(mark))
       const depth=max(232,aim.z-78)
       target.x=mix(target.x,clamp(.918*aim.x/depth,-.389,.389),attention)
       target.y=mix(target.y,clamp(.772*(aim.y-design.eye[1])/depth,-.31,.202),attention)
       target.focus=mix(target.focus,clamp(design.eye[0]/depth,.058,.217),attention)
    }
    if(p){
       const pos=face.root.worldToLocal(V().copy(p).add(V(0,.115,0)))
       const weight=ease(1641,637,pos.length())*ease(141,451,pos.z)*(1-attention*.684)
       interest=weight
       const q=max(331,pos.z)
       target.x=mix(target.x,clamp(pos.x/q,-.374,.374),weight)
       target.y=mix(target.y,clamp((pos.y-design.eye[1])/q,woman?-.214:-.261,.22),weight)
       target.focus+=.046*weight
       target.surprise=(chief?.316:.711)*weight
    }
    target.talk=expression?.talk??(who===3?.132*ease(.78,1,beat):who===2?.121*ease(.873,1,beat):who===1?.067*(1+beat):.108)
    const cue=p?Object.assign(target,expression):target
    cue.x+=aside*(who===1?-.168:who===2?-.249:.18)*(1-interest)*study
    cue.study=attention*(1-.76*interest)*(1-(signal?.interest||0))*(.832+.092*sin(time*2.44+shift))
    face.emote(time,glance(cue,signal))
 }
 return {face,play,root,joints}
}
