import {base,work,fungus,chefs} from '../house/layout.js'
import {mushroom} from './stations.js'
import {centre,planes,portions,halfHeight} from './agaric.js'
import {ease,clamp,mix} from '../../run.js'
const {abs,sin,cos,atan2,min,max,hypot,PI}=Math

export const capX=fungus.x+.019,capZ=fungus.z+.034
export const visitor={x:fungus.x+.139,z:fungus.z+.247,y:base+work.h}
export const firstCut=1.893,beat=.483,contact=.437
export const finishSlide=1.347
const sideStep=fungus.x-.048-chefs.baker.x
const wrap=a=>atan2(sin(a),cos(a))
const bump=(t,a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t))
export function lessonTime(m){
 const t=m?.active?m.t:0,f=m?.finish?t-m.finish:-1
 const out=ease(.473,1.372,t),back=ease(1.584,2.483,f)
 const walking=out-back,forward=t<1.372
 const step=forward?out:back
 const side=forward?1:-1
 const feet=s=>{
    const wide=s*side>0
    const gain=ease(wide?0:.402,wide?.598:1,step)
    const lift=sin(gain*PI)**2
    return {x:sideStep*(forward?gain:1-gain),y:.032*lift,z:.028*lift}
 }
 const left=feet(1),right=feet(-1)
 const move=step>0&&step<1?sin(PI*step):0
 const weight=mix(walking,(left.x+right.x)*.5/sideStep,.621)
 const shift=weight*sideStep
 const settle=ease(.026,.418,t)*(1-ease(2.539,2.967,f))
 const release=ease(.276,.696,t)*(1-ease(2.26,2.698,f))
 const reach=ease(.854,1.593,t)*(1-ease(1.393,2.066,f))
 const hand=ease(1.608,firstCut,t)*(1-ease(.773,1.304,f))
 const pick=ease(1.312,1.547,t)*(1-ease(1.449,1.669,f))
 const steer=m?.stroke||0
 const pressing=bump(steer,.011,contact,contact,.987)
 const raised=1-pressing
 const cut=m?.cuts||0
 const current=min(portions-1,cut+1)
 const next=min(portions-1,current+1)
 const edge=mix(planes[current],planes[next],ease(.722,1,steer))*.001
 const offer=m?.finish?1:m?.cuts===portions-2?ease(.177,.68,steer):0
 const glance=max(bump(t,.019,.286,.752,1.233),bump(f,.318,.969,1.731,2.428))
 return {t,f,offer,shift,move,left,right,settle,release,reach,pick,hand,step,forward,glance,pressing,raised,edge,steer}
}
export function serviceSpot(i){
 return {x:fungus.x+(i-2)*.053+.014,z:fungus.z+.106+.009*cos((i-2)*.99),y:fungus.y+(planes[i+1]-planes[i])*.001}
}
export function positionPiece(m,i){
 const ready=m.ready,start=m.strikes[i]
 const t=start===undefined?(ready?6:-1):m.t-start
 const delay=m.finish?m.t-m.finish:-1
 const final=serviceSpot(i),last=i===portions-1,sign=last?-1:1
 const open=ease(-.021,.168,t)
 const tilt=ease(.011,.338,t)
 const clean=ready?1:ease(.013,.737,delay)
 const a=sign*tilt*PI*.5
 const origin=capX+centre(i)
 const end=capX+(last?.068:(i-3)*.044-.014)
 const active=m.position
 const wedge=active?.pressing||0
 const cut=m.cuts
 const shift=wedge*(i===cut?-.001562:i>cut?.001562:0)
 const x=mix(mix(origin+shift,end,tilt)+sign*.004*sin(PI*open),final.x,clean)
 const z=mix(capZ+(last?1:-1)*.008*open,final.z,clean)
 const yaw=clean*(.036*sin(i*3.416)+.056*(2-i))
 return {x,z,a,yaw,open,tilt,y:fungus.y+halfHeight}
}
export function kitchenLesson(map){
 // Shift the same collision discs used by the rat, the camera and the
 // cook controller. Plant each shoe independently during the side step.
 const parts=map.colliders.filter(b=>b.person==='baker').map(b=>({b,home:{...b},side:b.x>chefs.baker.x?1:-1}))
 let last=0
 function move(q){
    const amount=q?.shift||0
    if(!amount&&!last)return
    last=amount
    for(const {b,home,side} of parts){
       const foot=side>0?q?.left:q?.right
       const shoe=b.kind==='shoe',leg=b.kind==='leg'
       const x=shoe?foot?.x||0:leg?mix(amount,foot?.x||0,.718):amount
       const z=shoe?foot?.z||0:0,y=shoe?foot?.y||0:0
       const old={l:b.l,r:b.r,n:b.n,s:b.s}
       b.x=home.x+x;b.l=home.l+x;b.r=home.r+x
       b.z=home.z+z;b.n=home.n+z;b.s=home.s+z
       b.y0=home.y0+y;b.top=home.top+y
       map.move(b,old)
    }
 }
 return move
}

export class Mushrooms{
 constructor(map){
    this.move=kitchenLesson(map)
    this.reset()
 }
 reset(){
    this.move(null)
    this.t=0;this.active=false;this.ready=false;this.finish=0
    this.cuts=0;this.stroke=0;this.queued=false;this.strikes=[];this.taken=0;this.round=0
    this.offered=false;this.view=0;this.weight=0;this.last=-2;this.position=null
 }
 // A straight run along the pass ends on top of the plates. Leave
 // their primary action available, and let the player call across.
 fromPlates(r,prompt){
    if(prompt?.kind!=='plate'||prompt.extra||r.room!=='kitchen'||this.active||this.ready)return
    if(r.interaction.provision||r.interaction.flight||r.interaction.balance)return
    const {x,y,z}=r.pos
    if(abs(x-fungus.x)>.251||abs(z-3.487)>.212||y<base+work.h-.031||y>base+1.11)return
    prompt.extra=this.invite(r)
 }
 invite(r){
    const q=r.chef
    if(q.x>chefs.baker.x+.061&&q.x<fungus.x+.424&&abs(q.z-chefs.baker.z)<.394){
       return {type:'space',x:capX,z:capZ,y:fungus.y,label:'Move Linguini aside',button:'Hat'}
    }
    return {type:'lesson',x:capX,z:capZ,y:fungus.y,label:'Slice mushrooms with Colette',button:'Prep'}
 }
 select(r,consider){
    const {x,y,z}=r.pos
    if(abs(y-base-fungus.y)>.118||abs(x-fungus.x)>.483||abs(z-capZ)>.53)return
    if(this.ready){
       for(let i=0;i<portions;i++){
          if(this.taken&(1<<i))continue
          const p=serviceSpot(i)
          const d=hypot(x-p.x,z-p.z)
          if(d>.319)continue
          const key='champignon-'+this.round+'-'+i
          consider({...p,type:'taste',key,food:mushroom,cap:i,label:'Taste mushroom',button:'Taste'},d-.088)
       }
       return
    }
    if(this.active||r.interaction.provision||r.interaction.flight||r.interaction.balance)return
    const d=hypot(x-capX,z-capZ)
    if(d>.355)return
    // Leave room for Colette's feet when Linguini has been parked here.
    consider(this.invite(r),d-.118)
 }
 start(r,c){
    this.offered=false;this.active=true;this.t=0;this.cuts=0;this.stroke=0;this.finish=0;this.round++
    this.strikes=[];this.queued=false;this.taken=0;this.last=-2
    c.travel=true;c.start=r.stand
    r.manual=0;r.opening=0;r.jumpBuffer=0
    r.emit('chirp')
 }
 take(i){
    this.taken|=1<<i
    if(this.taken===(1<<portions)-1)this.ready=false
 }
 prompt(){
    return {type:'sliceSignal',label:'Tap or hold to slice',button:'Slice',extra:{type:'break',button:'Leave',label:'Step away'}}
 }
 cue(r,secondary){
    if(secondary){
       r.interaction.interrupt()
       return true
    }
    if(!this.finish)this.queued=true
    return true
 }
 guide(r,c,input){
    const s=c.t,reach=visitor
    if(r.jumpBuffer>0||s>.634&&(abs(input.x||0)>.517||abs(input.z||0)>.517)){
       r.interaction.interrupt()
       return false
    }
    const u=clamp((s-.077)/.417),k=ease(0,1,u),watch=ease(.226,.776,s)
    const approach=mix(c.facing,c.facing+wrap(atan2(reach.x-c.origin.x,c.origin.z-reach.z)-c.facing),ease(0,.219,s))
    const {hand=0,edge=0,pressing=0,glance=0}=this.position||{}
    const lower=watch*hand*(1-glance)
    const gaze=atan2(capX+edge*lower-reach.x,reach.z-capZ)
    r.facing=approach+wrap(gaze-approach)*ease(.34,.623,s)
    r.pos.x=mix(c.origin.x,reach.x,k);r.pos.z=mix(c.origin.z,reach.z,k)
    r.pos.y=mix(c.origin.y,reach.y,k)+.147*4*u*(1-u)
    r.vel.x=r.vel.z=0;r.vel.y=u>0&&u<1?.147*4*(1-2*u)/.417:0
    r.ground=u<=0||u>=1;r.groundY=reach.y;r.speed=r.moving=0
    r.supportBlock=null;r.coyote=r.ground?.13:0
    const signal=this.t-this.last,chirp=bump(signal,0,.081,.131,.291)
    r.stand=mix(c.start*(1-ease(0,.25,s)),1,watch)
    r.taste=.416*chirp;r.bend=.145*chirp+.41*bump(s,0,.089,.102,.175)+lower*(.347+.073*pressing)
    r.savour=watch*(.131+.072*sin(4*s));r.inhale=.263*watch+.533*chirp
    r.surprise=(.497-.427*lower)*watch+.337*chirp;r.noseTurn=0;r.turn=-.17*lower*sin(this.t*3.027)
    return true
 }
 advance(r,dt,input){
    const h=r.interaction
    const watching=h.current?.type==='lesson'
    if(this.offered&&(r.chef.mounted||h.current||r.manual||!r.ground||r.room!=='kitchen'||
       hypot(r.pos.x-visitor.x,r.pos.z-visitor.z)>.027||abs(input.x||0)+abs(input.z||0)>.173))
       this.offered=false
    this.view=clamp(this.view+dt*(watching||this.offered?1/.697:-1/.562))
    this.weight=ease(0,1,this.view)
    if(!this.active)return
    this.t+=dt
    if(this.t>=firstCut&&!this.finish){
       if(!this.stroke&&(input.use||this.queued||!watching)){
          this.queued=false;this.last=this.t;this.stroke=.00001
          if(watching)r.emit('chirp')
       }
       if(this.stroke){
          const prev=this.stroke
          this.stroke=min(1,prev+dt/beat)
          if(prev<contact&&this.stroke>=contact){
             this.strikes[this.cuts]=this.t
             if(r.room==='kitchen')r.emit('cut',this.cuts+1)
             if(this.cuts===portions-2)this.strikes[portions-1]=this.t
          }
          if(this.stroke===1){
             this.stroke=0;this.cuts++
             if(this.cuts===portions-1)this.finish=this.t
          }
       }
    }
    this.position=lessonTime(this)
    this.move(this.position)
    if(this.finish){
       const done=this.t-this.finish
       if(done>=finishSlide&&done-dt<finishSlide){
          this.ready=true
          if(watching){this.offered=true;h.interrupt()}
       }
       if(done>2.977){
          this.active=false;this.position=null;this.move(null)
       }
    }
 }
}
