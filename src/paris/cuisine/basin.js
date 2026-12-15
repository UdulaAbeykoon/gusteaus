import {Matrix4,Quaternion,Vector3} from 'three'
import {base} from '../house/layout.js'
import {ease,clamp,mix} from '../../run.js'
const {sin,cos,hypot,atan2,PI,max,min,abs}=Math
const V=(x,y,z)=>new Vector3(x,y,z)
const wrap=a=>atan2(sin(a),cos(a)),down=V(0,-1,0)
export const turnStart=.329,turnEnd=.836
export const tapSweep=1.927
export const tapRest=.447
export const beadRadius=k=>.009+.0062*k
export function tapBall(site,progress){
 const {sink,x,z,hot}=site,side=hot?1:-1
 const a=tapRest+progress*tapSweep
 return V(x+side*.057*sink.k*cos(a),base+.9415+.129*sink.k,z+.057*sink.k*sin(a))
}
const pivot=(site,f)=>{
 const ball=tapBall(site,f)
 const small=1-site.sink.k
 const x=mix(ball.x,site.x,.177)+(site.hot?1:-1)*.024*small
 return {x,z:ball.z+.088+.024*small}
}
function ready(r){
 r.vel.x=r.vel.y=r.vel.z=r.speed=r.pace=r.turn=r.jumpBuffer=0
 r.atWindow=r.opening=r.taste=r.bend=r.inhale=r.savour=r.sniff=r.manual=r.noseTurn=0
}
export function reachTap(r,c){
 const {fixtures}=r.interaction,part=fixtures.interactive.get(c.key)
 const {x,z}=pivot(c,part.f)
 const support=r.support(x,r.pos.y+.018,z)
 if(abs(support.floor-r.pos.y)>.034||support.kind!=='counter')return false
 c.tap={part,support,stand:r.stand,switched:false}
 c.travel=true
 ready(r)
 r.interaction.focus={part,age:0,from:{...r.pos},leave:0}
 return true
}
export function turnTap(r,c,input,dt){
 const {origin:o,t,tap:p}=c
 const h=r.interaction
 if(t>turnEnd||r.jumpBuffer||hypot(input.x||0,input.z||0)>.29&&t>.194){
    if(!p.switched)h.focus=null
    h.interrupt()
    return false
 }
 const u=ease(.004,.307,t),v=ease(.617,turnEnd,t)
 const b=pivot(c,p.part.f)
 const {pos}=r
 const edge=.026*sin(PI*u)
 const x=mix(o.x,b.x,u),z=mix(o.z,b.z+(.022+.072*(1-c.sink.k))*v,u)+edge
 const speed=hypot(x-pos.x,z-pos.z)/dt
 pos.x=x;pos.y=mix(o.y,p.support.floor,u);pos.z=z
 r.groundY=pos.y
 r.speed=r.pace=min(speed,1.238)
 r.stride+=PI*speed*dt/.081
 r.moving=u<1?min(1,speed/.454):min(.34,speed)
 const lean=ease(.066,.283,t)*(1-v)
 const face=atan2(c.x-b.x,b.z-c.z)
 r.facing=c.facing+wrap(face-c.facing)*u
 r.stand=clamp(mix(p.stand,1,u)-.211*sin(PI*u)-.92*(1-c.sink.k)*lean)
 r.rest=1.363
 if(u===1){r.supportBlock=p.support.solid;r.surface=p.support.kind}
 if(!p.switched&&t>=turnStart){
    p.switched=true
    h.fixtures.use(r,c)
 }
 return true
}
export function valvePose(r){
 const c=r.interaction.current
 if(!c?.tap)return
 const {t,tap:{part},sink}=c
 const w=ease(.066,.304,t)*(1-ease(.66,.833,t))
 if(!w)return
 const ball=tapBall(c,part.f),radius=beadRadius(sink.k)
 const grab=ease(.108,.307,t)*(1-ease(.657,.821,t))
 const angle=atan2(ball.x-r.pos.x,r.pos.z-ball.z)
 const grips=[-1,1].map(side=>{
    const a=angle-side*.863
    const normal=V(-sin(a),0,cos(a)),right=V(cos(a),0,sin(a))
    const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,normal,down))
    const wrist=ball.clone().addScaledVector(normal,radius+.003999)
    wrist.y-=.0052
    return {q,wrist}
 })
 const yaw=-r.facing
 return {pulling:{grips,grab,plant:true},yaw,plantedYaw:yaw,
    pitch:mix(1.414,1.394-.872*(1-sink.k),w),roll:(c.hot?1:-1)*.119*sin(part.f*PI)*w,
    lookUp:(-.141-1.411*(1-sink.k))*w,valve:w,smallTap:1-sink.k,press:(c.hot?-1:1)*w*(.644-.221*(1-sink.k)),wash:0}
}

const lip=V(0,-.341,-.594),breath=V(0,-.214,-.977).normalize()
export function bubbleCentre(head,k,out){
 head.localToWorld(out.copy(lip))
 return out.addScaledVector(breath.clone().transformDirection(head.matrixWorld),k+.0125)
}
export function soapPose(r){
 const c=r.interaction.current
 if(c?.type!=='lather')return
 const {t,reach,stroke,bath,burst}=c
 const w=ease(.194,.437,t)
 const shake=ease(.017,.211,burst)*(1-ease(.405,.568,burst))
 const shakeHead=sin(42*burst)*shake
 const grips=[]
 function lift(head){
    const headQ=head.getWorldQuaternion(new Quaternion())
    for(const s of [-1,1]){
       const out=V(s*.967,0,.254).normalize()
       const right=V(out.z,0,-out.x)
       const q=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,out,down))
       q.premultiply(headQ)
       const wrist=head.localToWorld(lip.clone().add(V(s*.117,-.066,.019)))
       grips.push({q,wrist})
    }
 }
 return {stand:w?1:r.stand,pulling:reach?{grips,grab:reach,plant:true,lift}:null,
    yaw:-r.facing,pitch:mix(1.419,1.497+.062*stroke*bath+.121*shake,w),
    roll:.086*bath*sin(13*t)+.102*shakeHead-.037*c.lean,
    lookUp:.231*reach+ease(.0,.231,c.back)*.169+.094*stroke,
    wash:bath*(1-shake),soap:{reach,shake,shakeHead},sleep:shake,
    beat:{stroke:3.14+15.47*t},soft:null}
}
