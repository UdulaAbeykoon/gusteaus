import {Vector3} from 'three'
import {ease,clamp,mix} from '../../run.js'
import {kitchen,chefs,base} from '../house/layout.js'
import {warmer,maple} from '../house/mise.js'
import {visitor} from '../cuisine/champignons.js'
import {landing} from '../cuisine/serviceFloor.js'

// Bookmarks use the live kitchen, including the chef's current location.
// Each arrival has to work with ordinary ground contact and reach checks.
export const brigade={
 linguini:{label:'Linguini',job:'Climb in',hint:'Climb into his hat to cook'},
 colette:{label:'Colette',job:'Mushrooms',hint:'Slice mushrooms with Colette',actor:chefs.baker,place:visitor,yaw:-.864,pitch:.176,
    eye:[2.695,1.346,3.842],aim:[1.735,1.206,2.993],field:46,tall:3},
 horst:{label:'Horst',job:'Stockpot',hint:'Ride the ladle in Horst’s pot',actor:chefs.elder,
    place:{x:warmer.x-.128,z:warmer.z+.209,y:base+warmer.h},yaw:1.917,pitch:.169,
    eye:[-2.117,1.328,-6.415],aim:[-1.393,1.301,-6.035],field:66,tall:11},
 skinner:{label:'Skinner',job:'Tug of war',hint:'Tug on Skinner’s chives',actor:chefs.commis,
    place:{x:maple.x-.021,z:maple.z-.057,y:base+warmer.h+maple.h},yaw:2.031,pitch:.164,
    eye:[-4.949,1.328,-6.307],aim:[-3.958,1.312,-5.921],field:55,tall:20}
}

export function meeting(r,name){
 const {actor=r.chef,place,pitch}=brigade[name]
 if(!place&&actor.gap(kitchen)<1.34)return kitchen
 const point=place||landing(r,actor)
 if(!point)return null
 const yaw=Math.atan2(actor.x-point.x,point.z-actor.z)
 return {...point,yaw:brigade[name].yaw??yaw,facing:yaw,pitch:pitch??(point.y<base+.531?-.684:-.391)}
}

export function visitChef(r,name){
 const ride=name==='linguini'
 if(ride&&(r.chef.inControl||r.chef.mode==='lift'))return true
 const pos=meeting(r,name)
 if(!pos)return false
 r.warp(name,pos)
 if(ride)return r.chef.board(r)
 r.introduction={name,weight:1}
 r.interaction.scan(r)
 return true
}

// A short two-shot can see past the wall, the stack of plates and the
// hanging pans. Give the boom back on the first step, look or gesture.
export function leaveChef(r,dt,input){
 const shot=r.introduction
 if(!shot)return
 const {place}=brigade[shot.name],h=r.interaction
 const travel=Math.hypot(r.pos.x-place.x,r.pos.z-place.z,r.pos.y-place.y)
 if(shot.weight===1&&!h.current&&!h.balance&&!h.reprimand&&!r.chef.mounted&&
    !r.manual&&!r.jumpBuffer&&!r.broth.dive&&!input.sniff&&!input.x&&!input.z&&travel<.025)return
 shot.weight=Math.min(shot.weight-dt*(r.manual?4.672:2.168),1-clamp(travel/.416))
 if(shot.weight<=0||r.chef.mounted)r.introduction=null
}
const frameAim=new Vector3(),frameEye=new Vector3()
export function greetLens(cam,frame,target,r,tall){
 const {name,weight}=r.introduction
 const {eye,aim,field,tall:extra}=brigade[name]
 const w=ease(0,1,weight)
 frameEye.fromArray(eye);frameEye.y+=base
 frameAim.fromArray(aim);frameAim.y+=base
 if(name==='horst')frameAim.z-=.03*tall
 if(name==='skinner'){frameAim.z-=.002*tall;frameAim.y+=.008*tall}
 cam.position.lerp(frameEye,w)
 frameAim.lerp(target,1-w)
 cam.lookAt(frameAim)
 cam.fov=mix(cam.fov,field+extra*tall,w)
 frame.x*=1-w;frame.y*=1-w
 return frameAim
}
