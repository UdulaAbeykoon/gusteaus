import * as T from 'three'
import {lathe,half,tau} from '../house/workshop.js'
import {griddles} from './stations.js'
import {rack,heatHalo} from './braise.js'
import {ignition} from './suzette.js'
import {flambé} from './crepes.js'
import {ringAt} from './flames.js'
import {steamMist} from './haze.js'
import {dessertPlate,onChina,toppings} from './dessert.js'
import {pancake} from './pate.js'
import {clamp,ease,mix} from '../../run.js'
import {panStroke,baseOfCake,stemTurn,handleCentre,ladleHome,turnerHome,plateHome,bowlAxis,turnerAxis} from './crepeMotion.js'
import {topY,recipes,foldTime} from './crepes.js'
import {relativeTo} from './serviceFloor.js'
const {PI,sin,cos,max,min,abs,sqrt,pow}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),UP=V(0,1,0)

// Shallow blue-steel lining and a heavy rolled copper outer wall.
// Round the inside corner toward the batter just above the flat bottom.
function skillet(k){
 const {put,m,ring,orb,edge,shade,bar}=k
 const copper=lathe([[0,0],[.104,0],[.133,.002],[.15,.009],[.16,.018],[.167,.033],
    [.17,.037],[.171,.039],[.17,.041],[.166,.041],[.161,.036],[.154,.017],[.143,.011],[0,.011]],89)
 put(copper,0xca7945,0,0,0,1,1,1,m.copper)
 ring(0xffdf98,0,.0393,0,.169,.169,m.gold,undefined,0)
 ring(0xe49356,0,.031,0,.166,.166,m.copper,undefined,0)
 const liner=lathe([[.169,.0418],[.164,.0414],[.162,.039],[.156,.026],[.151,.02],
   [.147,.016],[.142,.0129],[.137,topY],[0,topY]],86)
 put(liner,0x554441,0,0,0,1,1,1,m.coal)
 ring(0xd7b59d,0,.041,0,.166,.166,m.inox,undefined,0)
 const at=(x,u,v)=>V(x,u,-v).applyQuaternion(stemTurn).add(V(0,.003,0)).toArray()
 edge(0x8d5536,...at(0,-.004,.191),.038,.011,.083,m.copper,stemTurn)
 edge(0x65472e,...at(0,0,.247),.024,.016,.123,m.inox,stemTurn)
 edge(0xd9ae69,...at(0,0,.301),.029,.027,.048,m.gold,stemTurn)
 edge(0x753119,...handleCentre.toArray(),.026,.029,.216,m.cherry,stemTurn)
 edge(0xa34e26,...at(.001,.0123,.412),.015,.004,.207,m.cherry,stemTurn)
 for(let i=0;i<3;i++)orb(0xe8c681,...at(.0124,0,.341+i*.066),.002,.0036,.0036,m.gold,stemTurn)
 for(let i of [-1,1]){
    orb(0xa56235,...at(i*.016,-.006,.163),.009,.012,.011,m.copper,stemTurn)
    orb(0xf7ae77,...at(i*.016,-.006,.156),.007,.006,.003,m.inox,stemTurn)
 }
 ring(0xdabc83,...at(0,0,.526),.011,.017,m.gold,[half,.276,0,'YXZ'],2)
}
// Two separate local frames keep the copper bowl level as the long
// handle pivots in the palm. Both silhouettes meet at the same ferrule.
function cup(k){
 const {m,ring,put}=k
 const bowl=lathe([[0,-.032],[.023,-.031],[.039,-.026],[.049,-.016],[.054,.0],[.055,.004],
     [.053,.006],[.051,.003],[.048,-.011],[.035,-.024],[.02,-.028],[0,-.029]],36)
 put(bowl,0xed9251,0,0,0,1,1,1,m.copper)
 ring(0xffcc73,0,.005,0,.054,.054,m.gold,undefined,0)
}
function shaft(k){
 const {m,drum,ring,bowl,orb}=k
 drum(0xdec9a9,0,.108,0,.00416,.216,m.inox)
 bowl(0x893f20,0,.269,0,.0109,.154,m.cherry)
 for(const y of [.008,.19,.199,.344])drum(0xf0c277,0,y,0,.0113,.006,m.gold)
}
function palette(k){
 const {m,edge,orb,bar}=k
 edge(0xe6ddd4,0,0,-.068,.048,.0027,.134,m.inox)
 edge(0xe6ddd4,0,0,-.138,.023,.0033,.045,m.inox)
 bar(0xe6ddd4,[0,0,-.15],[0,.026,-.219],.0043,m.inox)
 edge(0xb5804e,0,.025,-.232,.027,.023,.051,m.gold)
 edge(0x61351e,0,.025,-.323,.026,.029,.15,m.cherry)
 for(let i=0;i<3;i++)orb(0xffdd86,0,.039,-.272-i*.05,.003,.002,.003,m.gold)
}
function support(k){
 const {m,shade,plate,edge,drum,ring}=k
 const y=-.021
 const {x,z}=ladleHome
 plate(x,y,z,.087,1)
 edge(0xffefd2,turnerHome.x+.059,y+.01,turnerHome.z+.018,.244,.021,.071,m.china,[0,-.026,0])
 for(const s of [-1,1])edge(0xe0ae79,turnerHome.x+.059,y+.021,turnerHome.z+.018+s*.031,.244,.002,.002,m.gold,[0,-.026,0])
}

function utensilRack(root,m,build){
 const ladle=build(root,m,'Petite louche',cup)
 const wood=build(root,m,'Manche de louche',shaft)
 const spade=build(root,m,'Spatule',palette)
 const tint=m.light(new T.MeshStandardMaterial({color:0xffcd7b,roughness:.224}),'actor')
 const flow=new T.Mesh(new T.CylinderGeometry(1,.686,1,15,10),tint)
 const pool=new T.Mesh(new T.SphereGeometry(1,31,11),tint)
 const below=V(),cap=V(),drop=V(),axis=V()
 root.add(flow,pool)
 build(root,m,'Repose-cuillère',support)
 return (act,offset,recipe)=>{
    const f=act?.cream,p=act?.foldTool
    if(p){spade.position.copy(p.point).sub(offset);spade.quaternion.copy(p.q)}
    else{spade.position.copy(turnerHome);spade.quaternion.copy(turnerAxis)}
    const scale=f?.scale??1
    pool.visible=!!f&&f.t<.762
    flow.visible=!!f&&f.flow>.005
    if(f){
       cap.copy(f.cap).sub(offset)
       axis.copy(f.axis)
       ladle.position.copy(f.position).sub(offset)
       ladle.quaternion.copy(f.swivel)
       tint.color.setHex(f.glaze?recipe.sauce:0xffe0a1)
       const level=(1-ease(.204,.736,f.t))**.389
       pool.position.copy(ladle.position)
       pool.position.y-=scale*(.028-.024*level)
       pool.position.x-=scale*.007*f.turn
       pool.scale.set(.051*scale*level,.0034*scale*level,.051*scale*level)
       if(flow.visible){
          const lip=drop.copy(f.spout).sub(offset)
          below.set(lip.x*.687,f.glaze?.034:.014,lip.z*.413)
          const radius=(f.glaze?.00461:.0088)*sqrt(f.flow)
          flow.scale.set(radius,lip.distanceTo(below),radius)
          flow.position.copy(lip).lerp(below,.5)
          flow.quaternion.setFromUnitVectors(UP,drop.sub(below).normalize())
       }
    }else{
       ladle.position.copy(ladleHome);ladle.quaternion.identity()
       cap.set(.053,0,0).add(ladleHome)
       axis.copy(bowlAxis)
    }
    ladle.scale.setScalar(scale)
    wood.position.copy(cap)
    wood.quaternion.setFromUnitVectors(UP,axis)
 }
}
const staticPan=pan=>({pos:V(),q:new T.Quaternion(),sear:pan.brown,fill:pan.mix,flip:pan.turned?1:0,rim:pan.rim?1:0,fold:pan.folded?1:0,slide:pan.rim?.066:0})
export function crepeStoves(parent,m,build){
 const stoves=griddles.map(site=>{
    const root=new T.Group()
    root.name='Crêperie'
    root.position.set(site.x,site.y,site.z);parent.add(root)
    build(root,m,'Gril',rack)
    const pan=build(root,m,'Crêpière',skillet)
    const flame=heatHalo(root,m),ring=ringAt(site.x,site.z).i
    const flare=ignition(root)
    const steam=steamMist(root,0,.039,0,.684)
    const tools=utensilRack(root,m,build)
    const plate=build(root,m,'Assiette en attente',dessertPlate)
    plate.position.copy(plateHome)
    const group=new T.Group()
    group.name='Crêpe';root.add(group)
    const crepe=pancake(group,m)
    const finish=toppings(group,m,build)
    const offset=V(),at=V(),point=V(),turn=new T.Quaternion()
    return (r,act)=>{
       const {cooking:c,clock:t,chef:q}=r
       const active=c.active===site
       const state=active?c.state:''
       const batch=c.skillets[site.i]
       const stroke=active&&act?.skillet?act.skillet:staticPan(batch)
       const place=relativeTo(q,site)
       offset.set(place.x,site.y,place.z)
       tools(active?act:null,offset,recipes[c.flavour])
       plate.visible=state!=='finishCrepe'&&state!=='release'
       pan.position.copy(stroke.pos)
       pan.quaternion.copy(stroke.q)
       const glazing=state==='glaze'
       const light=state==='flambe'
       flare(light?c.age:-1,c.tip,pan)
       if(light)m.brandy.value.set(site.x+pan.position.x-.043*c.tip,site.y+.149+pan.position.y,site.z+pan.position.z,flambé(c.age))
       const sauce=glazing?ease(.206,1.429,c.age):batch.folded?1:0
       const food=batch.dish
       const {power,kick,warmth}=r.broth.heat.rings[ring]
       const lightLevel=(power+.471*kick)*(active?.93:food?.221:.104)
       m.rangeGlow.value[ring]=lightLevel
       flame(lightLevel,pan)
       steam(t,warmth*(food?(glazing?.347:light?.044:.233)*(1-.876*(stroke.air||0)):.063))
       group.visible=!!food&&stroke.fill>.006&&!(stroke.plate>=1)
       if(!group.visible)return
       // Carry the mesh independently during the throw, then settle onto
       // the moving pan. The plate takes its weight only after transfer.
       stroke.angle=c.swirl
       group.position.set((stroke.slide||0)*batch.side,baseOfCake,0)
       group.position.applyQuaternion(pan.quaternion).add(pan.position)
       group.quaternion.copy(pan.quaternion)
       if(stroke.flying){
          group.position.copy(stroke.flying)
          group.quaternion.identity()
       }
       if(stroke.plate>0){
          const mix=stroke.plate
          at.copy(act.bowl.pos).sub(offset);at.y+=onChina
          // Slide across the inclined steel and roll over its lip.
          // The receiving plate takes the leading edge first.
          const along=clamp(mix/.618)
          const drop=ease(.439,.988,mix)
          point.set(.169*along,baseOfCake+.035*ease(.557,.975,along),-.016*along)
          group.position.copy(point).applyQuaternion(pan.quaternion).add(pan.position).lerp(at,drop)
          group.quaternion.slerp(turn.identity(),ease(.432,.941,mix))
          stroke.droop=.457*sin(PI*drop)
       }
       crepe.update(stroke,sauce)
       finish(sauce>0?food:null,sauce)
    }
 })
 return (r,act)=>{
    m.brandy.value.w=0
    for(const stove of stoves)stove(r,act)
 }
}
