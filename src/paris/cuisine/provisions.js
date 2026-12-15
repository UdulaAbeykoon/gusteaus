import {base} from '../house/layout.js'
import {flavours} from './stations.js'
import {simmering} from './stock.js'
import {ease,clamp,mix} from '../../run.js'
const {abs,hypot,sin,cos,atan2,max,sqrt}=Math
const diff=a=>atan2(sin(a),cos(a))

// Follow a single vegetable from the rat's incisors to the saucepan.
export {pieceRadius} from './stations.js'
export const ratRelease=.437,hatRelease=.743
export const hatFinish=1.67
export function provisions(r,prompt){
 const h=r.interaction
 if(!h.provision){
    if(!h.flight&&prompt?.type==='taste'&&(prompt.side||prompt.round||prompt.key==='block'||prompt.cap!==undefined)){
       const {extra,...source}=prompt
       prompt.extra={...source,collect:true,button:'Carry',label:'Carry a slice'}
    }
    return prompt
 }
 const {food}=h.provision,name=flavours[food].name.toLowerCase()
 const {x,y,z}=r.pos
 const eat={type:'taste',fromMouth:true,round:h.provision.round,cap:h.provision.cap,plate:h.provision.plate,x,y:y-base,z,food,button:'Eat',label:'Eat '+name}
 // Prefer a nearby pot in the forward half of the view. Respect the
 // height of each shelf so a slice cannot pass through a bench.
 let best=null,cost=1
 if(r.room==='kitchen'){
    for(const site of simmering){
       const dx=site.x-x,dz=site.z-z,d=hypot(dx,dz)
       const height=y-base-site.rim
       if(height< -site.height-.067||height>.182||d>site.radius+.487)continue
       const turn=abs(diff(atan2(dx,-dz)-r.facing))
       const score=d-site.radius+.081*turn
       if(score<cost){best=site;cost=score}
    }
 }
 if(best){
    const {x,y,z}=best
    return {type:'pitch',x,y,z,site:best,food,label:'Add '+name+' to pot',button:'Add',extra:eat}
 }
 if(!prompt||prompt.type==='taste')return eat
 if(!prompt.extra||prompt.extra.type==='taste')prompt.extra=eat
 return prompt
}

export function tossSlice(r,site,fromHat=false){
 const h=r.interaction
 if(!h.provision||h.flight)return
 const {food}=h.provision
 const a=fromHat?Math.PI-r.chef.a:r.facing
 const inPot=r.broth.inside===site
 const toward=atan2(r.pos.x-site.x,r.pos.z-site.z)
 const angle=toward+(inPot?2.536:.516)
 const rad=site.radius*(inPot?.637:.361)
 const x=rad*sin(angle),z=rad*cos(angle)
 const source=fromHat?{x:r.chef.x+.126*sin(a),y:base+1.949,z:r.chef.z-.126*cos(a)}:
    {x:r.pos.x+.061*sin(a),y:r.pos.y+.177,z:r.pos.z-.061*cos(a)}
 const dy=source.y-base-site.y
 const apex=max(0,-dy,site.rim-site.y-dy)+(fromHat?.079:inPot?.104:.142)
 const duration=sqrt(apex/4.905)+sqrt((apex+dy)/4.905)
 h.flight={site,food,round:h.provision.round,cap:h.provision.cap,plate:h.provision.plate,x,z,duration,source,fromHat,age:0}
 h.provision=null
 r.emit('flick',food)
}

// With the endpoints pinned, integrate the parabola analytically. The
// renderer can replace the estimated launch point with the posed jaw.
export function arcAt(f,start=f.source,age=f.age){
 const {site,x,z,duration}=f,u=clamp(age/duration)
 return {x:mix(start.x,site.x+x,u),z:mix(start.z,site.z+z,u),
    y:mix(start.y,base+site.y,u)+4.905*duration*duration*u*(1-u)}
}
export function simmerSlice(r,dt){
 const h=r.interaction,f=h.flight
 if(!f)return
 const {site,x,z,food,duration}=f
 f.age+=dt
 if(f.age<duration)return
 const pot=r.cooking.pans[site.i],flow=r.broth.pans[site.i]
 const phase=atan2(x,z)-flow.turn*.821-flow.drift
 const piece={phase,rad:hypot(x,z)/site.radius,food,at:r.clock}
 if(f.cap!==undefined)piece.cap=f.cap
 if(f.round)piece.round=f.round
 pot.pieces.push(piece)
 if(pot.pieces.length>6)pot.pieces.shift()
 pot.heat*=.961;pot.stir=0;pot.seasoning=null
 r.broth.splash(r,site,x,z,f.fromHat?.624:.481)
 if(r.room==='kitchen')r.emit('added',flavours[food].name)
 h.flight=null
}

export function throwPose(r,c,dt){
 const t=c.t
 const w=ease(.019,.293,t)*(1-ease(.647,.96,t))
 r.facing=c.facing+diff(c.angle-c.facing)*ease(.007,.329,t)
 r.stand=mix(r.stand,1,w)
 const dip=ease(.06,.294,t)*(1-ease(.283,.419,t))
 r.bend=mix(r.bend,.661*dip,w)
 c.look=.797*ease(.294,.452,t)*(1-ease(.503,.717,t))
 r.noseTurn*=1-w
 r.surprise=.43*ease(.33,.39,t)*(1-ease(.406,.52,t))
 if(t>=ratRelease&&t-dt<ratRelease)tossSlice(r,c.site)
}

