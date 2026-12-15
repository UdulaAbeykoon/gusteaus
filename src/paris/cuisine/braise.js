import * as T from 'three'
import {lathe,grid,tau,half} from '../house/workshop.js'
import {casseroles,garnish} from './stations.js'
import {basteTime,layers,onBurner} from './ratatouille.js'
import {surface,vegetableFan} from './confit.js'
import {ringAt} from './flames.js'
import {steamMist} from './haze.js'
import {clamp,ease,mix} from '../../run.js'
const {cos,sin,PI,sqrt,abs,min,max}=Math
const V=(x,y,z)=>new T.Vector3(x,y,z)

function copper(k){
 const {m,put,ring,orb,curve,bar}=k
 // A rolled copper rim, tinned lining and a brass ear at either end.
 const shell=lathe([[0,.004],[.068,.004],[.072,.001],[.079,.001],[.081,.003],
    [.092,.011],[.099,.024],[.104,.042],[.105,.058],[.109,.061],[.11,.063],
    [.109,.066],[.105,.067],[.102,.063],[.1,.054],[.098,.038],[.093,.023],
    [.087,.015],[.068,.01],[0,.009]],64)
 put(shell,0xb56139,0,0,0,1,1,1,m.copper)
 ring(0xffdc99,0,.0635,0,.1084,.1084,m.gold,undefined,0)
 ring(0xeaa458,0,.011,0,.092,.092,m.gold,undefined,0)
 const lining=lathe([[.103,.065],[.102,.063],[.1,.053],[.098,.038],[.093,.025],[.087,.015],[0,.012]],64)
 put(lining,0xe3dbcc,0,.00026,0,.995,1,.995,m.inox)
 for(const s of [-1,1]){
    curve([[.098*s,.044,-.028],[.117*s,.049,-.029],[.139*s,.068,-.023],
       [.143*s,.071,0],[.139*s,.068,.022],[.117*s,.049,.029],[.098*s,.044,.027]],.0042,0xe9a951,0,0,0,m.gold,1,null,24)
    for(const sign of [-1,1]){
       orb(0xc6924e,.101*s,.041,.028*sign,.006,.012,.009,m.gold)
       orb(0xffdf99,.105*s,.037,.028*sign,.004,.004,.004,m.gold)
    }
    bar(0xe7b565,[.143*s,.071,-.012],[.143*s,.071,.012],.0048,m.gold)
 }
}
function piperade(k){
 const {m,put,oval,pillow,bar}=k
 const stock=grid(72,29,(u,v)=>{
    const a=tau*u
    const x=v*cos(a),z=v*sin(a)
    const rise=sin(x*24.47+cos(z*8.12))*cos(z*26.17-sin(x*27.34))
    return [.1*x,.0421+.00078*rise+.0029*v**11,.1*z]
 })
 put(stock,0xab3614,0,0,0,1,1,1,m.water)
 const colors=[0xac1b04,0xb72c0b,0xe24313,0x941708,0xcd5918,0xf09321]
 for(let i=0;i<139;i++){
    const a=i*2.399,R=.095*sqrt((i+.57)/139)
    const x=R*cos(a),z=R*sin(a),y=.0424+.00127*cos(i*7)
    if(i%5===1)bar(0x42632b,[x,y,z],[x+.0047*sin(a),y+.00136,z+.0053*cos(a)],.00116,m.china)
    else if(i%2===0)pillow(colors[i%6],x,y-.0024,z,.0084,.0088,.0069,m.water,[.369,a,.294])
    else oval(i%3===0?0xf6bb55:colors[i%6],x,y+.00042,z,.0028,.00056,.0016,m.water,[0,a*3.62,0])
 }
}
function dress(k,n){
 const {m,bar,oval,put}=k
 // Conform each petal and each chive tip to the highest overlapping
 // slice. A thin stream of cream is continuous over the layer edges.
 if(n===1){
    const spiral=grid(241,11,(u,v)=>{
       const a=u*12.83,r=.014+.056*u+.0016*cos(a*2)
       const w=.00237*sin(u*PI)**.214
       const s=r+w*cos(v*tau),x=s*cos(a),z=s*sin(a)
       return [x,surface(r*cos(a),r*sin(a))-w*sin(v*tau)+.0019,z]
    })
    put(spiral,0xfff4cd,0,0,0,1,1,1,m.china)
 }
 for(let i=0;i<63;i++){
    const a=2.39996*i,d=.081*sqrt((i+.5)/63)
    const x=cos(a)*d,z=sin(a)*d,y=surface(x,z)
    if(i%6===0||n===2)oval(i%2?0x4e240f:0x331c0e,x,y+.00081,z,.00124,.00147,.00131,m.wood,[0,i,.41])
    if(n===0||n===3||i%3===1){
       const b=5.43*i,L=n===3?.0061:.004
       const x1=x+L*cos(b),z1=z+L*sin(b)
       const c=n===3?i%2?0xffdf61:0xeab928:i%2?0x4b7e29:0x275123
       bar(c,[x,y+.001,z],[x1,min(y+.0027,surface(x1,z1))+.0014,z1],.00094,m.china)
    }
 }
 const stem=surface(.004,.012)
 for(let i=0;i<5;i++){
    const a=tau*i/5
    const x=.004+.006*sin(a),z=.012+.006*cos(a)
    const h=stem+.006+i*.0013
    bar(0x598a26,[.004,stem-.002,.012],[x,h,z],.00059,m.china)
    oval(i%2?0x558d2e:0x538b26,x,h,z,.0036,.00104,.00681,m.china,[-.316,a,.114,'YXZ'])
 }
}
export function cocotte(parent,m,build){
 const pan=build(parent,m,'Cocotte en cuivre',copper)
 build(pan,m,'Piperade',piperade)
 const arrange=vegetableFan(pan,m)
 const finishes=garnish.map((name,i)=>build(pan,m,name,k=>dress(k,i)))
 let sampled=false,ticket=null
 function set(dish,g=-1,heat=1,pose=null,amount=1){
    const cuts=dish?.fan||[]
    if(ticket!==dish){sampled=false;ticket=dish}
    arrange(cuts,pose,heat,sampled||dish?.sampled)
    for(const [index,o] of finishes.entries()){
       o.visible=g===index&&amount>.01
       if(o.visible){
          o.scale.y=amount;o.position.y=.042*(1-amount)
       }
    }
 }
 function taste(){sampled=true}
 return {pan,set,taste}
}
export function rack(k){
 const {m,drum,ring,bar,put}=k
 const base=lathe([[.168,-.017],[.174,-.012],[.173,-.003],[.17,0],[.067,0],[.063,-.007],[.069,-.016],[.168,-.017]],64)
 put(base,0x503e34,0,0,0,1,1,1,m.coal)
 ring(0xdb9146,0,-.002,0,.171,.171,m.copper,undefined,0)
 for(let i=0;i<6;i++){
    const a=tau*i/6,x=sin(a),z=cos(a)
    bar(0x2e2524,[x*.053,0,z*.053],[x*.176,0,z*.176],.0041,m.coal)
 }
}
export function heatHalo(parent,m){
 const material=new T.ShaderMaterial({
   uniforms:{t:m.time,power:{value:0},skillet:{value:new T.Vector4(0,1,0,-1)},skirt:{value:new T.Vector2(0,0)}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    varying float f;
    uniform float t,power;
    uniform vec4 skillet;
    uniform vec2 skirt;
    void main(){
       float id=float(gl_InstanceID);
       float angle=id*.14279967;
       float flame=position.y+.5;
       float v=1.+.19*sin(t*6.6+id)+.117*cos(t*19.8+id*1.24);
       vec3 p=vec3(.117*sin(angle),-.003,.117*cos(angle));
       p.xz+=position.xz*.009;
       p.y+=flame*(.026+.011*power)*v*smoothstep(0.,.241,power);
       p.xz*=1.-.117*flame;
       // Clip the gas to the underside of a moving pan. Jets outside
       // its curved base are free to rise along the copper wall.
       float r=length(p.xz-skirt);
       float room=dot(skillet,vec4(p,1.))-.029*smoothstep(.125,.163,r);
       float openAir=1.-(1.-smoothstep(.158,.171,r))*smoothstep(-.005,.0,room);
       f=(1.-smoothstep(.14,.982,flame))*v*(.24+.51*power)*openAir;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    varying float f;
    void main(){gl_FragColor=vec4(.073,.753,5.487,f);}
   `
 })
 const mesh=new T.InstancedMesh(new T.CylinderGeometry(.081,.681,1,6,3),material,44)
 mesh.frustumCulled=false;mesh.renderOrder=2;parent.add(mesh)
 const normal=new T.Vector3()
 return (power,pan)=>{
    mesh.visible=power>0;material.uniforms.power.value=power
    if(!pan)return
    const n=normal.set(0,1,0).applyQuaternion(pan.quaternion)
    material.uniforms.skillet.value.set(n.x,n.y,n.z,-pan.position.dot(n))
    material.uniforms.skirt.value.set(pan.position.x,pan.position.z)
 }
}
export function confitStoves(parent,m,build,porcelain){
 const pans=casseroles.map(site=>{
    const root=new T.Group()
    parent.add(root);root.position.set(site.x,site.y,site.z);root.rotation.y=PI
    build(root,m,'Plaque de fonte',rack)
    const vessel=cocotte(root,m,build)
    const empty=build(root,m,'Mise en place',porcelain)
    const steam=steamMist(root,0,.067,0,.699)
    const flame=heatHalo(root,m),ring=ringAt(site.x,site.z).i
    const dots=new T.InstancedMesh(new T.SphereGeometry(1,9,6),m.water,55)
    dots.frustumCulled=false
    const mark=new T.Object3D()
    for(let i=0;i<55;i++)dots.setColorAt(i,new T.Color(i%3===2?0xe6872b:0xbf3912))
    root.add(dots)
    return (r,act)=>{
       const {cooking:c,clock:t}=r
       const active=site===c.active,pan=c.braisers[site.i]
       const on=onBurner(c,site,t)
       empty.visible=!!pan.dish
       if(empty.visible){
          if(active&&act?.empty)empty.position.copy(act.empty).sub(V(.015,site.y,.833))
          else empty.position.set(.263,.919-site.y,-.076)
       }
       vessel.pan.visible=dots.visible=on
       const {power,kick,warmth}=r.broth.heat.rings[ring]
       steam(t,on?warmth*(pan.dish?.621:active?.419:.267):0)
       const lightLevel=on?(power+.471*kick)*(pan.dish?1:active?.798:.356):0
       m.rangeGlow.value[ring]=lightLevel
       flame(lightLevel)
       if(!on)return
       const lay=active&&['fan','lay'].includes(c.state),finish=active&&c.state==='dress'
       const dish=lay?{fan:layers(c)}:pan.dish
       vessel.set(dish,finish?c.spice:-1,pan.basted/basteTime,lay?act.stroke:null,ease(.218,.624,c.age))
       const full=!!pan.dish
       for(let i=0;i<55;i++){
          const a=i*2.399,p=(t*(1.9+.736*cos(i))+.61803*i)%1
          const d=full?.0914+.0041*cos(19*i):sqrt((i+.81)/55)*.097
          const R=(.0012+.00261*(.5+.5*sin(i*17)))*sin(PI*p)**.61
          mark.position.set(d*cos(a),.0427+.0021*(d/.097)**12,d*sin(a))
          mark.scale.set(R,R*.673,R)
          mark.updateMatrix();dots.setMatrixAt(i,mark.matrix)
       }
       dots.instanceMatrix.needsUpdate=true
    }
 })
 return (r,act)=>{for(const update of pans)update(r,act)}
}


export function palette(k){
 const {m,bar,curve,put,ring}=k
 const cup=grid(43,16,(u,v)=>{
    const a=tau*u
    return [.034*v*cos(a),-.005+.009*v*v,.042*v*sin(a)]
 })
 for(const y of [0,-.0014])put(cup,0xebe0cd,0,y,0,1,1,1,m.inox)
 ring(0xf6ca85,0,.004,0,.034,.042,m.gold)
 const axis=V(-.618,.715,-.621).normalize()
 const path=n=>axis.clone().multiplyScalar(n).toArray()
 curve([[-.018,.004,-.033],[-.027,.049,-.039],path(.128),path(.246)],.0056,0xdad4bc,0,0,0,m.inox)
 bar(0x673121,path(.205),path(.399),.013,m.cherry)
 for(const s of [.209,.225,.394])bar(0xe9ac5a,path(s-.003),path(s+.003),.0147,m.gold)
}
export function basteStream(motion,m,build){
 const sauce=build(motion,m,'Jus de poivron',k=>k.drum(0xb63d09,0,0,0,.0032,1,k.m.water))
 const blaze=build(motion,m,'La cuillerée',k=>k.orb(0xc93d07,0,.002,0,.029,.0038,.033,k.m.water))
 const Y=V(0,1,0)
 return (act,t)=>{
    sauce.visible=blaze.visible=false
    if(!act?.drip||!act.tool?.visible)return
    const spoon=act.tool
    blaze.visible=true
    blaze.position.copy(spoon.pos)
    blaze.quaternion.copy(spoon.q)
    const r=act.drip
    blaze.scale.y=min(1,r*1.541)
    sauce.visible=r>.015
    const top=V(.027,.002,0).applyQuaternion(spoon.q).add(spoon.pos)
    const destination=top.clone()
    destination.y=act.point.y-.009
    destination.x+=.008*sin(t*27)
    sauce.position.lerpVectors(top,destination,.5)
    const chord=top.sub(destination)
    const w=sqrt(r)*(.902+.23*cos(t*37))
    sauce.scale.set(w,chord.length(),w)
    sauce.quaternion.setFromUnitVectors(Y,chord.normalize())
 }
}
