import {clamp,mix,ease} from '../../run.js'
import {base} from '../house/layout.js'

// Dimensions of the sprung silver spoon, in drawer coordinates.
// The heel rests in a clip at the back and the bowl flexes down
// into a recess in the velvet. Movement switches to free flight as
// the feet unload. Air control and all ceiling checks remain live.
export const lever={x:0,z:-.31,y:.048,arm:.188}
export const throwAt=.752
const {PI,cos,sin,atan2,exp,abs,hypot,max,min}=Math
const angle=x=>atan2(sin(x),cos(x))
export function flex(t){
 if(t<0)return 0
 if(t<throwAt){
    const visit=ease(.219,.342,t)*(1-ease(.341,.432,t))
    return .069*visit+.218*ease(.448,.707,t)-.506*clamp((t-.7)/.052)**3
 }
 const u=t-throwAt
 return -exp(-12.47*u)*(.288*cos(46*u)+.491*sin(46*u))
}
export function bowlAt(t){
 const a=flex(t)
 return {y:lever.y-lever.arm*sin(a),z:lever.z+lever.arm*cos(a)}
}

export function windUp(r,c,input){
 const {drawer:s,t,origin:o}=c
 const u=clamp(t/.344),v=ease(0,1,u)
 const w=bowlAt(min(t,throwAt))
 const dx=s.x+s.u*(s.reach+w.z),dz=s.z+s.v*(s.reach+w.z)
 const dip=ease(.405,.681,t)*(1-ease(.685,.752,t))
 r.pos.x=mix(o.x,dx,v)
 r.pos.y=mix(o.y,base+s.y+w.y,v)+.081*4*u*(1-u)
 r.pos.z=mix(o.z,dz,v)
 r.vel.x=r.vel.y=r.vel.z=0
 r.facing=c.facing+angle(atan2(-s.u,s.v)-c.facing)*ease(0,.472,t)
 r.groundY=r.pos.y;r.ground=true;r.speed=0
 r.bend=dip*.888;r.surprise=ease(.144,.571,t)
 r.stand=1-.642*dip
 r.landing=.369*ease(.211,.352,t)*(1-ease(.373,.432,t))
 r.jumpBuffer=r.coyote=0;r.wall=null;r.walling=false
 if(t>=throwAt){
    const speed=s.row<0?1.418:1.733
    r.ground=false;r.fallTime=.019
    r.vel.y=6.133
    r.vel.x=-s.u*speed;r.vel.z=-s.v*speed
    r.speed=speed;r.stand=.316;r.bend=0
    r.emit('twang')
    r.interaction.interrupt()
 }
 return true
}


export function springSurface(c,x,z){
 const s=c.drawer,a=flex(c.t)
 const X=((x-s.x)*s.v-(z-s.z)*s.u)*.56/(s.w-.034)
 const d=(x-s.x)*s.u+(z-s.z)*s.v-s.reach-lever.z
 const delta=d/cos(a)-lever.arm
 const r=hypot(X/.06,delta/.069)
 if(r>1.096)return null
 const h=.0028*r*r+.016*r**6
 return base+s.y+lever.y+(h-sin(a)*d)/cos(a)
}

