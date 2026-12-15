import * as T from 'three'
import {lathe,grid,tau} from './workshop.js'
import {spoonGrip} from './grasp.js'
import {v,q,rot} from './posture.js'
import {freshCut,produce} from '../cuisine/market.js'
import {mouthful,crumbSurface} from '../cuisine/mouthful.js'
import {isCrepe,crepeBite,recipes} from '../cuisine/crepes.js'
import {isConfit} from '../cuisine/ratatouille.js'
import {brothColor} from '../cuisine/stock.js'
import {hold,smooth} from './conversation.js'
const {sin,cos}=Math
export const veloute={x:0,z:.576,y:.8178,r:.0817,rim:.8287,plate:.7747}
const profile=[[0,0],[.042,0],[.046,.001],[.05,.008],[.062,.011],[.077,.022],[.084,.039],[.085,.048],[.091,.053],[.092,.054],[.091,.055],[.086,.0545],[.082,.049],[.081,.04],[.076,.027],[.066,.02],[.047,.012],[0,.011]]
const bowl=lathe(profile,64)
bowl.name='Soupière'
const soup=lathe([[0,.017],[.048,.016],[.065,.021],[.077,.028],[.081,.041],[.0812,.044],[.077,.0431],[.046,.0431],[.008,.0431],[0,.0431]],56)
export function tureen(k,x,z,serve){
 const {m,put,ring,shade,oval,bar}=k
 const y=veloute.plate
 put(bowl,0xfff4de,x,y,z,1,1,1,m.china)
 ring(0xe7a441,x,y+.054,z,.091,.091,m.gold,undefined,0)
 ring(0x774733,x,y+.048,z,.0846,.0846,m.china,undefined,0)
 serve('velvet',x,y,z,()=>{
    put(soup,0xe17524,x,y,z,1,1,1,m.china)
    shade(x,y+.0003,z,.1566,.1566)
    // A thin marbled swirl of cream, hazelnut crumbs and a fresh chive sprig.
    for(let i=0;i<81;i++){
       const a=i*.133,r=.017+i*.00053
       if(sin(a)<-.32&&cos(a)<.38)continue
       const w=.00113+.00084*(1+sin(a*2.046))
       oval(0xf5d798,x+cos(a)*r,veloute.y-.00012,z+sin(a)*r,w,.00039,r*.096,m.china,[0,-a,0])
    }
    for(let i=0;i<19;i++){
       const a=2.39996*i,r=Math.sqrt(i+.4)*.007
       const X=x+.035+cos(a)*r,Z=z+.021+sin(a)*r
       oval(i%2?0x965429:0xffc388,X,veloute.y+.000273,Z,.00111+(i%3)*.00096,.00149,.0021,m.silk,[.13*i,a,.17])
    }
    for(let j=0;j<5;j++){
       const a=.32+j*.671
       bar(j%2?0x455723:0x7a9336,[x+.041,veloute.y+.001,z+.027],[x+.04+cos(a)*.015,veloute.y+.004+j*.00037,z+.028+sin(a)*.024],.00096,m.silk)
    }
 })
}
const D=v(...spoonGrip.dir).normalize(),R=v(1,0,0).cross(D).normalize(),U=D.clone().cross(R)
const relative=q().setFromRotationMatrix(new T.Matrix4().makeBasis(R,U,D)).invert()
const cradle=grid(58,23,(u,w)=>{
 const t=Math.min(w,1-w)*23/11,a=-u*tau
 const d=sin(t*Math.PI*.5)
 const y=-.00984*cos(t*Math.PI*.5)-(w<.5?.00114:0)
 return [.0176*d*cos(a)*(1+.046*sin(a)),y,.0277*d*sin(a)]
})
// A horizontal slice through the tilted ellipsoid of the spoon. Work in
// unit-sphere space so the slice always meets the inner wall. The low
// point on the rim sets the limit as the spoon touches the lip.
const broth=new T.CircleGeometry(1,46).rotateX(-Math.PI*.5)
const cavity=v(.01772,.00986,.02775)
const up=v(0,1,0)
function meniscus(liquid,angle,load){
 liquid.visible=load>.032
 if(!liquid.visible)return
 const axis=up.clone().applyQuaternion(angle.clone().invert()).multiply(cavity).normalize()
 const h=Math.max(Math.hypot(axis.x,axis.z)+.023,1-.768*Math.sqrt(load))
 const r=Math.sqrt(Math.max(0,1-h*h))
 liquid.matrixAutoUpdate=false
 liquid.matrix.makeScale(...cavity.toArray()).multiply(new T.Matrix4().compose(
    axis.clone().multiplyScalar(-h),q().setFromUnitVectors(up,axis),v(r,1,r)))
 liquid.matrixWorldNeedsUpdate=true
}
export function cuillere(rig,m,scale,served=false,model){
 const spoon=new T.Group()
 spoon.name='Consommé'
 rig.spoon=spoon
 rig.root.add(spoon);spoon.scale.setScalar(scale)
 const edge=new T.Mesh(cradle,m.inox)
 const L=spoonGrip.length,B=spoonGrip.back,H=L+B
 const grip=lathe([[0,0],[.004,.0006],[.0048,.0027],[.0049,.011],[.00374,.031],[spoonGrip.r,.044],[spoonGrip.r,.089],[.00321,.102],[.00242,H-.042],[.0027,H-.025],[.0021,H-.023],[0,H-.021]],22)
 const handle=new T.Mesh(grip,m.inox)
 handle.rotation.x=Math.PI*.5;handle.position.set(0,0,-H)
 const liquid=new T.Mesh(broth,m.light(new T.MeshStandardMaterial({color:0xe77d24,roughness:.144}),'guest'))
 const motif=new T.Mesh(new T.TorusGeometry(.00314,.00054,5,15),m.gold)
 motif.position.set(0,.00351,-H+.009);motif.rotation.x=Math.PI/2
 spoon.add(edge,handle,liquid,motif)
 let morsel,fruit,pastry
 if(served){
    fruit=freshCut(m)
    pastry=crumbSurface(m,false)
    morsel=new T.Mesh(produce(1,3),fruit)
    morsel.visible=false
    morsel.name='Première bouchée'
    morsel.rotation.set(.104,-.342,Math.PI*.5,'YZX')
    morsel.castShadow=morsel.receiveShadow=true
    spoon.add(morsel)
 }
 const head=rig.nodes.Head,bind=rig.parts.Head
 const lips=v(0,model==='man'?1.5956:served?1.4696:1.5686,model==='man'?.082:served?.102:.112).sub(bind.p).applyQuaternion(bind.q.clone().invert()).divideScalar(head.getWorldScale(v()).x)
 function feed(arm,reach,t,a){
    const c=a.cycle
    const approach=hold(c,.41,1.23,2.326,3.206),dip=hold(c,1.236,1.586,2.047,2.477)
    const draw=smooth(1.497,2.145,c)
    const tip=rig.root.worldToLocal(head.localToWorld(lips.clone()))
    const level=hold(c,2.097,2.531,3.185,3.525)
    const pitch=(.187+.151*approach-.178*a.sip)*(1-.835*level)
    const yaw=.941-.125*approach+1.116*a.sip
    const angle=rot(pitch,yaw,-.187*a.sipClose)
    // Locate the near edge of the oval in head space. Keep it on the
    // lower lip as the diner dips his head and tips the spoon.
    const look=rot(a.nod,a.yaw,a.roll+a.angle)
    const axis=v(0,0,-1).applyQuaternion(look).applyQuaternion(angle.clone().invert())
    const w=Math.atan2(axis.z*.0277,axis.x*.0176)
    const rim=v(.0176*cos(w)*(1+.046*sin(w)),0,.0277*sin(w)).multiplyScalar(scale).applyQuaternion(angle)
    // Leave a film between the lip and the rolled edge. The guest
    // at service purses her mouth further forward for the first taste.
    const cushion=served?.001647+.00101*(a.flavour?.gasp||0):0
    const toward=v(-.002,-.00327-.00214*a.talk,.00197-.00157*a.talk+cushion).applyQuaternion(look).sub(rim)
    const rest=served?v(-.133+.013*a.wave,.923+.021*a.breath+.024*a.speech+.058*a.drawBack,.421-.123*a.drawBack):v(-.069+.012*a.wave,.909+.014*a.breath,.495+.026*a.speech)
    const sweet=isCrepe(a.course)
    const scoop=v(.005-.027*draw,(served?.9128:.885)-(.0698+(sweet?.034:0))*dip,.591-.026*draw)
    const focus=rest.lerp(scoop,approach)
    focus.y+=.047*sin(Math.PI*approach)+.048*sin(Math.PI*a.sip)
    focus.z+=.041*sin(Math.PI*a.sip)
    const move=focus.lerp(tip.clone().add(toward),a.sip).lerp(v(-.177,1.06+.009*a.breath,.366),a.notice)
    if(a.receiving)move.lerp(v(-.097,.919+.029*a.breath,.202),a.receiving)
    const from=v(0,0,L*scale).applyQuaternion(angle)
    const towardFace=rot(pitch,yaw,.237*a.sipClose-.936*a.sip-.486*a.notice)
    const pole=v(-.499,-1,-.568).lerp(v(-.9,-1.2,.6),a.sip).lerp(v(-.6,-.8,-.2),a.notice)
    const point=reach(arm,move.clone().sub(from),towardFace.multiply(relative),spoonGrip,pole)
    spoon.position.copy(point).add(from);spoon.quaternion.copy(angle)
    const load=hold(c,1.521,1.836,3.889,4.392)
    const layered=isConfit(a.course)
    if(sweet)liquid.material.color.setHex(recipes[a.course.flavour].sauce)
    else if(layered)liquid.material.color.setHex(0xa9330d)
    else if(a.course)brothColor(liquid.material.color,a.course)
    meniscus(liquid,angle,load*(1-a.notice)*(sweet?.346:layered?.637:1))
    if(morsel){
       morsel.visible=(sweet||layered)&&load>.032
       if(morsel.visible&&sweet){
          const s=Math.sqrt(load*(1-a.notice))
          morsel.material=pastry
          morsel.geometry=mouthful(crepeBite(a.course).crumb)
          morsel.rotation.set(.023,.159,-.093,'YZX')
          morsel.scale.set(.0166,.0181,.0187).multiplyScalar(s)
          morsel.position.set(0,-.0046+.0056*s,.005+.006*a.sipClose)
       }else if(morsel.visible){
          morsel.material=fruit
          morsel.rotation.set(.104,-.342,Math.PI*.5,'YZX')
          const id=a.course.fan.at(-1)
          const g=produce(id,id===3?4:3)
          morsel.geometry=g
          const b=g.boundingBox
          const s=Math.sqrt(load)
          morsel.scale.set(.0062/(b.max.x-b.min.x),.0121/b.max.y,.0177/b.max.z).multiplyScalar(s)
          morsel.position.set(0,-.004+.005*s,.003+.006*a.sipClose)
       }
    }
 }
 return feed
}

