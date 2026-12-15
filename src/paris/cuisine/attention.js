import {base,chefs} from '../house/layout.js'
import {clamp,ease,mix} from '../../run.js'
const {hypot,atan2,abs,sin,cos,max,min}=Math
// Reach in metres, duration, initial startle, pleasure. A bottle landing
// is heard from another station. A taste needs a clear line of sight.
const cues={
 taste:[2.81,2.36,.31,1],flour:[2.27,2.29,.917,.518],
 splash:[3.69,2.48,.97,.051],bottle:[6.37,2.808,.863,0],
 rattle:[3.11,1.87,.734,0],bell:[7.75,1.686,.41,.524],
 serve:[8.217,2.29,.328,.947]
}
const beats=(age,a,b,c,d)=>ease(a,b,age)*(1-ease(c,d,age))
const positions=[null,chefs.baker,chefs.elder,chefs.commis]
export function notify(r,kind,source=r.pos,level=1,track=null){
 const events=r.interaction?.attention
 if(!events||!cues[kind])return
 const {x,y,z}=source
 const at=r.clock
 // Fuse the clinks in a single cascade. A single spilled bottle can
 // strike several surfaces before finally coming to rest.
 const last=events[kind]
 if(!track&&last&&at>=last.at&&at-last.at<.464&&last.level>=level)return
 events[kind]={x,y:y-base,z,kind,level,at,track}
}
export function reactions(r){
 const gestures=[null,null,null,null]
 const events=r.interaction?.attention
 if(!events)return gestures
 for(const [kind,event] of Object.entries(events)){
    const [radius,duration,startle,delight]=cues[kind]
    const now=r.clock-event.at
    if(now<0||now>duration+1.17){
       delete events[kind]
       continue
    }
    let airborne
    if(event.track?.body&&!event.track.stowed){
       const {position:p,velocity:v}=event.track.body
       const w=beats(now,.243,.421,1.137,1.613)
       // Eyes take a short beat to catch up to the bounce. Let the
       // glance return to its source before resuming the cooking pose.
       airborne={x:mix(event.x,p.x-.067*v.x,w),y:mix(event.y+.128,p.y-.067*v.y,w),
          z:mix(event.z,p.z-.067*v.z,w)}
    }
    for(let role=0;role<4;role++){
       if(role===0&&r.chef.mounted)continue
       const chef=positions[role]||r.chef
       const s=chef.sign||1,angle=role===0?chef.a:s<0?Math.PI:0
       const person=kind==='taste'
       const follow=person&&hypot(r.pos.x-event.x,r.pos.z-event.z)<.743
       const place=airborne||(follow?r.pos:event)
       const dx=place.x-chef.x,dz=place.z-chef.z
       const distance=hypot(dx,dz)
       const loud=kind==='bottle'||kind==='bell'||kind==='serve'
       if(distance>radius)continue
       const ahead=dx*sin(angle)+dz*cos(angle)
       const side=dx*cos(angle)-dz*sin(angle)
       if(!loud&&ahead<-.577)continue
       const age=now-.023*distance-[.01,.068,.131,.02][role]
       const weight=event.level*ease(radius,.344*radius,distance)
       const lift=beats(age,.004,.19,duration*.624,duration)
       const interest=weight*lift
       if(interest<.001||interest<=(gestures[role]?.interest||0))continue
       const turn=atan2(side,max(.091,ahead))
       const height=airborne?airborne.y:(follow?place.y-base:event.y)+.128
       const tilt=atan2([1.647,1.526,1.674,1.392][role]-height,max(.301,distance-.142))
       const jerk=beats(age,.016,.222,.302,.728)
       const pleased=beats(age,.413,.962,duration*.739,duration)*delight
       const mad=role===3&&kind!=='serve'
       const shake=sin(17.39*age+.392)*beats(age,.18,.346,.6,1.073)
       const flourish=beats(age,.487,.89,1.33,2.03)
       const squint=mad?.703*flourish:kind==='flour'?.742*jerk:.098*flourish
       const blink=beats(age,.036,.112,.164,.309)*(kind==='flour'?1:.64)*startle
       const gasp=startle*jerk
       const protest=mad?flourish*(.241+.306*abs(sin(age*12.773))):0
       const nod=pleased*sin(13.191*age)*.061
       const head=ease(.071,.34,age)*interest
       gestures[role]={interest,head,kind,age,
          yaw:clamp(turn*.763,-.987,.987)+shake*(mad?.072:.024),
          pitch:clamp(tilt*.823,-.53,.872)-.26*gasp+nod,
          twist:clamp(-.161*turn,-.158,.158)+.067*shake,
          stop:interest*(loud||mad?.938:.614),
          gaze:{x:clamp(turn*.347,-.384,.384),y:clamp(-tilt*.312,-.216,.241),
             focus:.049+.037*ease(2.6,.419,distance),surprise:clamp(gasp*1.25+.212*(1-flourish)),
             joy:mad?0:pleased,squint,blink,talk:clamp(.027+gasp*.649+protest+pleased*.267)}
       }
    }
 }
 return gestures
}
export function glance(pose,signal){
 if(!signal)return pose
 const {gaze,interest}=signal
 for(const k of ['x','y','focus','surprise','talk','joy','squint'])
    pose[k]=mix(pose[k]||0,gaze[k],interest)
 pose.flinch=gaze.blink*interest
 return pose
}

