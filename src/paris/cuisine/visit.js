import {ease,clamp,mix} from '../../run.js'
const {sin,cos,exp,max}=Math

// A tap always makes the original uninterrupted transfer. Holding the
// control through the landing lets the chef wait as long as the player
// wants. Only the flight clock holds. The two performances stay live.
export const palmTime=1.113
// Common offsets keep both palms in contact through each breath.
export function palmCentre(v,t,s){
 return {x:-s*(.213+.007*cos(t*1.742)-.008*v.look),y:1.381+.006*sin(t*2.166)+.004*v.reply,z:.347+.005*sin(t*1.47)-.023*v.near}
}
export function visit(q,r,dt,input){
 if(r.cooking.carry||q.mode!=='lift')return
 if(!q.visit&&q.age>=.491&&q.age<=.716&&input.hat){
    q.visit={age:0,weight:0,call:9,count:0,reply:0,release:0,look:0,near:0,hold:true,approach:0,brush:0,contact:9}
 }
 const v=q.visit
 if(!v)return
 v.age+=dt
 v.call+=dt
 if(!input.hat)v.hold=false
 const lean=v.hold&&v.age>=1.072&&(input.z>.381||input.sniff)
 const lifting=v.approach>0
 v.approach=clamp(v.approach+dt*(lean?1/.547:-1/.324))
 v.brush=ease(0,1,v.approach)
 v.contact+=dt
 if(v.brush>.989&&!v.nose){
    v.nose=true;v.contact=0
    r.emit('touchNoses')
 }else if(v.brush<.32)v.nose=false
 if(!v.hold&&!lifting)v.release+=dt
 const rise=ease(.116,.978,v.age)
 const fall=1-ease(.113,.937,v.release)
 const weight=v.weight=rise*fall
 v.free=ease(0,.347,v.age)*(1-ease(.409,.985,v.release))
 v.support=ease(.362,1.037,v.age)*(1-ease(0,.519,v.release))
 if(q.age>=palmTime&&v.release<.897)q.age=palmTime
 const drive=1-exp(-dt*7.386)
 v.look=mix(v.look,clamp(input.x||0,-1,1)*(1-v.brush),drive)
 v.near=mix(v.near,clamp(input.z||0,-1,1),drive)
 v.reply=weight*ease(.049,.243,v.call)*(1-ease(.609,1.182,v.call))
 if(v.release>.988)q.visit=null
}
export function chirrup(q,r){
 const v=q.visit
 if(!v||!v.hold||v.weight<.72||v.call<.881)return false
 v.call=0;v.count++
 r.emit('chirp')
 return true
}

export function greeting(q,signals,t){
 const v=q.visit
 if(!v)return
 const w=v.weight,a=v.call
 const delight=ease(.222,.451,a)*(1-ease(.779,1.173,a))
 const listen=ease(.022,.197,a)*(1-ease(.226,.412,a))
 const smile=.497+.066*sin(2.061*t)+.238*delight
 const laugh=delight*(.233+.14*cos((a-.452)*22.41))
 const speak=.297+.037*sin(2.314*t)+.104*listen+laugh
 signals.joy=mix(signals.joy,clamp(smile),w)
 signals.talk=mix(signals.talk,speak,w)
 signals.squint=mix(signals.squint,.011+.25*delight+.127*v.brush,w)
 signals.surprise=mix(signals.surprise,.328+.439*listen-.103*delight,w)
 signals.quirk=mix(signals.quirk,-q.side*(.27+.097*cos(t*1.993)+.524*listen),w)
 const happy=ease(-.061,.139,v.contact)*(1-ease(.444,.629,v.contact))
 signals.joy=mix(signals.joy,.813,v.brush)
 signals.talk=mix(signals.talk,.126+.172*delight,v.brush)
 signals.surprise=mix(signals.surprise,.149+.263*listen,v.brush)
 const blink=max(v.brush*happy,w*.891*ease(.421,.503,a)*(1-ease(.527,.646,a)))
 if(blink>.001)signals.blink=max(signals.blink||0,blink)
}

