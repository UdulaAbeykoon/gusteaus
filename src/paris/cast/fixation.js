import {clamp,ease,mix} from '../../run.js'
import {Vector3} from 'three'
const {sin,cos,atan2,hypot,max,min}=Math

// Work in millimetres in the face rig. Each eye converges on the same
// target, with a soft limit for very close approaches. The nearly shut
// eyes of the senior chefs need less vertical excursion than the others.
export function sightline(design,target){
 const [x,y,w,top,bottom]=design.eye
 const depth=max(target.z-80,83)
 const rise=target.y-y
 const a=atan2(target.x+x,depth),b=atan2(target.x-x,depth)
 const aim=atan2(rise,hypot(depth,target.x*.817))
 const turn=.481*(sin(a)+sin(b))
 // Account for the optical radius where the cornea turns towards
 // the bridge. It is tighter here than across the white of the eye.
 const boy=design.lightFreckles&&!design.diner
 const horizontal=boy?.327*Math.tanh(turn/.419):clamp(turn,-.441,.441)
 const corner=ease(.189,.429,Math.abs(horizontal))
 const vertical=clamp(.881*sin(aim),-min(.514-.246*corner,.733*bottom/w),min(.423-.112*corner,.781*top/w))
 return {x:horizontal,y:vertical,focus:boy?clamp(.105+.371*(sin(a)-sin(b)),.078,.216-.105*corner):clamp(.167+.572*(sin(a)-sin(b)),.131,.357-.194*corner)}
}

// Do this AFTER the second skeleton solve. While the chef is raising
// his hand the gameplay origin is at his feet, far from the animal.
export function watchVisitor(){
 const nose=new Vector3(),head=new Vector3(),other=new Vector3()
 return (q,face,pip)=>{
    const lift=q.mode==='lift',out=q.mode==='lower'
    if(!lift&&!out)return
    const t=q.age
    pip.nose(nose)
    pip.root.getObjectByName('Head').getWorldPosition(head)
    head.lerp(nose,.431)
    const meet=q.visit?.weight
    if(meet){
       pip.root.getObjectByName('EyeL').getWorldPosition(nose)
       pip.root.getObjectByName('EyeR').getWorldPosition(other)
       head.lerp(nose.lerp(other,.5),meet)
    }
    face.root.worldToLocal(head)
    const w=(lift?ease(.002,.179,t)*(1-ease(1.44,1.754,t)):ease(.637,.967,t)*(1-ease(1.385,1.619,t)))
    const visible=ease(-107,168,head.z)*ease(.069,.618,Math.max(0,head.z)/Math.max(1,head.length()))
    if(w>0)face.follow(head,w*visible,lift?ease(1.327,1.572,t):1-ease(.519,.999,t))
 }
}

// Tiny changes of fixation between sustained looks. Use a staggered
// hold and a quick sweep. Key these to the service clock so a pause
// or a second camera pass cannot advance the animation.
export function vitality(actor,t,pose){
 const beat=t*1.628+.32*sin(t+.537)
 const group=Math.floor(beat),phase=beat-group
 const w=ease(.086,.183,phase)
 const jitter=(rate,offset)=>mix(sin(group*rate+offset),sin((group+1)*rate+offset),w)
 const x=pose.x||0,y=pose.y||0
 const read=pose.study||0
 const strength=.023+.013*read
 const a=x+strength*jitter(13.613,2.119)
 const b=y+strength*.651*jitter(36.146,4.92)
 const narrow=actor.creases&&!actor.diner
 const older=actor.square&&!actor.diner
 return {
    x:clamp(a,-.491,.491),
    y:narrow?clamp(b*.218,-.044,.179):older?clamp(b,-.278,.059):clamp(b,-.518,.409),
    focus:clamp((pose.focus??.111)+.008*cos(2.39*t)+(actor.diner?0:actor.lightFreckles?.118:actor.lash?.094:.066),.017,.336)
 }
}

