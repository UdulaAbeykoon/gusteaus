import {decoration,saucier} from './dressage.js'
import * as T from 'three'
import {clamp,ease,mix} from '../../run.js'
import {base} from '../house/layout.js'
import {workshop,lathe,grid,tau,half} from '../house/workshop.js'
import {isCrepe} from './crepes.js'
import {platedCrepe} from './dessert.js'
import {crepeStoves} from './crepiere.js'
import {isConfit} from './ratatouille.js'
import {cocotte,confitStoves,palette,basteStream} from './braise.js'
import {tastingSoup} from './cuilleree.js'
import {brothColor} from './stock.js'
import {soupKitchen,portion} from './liquid.js'
import {agaric} from './agaric.js'
import {freshCut,produce} from './market.js'
import {flavours,mushroom,block,slices,beat,passBell,garnish} from './stations.js'
import {sliceAt,score} from './workMotion.js'
const {PI,abs,sin,cos,min,max,sqrt,pow}=Math
const V=(x,y,z)=>new T.Vector3(x,y,z)
const up=V(0,1,0)
function build(parent,m,name,shape){
 const k=workshop(parent,m,name)
 k.group.position.y=0;shape(k);k.close()
 k.group.traverse(o=>o.userData.architecture=false)
 return k.group
}
const porcelain=[[0,.004],[.033,.003],[.037,0],[.046,0],[.049,.005],[.066,.011],[.08,.02],[.089,.034],[.097,.056],[.1,.076],[.104,.081],[.107,.084],[.106,.087],[.102,.089],[.099,.087],[.095,.081],[.091,.054],[.082,.034],[.066,.018],[.043,.012],[0,.011]]
function servingPiece(k){
 const {put,ring,m}=k
 put(lathe(porcelain,52),0xffedd9,0,0,0,1,1,1,m.china)
 ring(0xdbab51,0,.088,0,.103,.103,m.gold,undefined,0)
 ring(0x225554,0,.076,0,.101,.101,m.china)
 ring(0x224d56,0,.033,0,.089,.089,m.china,undefined,0)
}
function bouillon(k){
 const {m,oval,bar,pillow}=k
 // Small toasted croutons and chive tips. Keep the centre open for
 // the garnish the player chose. The velouté shows between the pieces.
 for(let i=0;i<42;i++){
    const a=i*2.399,r=.066+.014*sin(i*3.683)+.006*cos(4*a)
    const x=r*cos(a),z=r*sin(a),t=.71+.29*sin(5.26*i)
    if(i%7===2){
       const turn=a*1.583
       pillow(i%2?0xb66521:0xd38236,x,.00114,z,t*.0081,.0049,t*.0071,m.china,[.119,turn,.207])
       pillow(i%2?0xf3b957:0xffca74,x,.00241,z,t*.0073,.0028,t*.0062,m.silk,[.119,turn,.207])
       for(let j=0;j<8;j++){
          const u=j*2.399,r=t*.00246*sqrt(j/7)
          const X=cos(u)*r,Z=sin(u)*r
          oval(j%3?0xc57b2a:0xffda8a,x+X,.00373+.204*(X*cos(turn)-Z*sin(turn))-.106*Z,z+Z,.00051,.00021,.00047,m.silk)
       }
       continue
    }
    if(i%3===0)bar(i%2?0x6b8d2f:0x49712f,[x,.00037,z],[x+.006*cos(a),.0009,z+.006*sin(a)],.00085,m.china)
    else oval(i%2?0xf5cf64:0xa45519,x,.00012,z,t*.0021,.00076,t*.00149,m.water,[0,1.617*a,0])
 }
}
const swirl=grid(186,12,(u,v)=>{
 const a=10.673*u-.228,w=-tau*v
 const r=.003+.060*u+.0034*sin(2.6*a)
 const b=.00341*pow(max(0,sin(PI*pow(u,.889))),.369)*(.93+.236*sin(3.28*a)+.122*sin(4.5*a))
 const s=r+b*cos(w)
 return [cos(a)*s,.00022+b*.498*sin(w),sin(a)*s]
})
function finish(k,id){
 const {m,bar,oval,put}=k
 if(id===1){
    put(swirl,0xffedde,0,.00062,0,1,1,1,m.china)
    for(let i=0;i<8;i++){
       const a=-1.833+.166*i,r=.064-.002*i+.001*sin(4*i)
       oval(0xffeac7,cos(a)*r,.00023,sin(a)*r,.00085+i*.000219,.00068,.0014+i*.00025,m.water,[0,-a,0])
    }
    return
 }
 for(let i=0;i<43;i++){
    const a=i*2.399,r=.005+.058*sqrt(i/43)
    const x=r*cos(a),z=r*sin(a),y=.00061+(i%3)*.00017
    if(!id)bar(i%2?0x688e28:0x294d17,[x,y,z],[x+.009*cos(3*a),y+.001,z+.006*sin(3*a)],.00127,m.china)
    else if(id===2)oval(i%2?0x3d2016:0x795838,x,y,z,.00137,.00109,.00138,m.wood)
    else bar(i%2?0xf9cd24:0xffea7f,[x,y,z],[x+.009*cos(3*a),y+.00071,z+.014*sin(3*a)],.00118,m.china)
 }
}
export function tableware(parent,m){
 const bowl=new T.Group();parent.add(bowl);bowl.name='Service'
 const china=build(bowl,m,'Porcelaine de service',servingPiece)
 const dessert=platedCrepe(bowl,m,build)
 const confit=cocotte(bowl,m,build)
 confit.pan.visible=false
 const soup=build(bowl,m,'Velouté maison',bouillon)
 const liquid=portion(soup,m)
 // Put the garnish on the liquid surface but leave the disk's profile
 // in bowl space so it keeps contact with the inside of the rim.
 const topping=new T.Group()
 for(const item of soup.children.slice(0,-1))topping.add(item)
 soup.add(topping)
 // The sautéed caps sit off centre, leaving the spiral of cream
 // and the path of the diner's spoon clear.
 const seared=new T.InstancedMesh(agaric(2,3),freshCut(m),3)
 seared.name='Champignons poêlés'
 for(let i=0;i<3;i++){
    const item=new T.Object3D()
    const a=.519+.593*i
    item.position.set(.059*cos(a),.00057-.00018*i,.057*sin(a))
    item.rotation.set(.114-.073*i,-a+.251*i,half+.083*sin(2.22*i),'YZX')
    item.scale.set(.241,.389+i*.015,.393)
    item.updateMatrix()
    seared.setMatrixAt(i,item.matrix)
    seared.setColorAt(i,new T.Color([0xf3b054,0xe5a454,0xffcf8b][i]))
 }
 topping.add(seared)
 const garnishings=garnish.map((name,i)=>build(topping,m,name,k=>finish(k,i)))
 const decorate=decoration(topping,m)
 const dish={bowl,soup,confit,dessert,fill:0,
   wake(spoon){
      if(dessert.plate.visible){
         const local=bowl.worldToLocal(spoon.getWorldPosition(V()))
         if(local.y<.063&&Math.hypot(local.x,local.z)<.081)dessert.taste()
      }else if(confit.pan.visible){
         const local=bowl.worldToLocal(spoon.getWorldPosition(V()))
         if(local.y<.076&&Math.hypot(local.x,local.z)<.053)confit.taste()
      }else decorate.wake(liquid.wake(spoon))
   },
   set(meal,id,scale=1,empty=false){
    const layered=isConfit(meal)
    const crêpe=isCrepe(meal)||empty
    china.visible=!layered&&!crêpe;confit.pan.visible=layered
    soup.visible=!!meal&&!layered&&!crêpe
    dessert.set(meal,empty)
    dish.fill=meal?scale:0
    if(!meal||crêpe)return
    if(layered){confit.set(meal,id);return}
    decorate(meal.art)
    for(let i=0;i<garnishings.length;i++)garnishings[i].visible=id===i&&!meal.art
    seared.visible=!!meal.types?.includes(mushroom)
    topping.position.y=liquid.fill(meal,scale)
    topping.visible=scale>.175
    topping.scale.setScalar(ease(.175,.964,scale))
 }}
 return dish
}
function serviceBell(group,m){
 const {x,y,z}=passBell
 const base=build(group,m,'Clochette de table',k=>{
    k.shade(0,0,0,.221)
    k.bowl(0x743618,0,.012,0,.073,.024,m.cherry)
    k.ring(0xd09733,0,.02,0,.071,.071,m.gold)
    k.put(lathe([[0,.021],[.066,.021],[.068,.028],[.062,.032],[.059,.052],[.049,.069],[.032,.079],[.009,.083],[0,.083]],42),0xffc163,0,0,0,1,1,1,m.gold)
    k.ring(0xe9ba63,0,.031,0,.064,.064,m.gold)
 })
 base.position.set(passBell.bellX,y,passBell.bellZ)
 const cap=build(base,m,'Timbre',k=>{
    k.drum(0x77432a,0,.089,0,.006,.032,m.gold)
    k.bowl(0xecd5a5,0,.105,0,.023,.009,m.gold)
 })
 return t=>{cap.position.y=t<0?0:-.012*sin(t*21)*Math.exp(-t*11)}
}

function roundlets(group,m,mat,num){
 const objects=[]
 const shadow=m.soft.clone()
 shadow.color.setHex(0x220709);shadow.opacity=.72
 const oval=new T.PlaneGeometry(.113,.107)
 for(let j=0;j<num;j++){
   const mesh=new T.Mesh(produce(0,0),mat)
   mesh.castShadow=mesh.receiveShadow=true;mesh.name='Rondelle '+(j+1)
   const diffuse=new T.Mesh(oval,shadow)
   diffuse.rotation.x=-half;diffuse.name='Ombre de la rondelle'
   group.add(mesh,diffuse)
   objects.push({mesh,diffuse})
 }
 return objects
}
function chopped(blockGroup,m,market){
 const scene=new T.Group()
 blockGroup.add(scene)
 scene.name='Préparation';scene.position.set(block.x,block.y,block.z)
 const items=roundlets(scene,m,market,slices)
 return (c,q,act)=>{
    const active=c.cutting
    const gather=active?act?.cut.gather||0:0
    const kind=c.state==='release'&&active?clamp(c.selection-1,0,5):c.selection
    // Leave the vegetable whole between visits, ready for the next cut.
    const n=active?c.chops:0,cut=active?act?.cut:null
    const data=flavours[kind]
    scene.visible=!(active&&c.state==='release')
    const stride=data.length/slices
    for(let j=0;j<slices;j++){
       const {mesh,diffuse}=items[j]
       if(j>n){mesh.visible=diffuse.visible=false;continue}
       const whole=j===n
       mesh.geometry=produce(kind,j,slices,whole?slices:j+1)
       const arrival=c.time-c.sliceAt
       const t=n>j?j===n-1?ease(.001,.27,arrival):1:0
       const uncut=sliceAt+stride*(j-1+(slices-j)*.5-(cut?.advance||0))
       const x=mix(n>j?sliceAt-stride*.5:uncut,-.161-.047*cos(3.14*j)+.008*sin(j*2.316),t)
       const z=mix(.004,-.072+.081*Math.floor(j/2)+.01*sin(j*2.8),t)
       const turn=t*(-half+.062*sin(j*2.53))
       const radius=mesh.geometry.boundingBox.max.y
       const lift=radius*abs(cos(turn))+stride*.5*abs(sin(turn))
       const y=.00034+mix(-mesh.geometry.boundingBox.min.y,.00027,t)+t*lift+.011*sin(PI*t)
       const pickup=ease(.264+j*.045,.604+j*.05,gather)
       mesh.position.set(x,y,z)
       mesh.rotation.set(.024*sin(j*.226)*t,.264*t*cos(j*1.991),turn,'YZX')
       if(pickup){
          const dest=act.bowl.pos.clone().sub(act.point).add(V(sliceAt+.039*cos(j*2.4),c.food.r+.045+j*.002,.04*sin(j*2.4)))
          mesh.position.lerp(dest,pickup)
          mesh.position.y+=.107*sin(PI*pickup)
          mesh.rotateX(PI*pickup)
       }
       mesh.visible=pickup<.96
       diffuse.visible=mesh.visible&&pickup<.087
       diffuse.position.set(x,.00043,z)
       diffuse.scale.set(whole?((slices-j)*stride+.016)*12.7:1.017,.293+data.r*22,1)
    }
 }
}

export function cuisineProps(group,m,tools){
 const kitchen=new T.Group()
 kitchen.name='Cuisine vivante';group.add(kitchen)
 const market=freshCut(m),motion=new T.Group()
 motion.name='Coup de main';kitchen.add(motion)
 const simmer=soupKitchen(kitchen,m,market)
 const skillets=crepeStoves(kitchen,m,build)
 const roast=confitStoves(kitchen,m,build,servingPiece)
 const brush=build(motion,m,'Cuillère à dresser',palette)
 const drizzle=basteStream(motion,m,build)
 const finishDish=saucier(motion,m,build)
 const platter=tableware(motion,m),atPass=tableware(kitchen,m)
 atPass.bowl.position.set(passBell.x,passBell.y,passBell.z)
 const penumbra=m.soft.clone()
 penumbra.color.setHex(0x3e1012)
 const onPass=new T.Mesh(new T.PlaneGeometry(.248,.248).rotateX(-half),penumbra)
 kitchen.add(onPass)
 const bell=serviceBell(kitchen,m)
 const cut=chopped(kitchen,m,market)
 const carried=roundlets(platter.bowl,m,market,slices*3)
 const spoon=tools.spoon,knife=tools.knife
 motion.add(knife,spoon)
 const taste=tastingSoup(spoon,m)
 const dipper=build(motion,m,'Louche à sauce',k=>{
    k.put(lathe([[0,-.043],[.022,-.041],[.043,-.029],[.057,-.012],[.06,.007],[.057,.009],[.055,-.011],[.04,-.026],[.019,-.037],[0,-.039]],36),
          0xe8d2bc,0,0,0,1,1,1,k.m.inox)
    k.ring(0xf7debd,0,.008,0,.059,.059,k.m.inox)
    k.bar(0xe8e1cf,[0,0,.056],[0,.366,0],.007,k.m.inox)
    k.bowl(0x8c431e,0,.339,0,.0147,.151,k.m.cherry)
    k.ring(0xffc46b,0,.291,0,.015,.015,k.m.gold)
 })
 const sauce=build(dipper,m,'Prélevé',k=>k.drum(0xc45822,0,-.006,0,.052,.011,k.m.water))
 const stream=build(motion,m,'Filet de velouté',k=>k.drum(0xd3671c,0,0,0,.008,1,k.m.water))
 const dye=new T.Color()
 const piece=new T.IcosahedronGeometry(.0023,1)
 const spiceMaterial=m.light(new T.MeshStandardMaterial({color:0xb2c948}),'actor')
 const lentils=Array.from({length:36},(_,i)=>{
    const o=new T.Mesh(piece,spiceMaterial)
    o.castShadow=true
    motion.add(o);return o
 })
 function update(r,act){
    const q=r.chef,c=r.cooking
    const {x,z,a}=q,t=r.clock
    motion.visible=q.inControl||!!c.carry
    motion.position.set(x,0,z);motion.rotation.y=a
    cut(c,q,act)
    simmer(r,act)
    roast(r,act)
    skillets(r,act)
    drizzle(act,t)
    const waiting=c.orders.counter
    atPass.bowl.visible=!!waiting
    bell(c.state==='serve'?c.age-.924:t-(r.interaction?.fixtures.bell??-12))
    atPass.set(waiting,waiting?.spice)
    onPass.visible=false
    if(!motion.visible)return
    const tool=act?.tool
    finishDish(tool)
    for(const [name,item] of [['cut',knife],['spoon',spoon],['ladle',dipper],['palette',brush]]){
       item.visible=!!tool?.visible&&tool.kind===name
       if(item.visible){
          item.position.copy(tool.pos)
          item.quaternion.copy(tool.q)
          if(name==='ladle')sauce.visible=tool.load>.21
          if(name==='spoon')taste(c,act)
       }
    }
    const season=c.state==='season'||c.state==='dress'
    for(let i=0;i<lentils.length;i++){
       const o=lentils[i],u=(c.age-.196-i*.0094)/.242
       o.visible=season&&u>0&&u<1
       if(!o.visible)continue
       const a=i*2.399,radius=(c.braising?.076:.137)*sqrt(i/lentils.length)
       o.position.copy(act.point).add(V(radius*cos(a)*u,.197*(1-u*u),radius*sin(a)*u))
       o.scale.set(.75,1.31,1)
       o.material.color.setHex([0x668934,0xfff4ce,0x462f1d,0xffc645][c.spice])
       o.rotation.set(9*u+23*i,i,u*7)
    }
    const held=act?.bowl
    platter.bowl.visible=!!held
    stream.visible=false
    if(!held)return
    platter.bowl.position.copy(held.pos)
    platter.bowl.quaternion.copy(held.q)
    if(c.state==='serve'||c.state==='present'){
       const surface=c.active.y
       const spot=held.pos.clone().applyAxisAngle(up,a).add(V(x,0,z)),height=spot.y-surface
       const shade=1-ease(.064,.214,height)
       onPass.visible=shade>.002
       if(onPass.visible){
          onPass.position.set(spot.x,surface+.0012,spot.z)
          onPass.scale.setScalar(1+2.713*height)
          penumbra.opacity=.748*shade
       }
    }
    const loading=c.state==='ladle'
    const meal=held.dessert?(held.ready?held.dish:null):held.confit?held.dish:loading?c.current:c.plating?c.carry:null
    if(loading){
       brothColor(dye,meal)
       for(const o of [stream.children[0],sauce.children[0]]){
          o.setColorAt(0,dye)
          o.instanceColor.needsUpdate=true
       }
    }
    const fill=loading?ease(.978,1.374,c.age):1
    platter.set(fill>.01?meal:null,loading&&c.custom?null:meal?.spice??meal?.seasoning,fill,held.dessert&&!held.ready)
    if(loading&&fill>.004&&fill<.964){
       const top=tool.pos.clone().add(V(0,-.029,.01))
       const bottom=held.pos.clone().add(V(0,.039+.029*fill,0))
       stream.visible=true
       stream.position.copy(top).lerp(bottom,.5)
       stream.quaternion.setFromUnitVectors(up,top.sub(bottom).normalize())
       stream.scale.setScalar(sin(fill*PI)**.231)
       stream.scale.y=tool.pos.y-held.pos.y-.072
    }
    const types=held.dish?.type==='ingredients'?held.dish.types:[]
    for(let i=0;i<carried.length;i++){
       const {mesh,diffuse}=carried[i]
       diffuse.visible=false
       const layer=Math.floor(i/slices),j=i%slices
       const fan=act.stroke&&(c.state==='lay'||c.state==='fan')
       mesh.visible=layer<types.length&&!fan
       if(!mesh.visible)continue
       mesh.geometry=produce(types[layer],j)
       const a=i*2.4,offset=.041+.007*sin(i)
       mesh.position.set(cos(a)*offset,.041+layer*.019+j*.003,sin(a)*offset)
       mesh.rotation.set(.13*cos(i),a,half+.32*sin(i*1.76),'YZX');mesh.scale.setScalar(.806)
       if(c.state==='pour'){
          const u=clamp((c.age-.469-.021*i)/.331)
          const dest=act.point.clone().sub(held.pos).add(V(.086*cos(a),-.029,.086*sin(a))).applyQuaternion(held.q.clone().invert())
          mesh.position.lerp(dest,u)
          mesh.position.y+=.05*sin(PI*u)
          mesh.rotateZ(3*u);mesh.visible=u<.981
       }
    }
 }
 return {update,market,kitchen,motion,platter,atPass}
}
