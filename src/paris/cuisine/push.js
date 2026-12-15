import {Vector3,Quaternion,Matrix4} from 'three'
import {base} from '../house/layout.js'
import {clamp,ease,mix} from '../../run.js'
const {sin,cos,atan2,abs,hypot,max,min,PI}=Math
const V=(x,y,z)=>new Vector3(x,y,z)
const down=V(0,-1,0),wrap=a=>atan2(sin(a),cos(a))
const approach=.306,release=.489
export function againstGlass(r,c){
 const {item,origin:o}=c
 const {motion,b,r:radius}=item
 const mill=item.spec.kind==='pepper',cup=!!item.filling
 if(!item.liquid&&!mill&&!cup||motion||abs(b.y0-o.y)>.044||b.top-b.y0<item.h*.961)return false
 const len=hypot(b.x-o.x,b.z-o.z)
 if(len<radius+.054)return false
 const u=sin(c.angle),v=-cos(c.angle)
 // Step a fraction closer from a raised board to compensate for
 // the height lost reaching down to the rim.
 const span=cup?radius+.092-.235*clamp(o.y-b.y0,0,.032):mill?(item.spec.args[4]?radius+.083:.106):radius+.085
 const x=b.x-span*u,z=b.z-span*v
 // A wide ramekin may be between the rat and the bottle. Only step
 // in when both sides of the stance have a solid place to land.
 const stance=r.support(x,o.y+.004,z)
 if(abs(stance.floor-o.y)>.034||stance.solid?.prop?.free)return false
 for(const d of [-1,1]){
    const sole=r.support(x-.027*v*d,o.y+.004,z+.027*u*d)
    if(abs(sole.floor-o.y)>.037)return false
 }
 c.push={x,contactX:b.x,contactZ:b.z,y:stance.floor,z,stance,stand:r.stand,u,v,side:wrap(c.angle-r.yaw)>.011?-1:1,
   mill,cup,height:cup?item.h*.759:mill?item.spec.args[3]*(item.spec.args[4]?.839:.427):clamp(stance.floor-b.y0+.141,.119,.142),hit:false}
 c.travel=true;c.duration=.823
 r.vel.x=r.vel.y=r.vel.z=r.speed=r.jumpBuffer=r.turn=0
 r.atWindow=r.taste=r.bend=r.inhale=r.sniff=r.savour=r.manual=r.noseTurn=0
 return true
}
export function pushStep(r,c,input,dt){
 const {t,origin:o,push:p,item}=c,h=r.interaction
 if(t>=c.duration||r.jumpBuffer>0||p.hit&&t>release+.091&&hypot(input.x||0,input.z||0)>.14){
    if(!p.hit)h.focus=null
    h.interrupt()
    return false
 }
 const progress=ease(.003,approach,t)
 const against=ease(.111,.346,t)
 const dist=hypot(p.x-o.x,p.z-o.z)
 const rock=ease(.296,.423,t)*(1-ease(.43,.512,t))
 const recoil=ease(.469,.548,t)*(1-ease(.562,.811,t))
 const travel=sin(progress*PI)*ease(.016,.068,dist)
 const {pos:b}=r
 const dx=b.x,dz=b.z
 b.x=mix(o.x,p.x,progress)-(.006*rock+.014*recoil)*p.u
 b.z=mix(o.z,p.z,progress)-(.006*rock+.014*recoil)*p.v
 b.y=mix(o.y,p.y,progress)
 const d=hypot(b.x-dx,b.z-dz)
 r.stride+=d*PI/.08
 r.speed=r.pace=min(1.467,d/dt);r.moving=travel
 r.facing=c.facing+wrap(c.angle-c.facing)*ease(.011,.247,t)
 r.stand=mix(p.stand,1,against)-.157*travel
 r.stand=clamp(r.stand)
 if(p.cup)r.bend=.453*ease(.074,.321,t)*(1-ease(.53,.791,t))
 r.groundY=b.y;r.rest=1.456;r.surprise=.587*recoil
 if(progress===1){r.supportBlock=p.stance.solid;r.surface=p.stance.kind}
 if(!p.hit&&t>=release){
    p.hit=true
    h.push(r,item,p.cup?.992:p.mill?(item.spec.args[4]?.976:1.249):1.65,false,p.mill?item.h*.824:p.height+(p.cup?.002:.008))
 }
 return true
}

import {millRadius} from './mill.js'
export function leanOnGlass(r){
 const c=r.interaction.current
 if(!c?.push)return
 const {t,push:p,item,angle:a}=c
 const w=ease(.071,.283,t)*(1-ease(.611,.817,t))
 if(!w)return
 const grab=ease(.122,.303,t)*(1-ease(.511,.701,t))
 const brace=ease(.302,.421,t)*(1-ease(.421,.512,t))
 const thrust=ease(.416,.533,t)*(1-ease(.553,.761,t))
 const {spec}=item
 const height=p.cup?item.b.y0+p.height:base+spec.y+p.height
 const grips=[-1,1].map(s=>{
    const turn=a-s*(p.cup?.34:.472)
    const out=V(-sin(turn),0,cos(turn))
    const right=V(cos(turn),0,sin(turn))
    const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,out,down))
    const y=height+(p.cup||p.mill?-s*.002:(s<0?.004:-.006))
    const paper=y-base-spec.y<=.49*item.h
    const radius=p.cup?item.r*.998:p.mill?millRadius(spec.args[3],y-base-spec.y):item.r*(paper?1.019:.994)
    if(p.mill&&!spec.args[4])q.multiply(new Quaternion().setFromAxisAngle(V(1,0,0),.209))
    const wrist=V(p.contactX,y,p.contactZ).addScaledVector(out,radius+.00402)
    // Keep contact for the initial shove, then let the glass travel
    // beyond the limit of the extended forearm.
    const reach=.022*ease(release,.529,t)
    wrist.x+=reach*p.u;wrist.z+=reach*p.v
    return {wrist,q}
 })
 const pitch=p.cup?.679+.12*brace-.231*thrust:1.489+.148*brace-.208*thrust
 return {pulling:{grips,grab,plant:true},press:w*p.side,
    yaw:-r.facing,plantedYaw:-r.facing,pitch:mix(1.419,pitch,w),
    roll:.06*w*p.side,lookUp:(p.mill?spec.args[4]?-.797:-.34:.247)*brace-.271*thrust,soft:null,wash:0}
}
export function bottleLook(aim,r,f,portrait){
 const {item,age:t,angle:a,side}=f
 const p=r.pos
 const open=ease(.012,.356,t)*(1-ease(1.602,2.201,t))
 const go=ease(.412,.862,t)
 const shelf=p.x< -7.512&&p.y>base+2.54
 let aimAt=a+side*(1.448-.121*go)
 const dx=item.b.x-p.x,dz=item.b.z-p.z
 const span=hypot(dx,dz)
 const mill=!!item.season||item.spec.kind==='pepper',cup=!!item.filling
 const spill=item.spill||item.season?.sites[0]
 let x=dx*.521,z=dz*.521
 const liquid=spill?ease(0,.479,r.clock-(spill.at??item.season?.start)):0
 if(liquid){
    x=mix(x,.552*(spill.x-p.x),liquid)
    z=mix(z,.552*(spill.z-p.z),liquid)
 }
 const fall=ease(.021,.348,p.y-item.b.y0)
 const out=spill?ease(.19,.709,p.y-base-spill.y)*liquid:0
 if(shelf){
    const scale=min(1,.189/max(.001,hypot(x,z)))
    x*=scale;z*=scale
    aimAt=-PI*.5+side*.343
 }else{
    const scale=min(1,.463/max(.001,hypot(x,z)))
    x*=scale;z*=scale
    aimAt+=side*.468*out
 }
 aim.angle+=wrap(aimAt-aim.angle-r.yaw)*open
 aim.tilt=mix(aim.tilt,(cup?.43+.408*go:shelf?.091+.147*go:.167+.416*go+.032*liquid+.046*fall-.237*out)-r.pitch,open)
 aim.boom=mix(aim.boom,(cup?.536:shelf?.912:mill?.642:.742)+.191*portrait+go*((cup?.043:mill?.104:.329)+(cup?.037:mill?.193:.431)*portrait+.509*min(span,.714))-.057*liquid,open)
 aim.x=mix(aim.x,x,open);aim.z=mix(aim.z,z,open)
 aim.y=mix(aim.y,(cup?-.057:-.024)-.013*go-.011*liquid-(shelf?.022:.057)*fall*go-.027*out,open)
 aim.extra=mix(aim.extra,-3.531,open)
}

