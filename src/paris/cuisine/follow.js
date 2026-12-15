import {Vector3} from 'three'
import {ease,clamp,mix} from '../../run.js'
import {walkerToRoom} from './serviceFloor.js'
import {covers} from './tableside.js'
import {base,pass} from '../house/layout.js'
const {sin,cos,tanh}=Math
const v=(x,y,z)=>new Vector3(x,base+y,z)
const up=new Vector3(0,1,0)
function frame(site,u,h,w){
 const {x,z}=walkerToRoom(site.frame,u,w)
 return v(x,h,z)
}

// These are lenses on the live service, driven by the waiter's footsteps.
// The player's controls offset the framing. No action or character is
// replayed and leaving the view never advances or resets the clock.
export function servingLens(r,cam,runner,tall){
 const anchor=r.cooking.following
 const p=runner.advance(r),q=p.q
 const cup=p.cup.clone().applyAxisAngle(up,p.yaw).add(v(p.x,0,p.z))
 const lean=p.bend+p.lean
 const road=anchor.ticket.road,site=road?.site
 let view,eye,aim,field,margin=.19
 if(q<8.733){
    view='pass'
    const f=ease(.978,7.43,q)
    const pull=ease(3.481,7.931,q)
    eye=v(-7.463-.104*f,1.482+.113*f,3.559-.562*f)
    aim=v(-7.278-.291*pull,1.409-.159*lean,1.588-.412*pull)
    field=42.16+12*tall
    margin=.151
 }else if(q<20.819){
    view='aisle'
    const travel=ease(8.8,20.19,q)
    if(road){
       // Stay ahead of the plate, including around the ends of the aisle.
       // A higher second angle keeps the lamp shades below the camera.
       const step=r.cooking.orders.foot
       const lead=road.route(step+1.52),back=road.route(step-.37)
       const yaw=Math.atan2(lead.x-back.x,lead.z-back.z)
       const high=road.extra?ease(14.13,15.73,q)-ease(18.06,20.74,q):0
       const distance=1.631-.136*travel+.522*high
       const side=-.183+.341*travel-.358*high
       eye=v(p.x+distance*sin(yaw)+side*cos(yaw),1.431+.596*high,p.z+distance*cos(yaw)-side*sin(yaw))
       aim=v(p.x,1.462,p.z).lerp(cup,.301+.184*high)
       field=41.6+9.4*tall
    }else{
       eye=v(p.x-1.625+.27*travel,1.313+.139*travel,.307+.394*travel)
       aim=v(p.x-.114,1.455,p.z+.011).lerp(cup,.295)
       field=42.31+9.4*tall
    }
    margin=.118
 }else if(q<27.119){
    view='table'
    const f=ease(20.82,28.911,q)
    eye=v(-15.726+.37*f,1.523+.154*f,.171+.092*f)
    aim=v(-14.016,1.253-.096*f,1.287+.14*f)
    field=39.92+21.61*tall
 }else if(q<32.271){
    view='bowl'
    const f=ease(27,32.61,q)
    eye=v(-14.468-.124*f,1.367-.185*f,1.366+.079*f)
    aim=v(-14.017,.867+.123*f,1.581-.037*f)
    field=40.8+12.29*tall
    margin=.108
 }else if(q<45.653){
    view='taste'
    const f=ease(34.593,39.33,q),end=ease(41.41,47.18,q)
    eye=v(-14.728+.254*f-.146*end,1.329+.031*f-.127*end,1.621+.09*f)
    aim=v(-13.936+.183*f-.079*end,1.111+.179*f-.042*end,1.46-.133*f)
    field=51.81-14.32*f+5*end+8.4*tall
    margin=.149
 }else{
    // Cut on the diner's eyeline. The same server continues past the
    // guests in the background while they trade a look over the lamp.
    view='friends'
    const a=ease(45.46,49.93,q)
    eye=v(-14.126-.177*a,1.279+.021*a,3.003+.159*a)
    aim=v(-14.468-.051*a,1.148-.054*a,1.319+.14*a)
    field=55.73-2.468*a
    margin=.092
    if(tall){
       const near=v(-14.241-.089*a,1.388-.041*a,1.294+.068*a)
       const centre=v(-15.121,1.172-.044*a,1.714)
       eye.lerp(near,tall);aim.lerp(centre,tall)
       field+=3.228*tall
    }
 }
 if(site&&view==='table'){
    const f=ease(20.82,26.45,q),side=site.guest==='oscar'?1:-1
    eye=frame(site,.089+.099*f,1.826+.187*f,1.714-.313*f)
    aim=frame(site,.481*side*(1-f)+.272*f,1.356-.209*f+.115*(ease(21.06,24.49,q)-ease(25.14,26.891,q)),.067+.246*f)
    field=47.15+12.19*tall
    margin=.093
 }else if(site&&view==='friends'){
    const a=ease(45.46,49.93,q)
    const close=site.guest==='man'
    if(close){
       eye=frame(site,-1.131-.157*a,1.554-.096*a,.399+.167*a)
       aim=frame(site,.376,1.219-.012*a,.949+.059*a)
    }else{
       eye=frame(site,-1.558-.136*a,1.455-.117*a,-.076+.104*a)
       aim=frame(site,-.126,1.16+.026*a,.927+.07*a)
    }
    field=(close?52.183:53.76)-1.632*a
    // On a narrow screen cut to the person answering over the lamp.
    // Move along the edge of the table, clear of the shade and her menu.
    if(tall){
       const shoulder=frame(site,.034-.146*a,1.428-.043*a,.207+.119*a)
       const listener=frame(site,close?.16:-.806,1.188+.023*a,close?1.712:1.641)
       eye.lerp(shoulder,tall);aim.lerp(listener,tall)
       field-=12.29*tall
    }
    margin=.077
 }else if(site&&q>=20.819){
    const home=covers[0]
    const rot=site.seat.a-home.seat.a
    for(const pos of [eye,aim]){
       const x=pos.x-home.x,z=pos.z-home.z
       pos.x=site.x+x*cos(rot)+z*sin(rot)
       pos.z=site.z-x*sin(rot)+z*cos(rot)
    }
    if(view==='taste')aim.y+=.084
 }
 if(!site&&view==='table')aim.lerp(cup,tall*(.61-.191*ease(20.82,28.911,q)))
 const orbit=eye.clone().sub(aim)
 orbit.applyAxisAngle(up,margin*tanh((anchor.yaw-r.yaw)*2.166))
 orbit.y+=orbit.length()*.16*tanh(2.77*(r.pitch-anchor.pitch))
 orbit.multiplyScalar(clamp(r.zoom/anchor.zoom,.89,1.201))
 cam.position.copy(aim).add(orbit)
 cam.lookAt(aim)
 cam.fov=field
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 const cut=anchor.view!==view
 anchor.view=view
 const room=aim.x<pass?'dining':'kitchen'
 const listener=anchor.listener??(anchor.listener={})
 listener.x=cam.position.x;listener.y=cam.position.y;listener.z=cam.position.z
 listener.yaw=Math.atan2(-orbit.x,orbit.z);listener.room=room
 return {focus:orbit.length(),aim,cut,room}
}
