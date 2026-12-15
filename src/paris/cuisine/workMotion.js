import {Vector3,Quaternion,Euler} from 'three'
import {mix,clamp,ease} from '../../run.js'
import {pipingPose} from './sauceSpoon.js'
import {spoonReach} from './bouillonFlow.js'
import {assess} from './gouter.js'
import {block,slices,beat,passBell,ready,pourTime,finishTime,saltTime} from './stations.js'
import {crepeMotion} from './crepeMotion.js'
import {confitMotion} from './confitMotion.js'
import {manchon} from '../house/grip.js'
import {serviceAge,setDown} from './tableside.js'
import {diff,relativeTo} from './serviceFloor.js'
const V=(x,y,z)=>new Vector3(x,y,z),Y=V(0,1,0)
const {PI,sin,cos,abs,hypot,min,max}=Math
const pose=(hand,along,normal,elbow,shape)=>({hand,along,normal,elbow,shape})
export const sliceAt=-.047
function balance(point,rotation){
 const along=V(0,.017,1).applyQuaternion(rotation),normal=V(0,1,-.017).applyQuaternion(rotation)
 const contact=point.clone().addScaledVector(along,-.023).addScaledVector(normal,.016)
 return pose(contact,along,normal,V(1.25,-.93,-.28),'plateau')
}

export function score(c){
 const t=c.state==='slice'?c.age/beat:0
 const down=ease(.046,.389,t)*(1-ease(.457,.939,t))
 const gather=c.state==='gather'?clamp(c.age/1.19):c.cutting&&c.state==='release'?1:0
 const press=ease(.023,.391,gather)*(1-ease(.713,.911,gather))
 const jump=ease(.334,.729,gather)
 const delta=c.time-c.sliceAt
 const previous=c.state==='slice'&&!c.stroke?1:0
 const count=previous?c.chops-1:c.chops
 const advance=count+previous*ease(.548,.978,t)
 return {t,down,gather,press,jump,advance,delta}
}

// Approach with the palm flat. Shift the weight onto the thumb and
// rim before the plate meets the linen, then slide the fingers clear.
function present(q,c,t){
 const site=c.active,u=serviceAge(c)
 const {x,z}=relativeTo(q,site)
 const down=ease(.042,setDown,u),pull=ease(.724,1.353,u),free=ease(1.347,2.364,u)
 const bow=ease(.011,1.133,u)*(1-ease(1.369,2.379,u))
 const turn=ease(1.231,2.679,u)
 const watching=ease(2.151,3.448,u)
 const delight=ease(6.437,7.583,u)*(1-ease(8.813,10.019,u))
 const courtesy=ease(7.819,8.097,u)*(1-ease(8.171,8.672,u))
 const breath=sin(t*2.21)
 const target=V(x,site.y,z)
 const point=V(.274,1.163+.004*sin(3.64*t),.367)
 point.lerp(target,down)
 point.y+=.058*sin(PI*down)
 point.z+=.043*sin(PI*down)
 const swivel=new Quaternion()
 const left=balance(point,swivel)
 // Slide a custom garnish round on the supporting palm as the
 // plate settles. The bottom of the drawing points at the guest.
 if(c.carry?.art)swivel.setFromAxisAngle(Y,diff(site.seat.a,q.a)*ease(.049,1.202,u))
 // Guide the near edge after most of the descent. Keep the wrist
 // above the cloth until the fingertips are clear of the china.
 left.hand.add(V(.086*pull,.071*pull,-.161*pull))
 left.elbow.set(.381,-.876,-1.23)
 left.elbow.lerp(V(.211,-1.029,-1.213),free)
 left.along.lerp(V(-.73,-.188,.914),pull)
 left.normal.lerp(V(-.729,.591,-.498),pull)
 left.hand.lerp(V(.137,1.049+.012*breath,.239),free)
 left.along.lerp(V(-.697,.31,.491),free)
 left.normal.lerp(V(-.411,-.063,-.941),free)
 if(free>.57)left.shape='douce'
 const address=ease(.216,1.116,u)*(1-ease(1.434,2.643,u))
 const right=pose(V(-.247,.793+.017*breath,.117).lerp(V(-.169,.821,.211),address),
    V(.268,-.759,.526),V(.726,-.044,-.561),V(-.41,-1,-1.362),'douce')
 right.hand.lerp(V(-.065,1.093+.013*breath,.236),watching)
 right.along.lerp(V(.658,.442,.186),watching)
 right.normal.lerp(V(.246,-.131,-1),watching)
 const seat=relativeTo(q,site.seat)
 const focus=point.clone().lerp(V(seat.x-.091,1.183,seat.z+.119),turn)
 return {
    a:c.alpha,point:focus,lean:.099+.537*bow+.081*courtesy+.017*breath,braced:.014+.149*bow,
    twist:.078-.066*bow+.218*turn,nod:.219+.116*bow+.077*courtesy-.117*turn,sway:-.04*bow,
    left,right,turn:turn*.42,delight,thanks:watching,
    bowl:c.plating?{pos:point,q:swivel,dish:c.carry,meal:true,table:true}:null
 }
}

export function manualWork(q,c,t){
 if(!c)return
 if(c.active?.type==='table')return present(q,c,t)
 if(c.griddle)return crepeMotion(q,c,t,balance)
 if(c.braising)return confitMotion(q,c,t,balance)
 const station=c.offering?null:c.active
 const stand=c.alpha
 const dish=c.carry
 const leftBowl=!!dish||!!c.current&&c.state==='ladle'||c.state==='gather'
 const action={a:stand,lean:0,nod:0,sway:0,twist:0,braced:0,point:null}
 const swivel=new Quaternion()
 let receptacle=V(.274,1.163+.004*sin(3.64*t),.367)
 let carry=leftBowl
 const mirror=V(1,0,0)
 if(station===block){
   const {x,z}=relativeTo(q,block)
   const k=score(c)
   const {down,gather,jump,press}=k
   action.cut=k
   const y=block.y+.00031
   const high=.118-down*.118
   const blade=V(x+sliceAt,y+high,z+.006)
   const shift=ease(0,.291,gather)
   const slide=ease(.242,.71,gather)
   const rake=V(x-.221+.228*slide,y+.014+.19*slide,z+.039-.089*slide)
   blade.lerp(rake,shift)
   const turn=-.091*(1-down)
   const rotation=new Quaternion().setFromEuler(new Euler(turn,.018*(1-down),-.022-.93*press,'YXZ'))
   const palm=V(0,.042,-.151).applyQuaternion(rotation).add(blade)
   action.tool={pos:blade,q:rotation,kind:'cut',visible:stand>.53&&gather<.868}
   action.right=pose(palm,manchon.along.clone().applyQuaternion(rotation),manchon.normal.clone().applyQuaternion(rotation),V(-1.063,.076,-.44),'manche')
   action.sway=-.013*down
   action.twist=.058-.216*press
   action.lean=.427+.057*down-.17*jump
   action.nod=.39+.081*down-.033*press
   action.braced=.084+.023*down
   action.point=V(x+sliceAt,block.y+c.food.r,z)
   if(gather>.019||c.state==='release'){
      receptacle.set(.164,1.022+.193*jump,.494-.154*jump)
      swivel.setFromAxisAngle(V(0,0,1),.284*press)
   }else{
      // The free hand rests behind the last uncut section.
      const length=c.food.length/slices
      const edge=sliceAt+max(.046,length*(slices-k.advance-.74))
      action.left=pose(V(x+edge-.006,y+.024+c.food.r*.876,z-.023),
         V(-.213,-.324,1),V(0,-1,-.12),V(.91,-.38,-1.061),'repos')
      carry=false
   }
 }else if(station?.type==='pot'){
    const site=relativeTo(q,station),y=station.y
    const c0=V(site.x,y,site.z)
    const pour=c.state==='pour',season=c.state==='season',scoop=c.state==='ladle'
    const a=c.angle
    const rad=station.radius*spoonReach(c)
    const release=ease(.423,.93,c.age)
    action.point=c0
    action.lean=.417+.042*sin(a)*c.motion
    action.twist=.059+.113*cos(a)*c.motion
    action.sway=.057*sin(a)*c.motion
    action.nod=.218+.09*c.motion
    action.braced=.057
    if(c.piping){
       pipingPose(c,action,receptacle,t)
    }else if(pour){
       const reach=ease(.047,.497,c.age)*(1-ease(.821,1.246,c.age))
       const tilt=ease(.273,.756,c.age)*(1-ease(.809,1.209,c.age))
       receptacle.lerp(V(site.x+.146,y+.205,site.z-.088),reach)
       swivel.setFromAxisAngle(V(0,0,1),1.838*tilt)
       action.lean+=.097*reach
       action.pouring=tilt
       action.right=pose(V(-.229,y+.124,.443),V(.36,.09,1),V(.13,-1,.094),V(-1,-.53,-.21),'douce')
    }else if(season){
       const reach=ease(0,.264,c.age)*(1-ease(.566,saltTime,c.age))
       const X=site.x-.036+.037*cos(c.age*23.6),H=y+.249+.016*sin(c.age*31.73)
       action.right=pose(V(X,H,site.z-.083).lerp(V(-.206,1.198,.422),1-reach),V(.06,-.516,1),V(.27,-1,-.133),V(-1,.31,-.37),'potage')
       action.garnish=reach
    }else{
       const dip=scoop?ease(.136,.69,c.age):0
       const serve=scoop?ease(.503,1.019,c.age):0
       const cup=scoop?ease(.808,1.16,c.age):0
       if(scoop)receptacle.set(.174,1.245,.453)
       const point=scoop?c0.clone().lerp(receptacle.clone().add(V(-.016,.135,.023)),serve):
          V(site.x+rad*sin(a),y-.027+.008*cos(a*2),site.z+rad*cos(a))
       if(scoop)point.y+=.221*sin(dip*PI*.561)*(1-serve)
       const axis=V(-.243-.184*sin(a),.719+.13*cos(a),-.676-.061*cos(a)).normalize()
       if(scoop)axis.lerp(V(-.91,.401,-.412).normalize(),serve).normalize()
       const rotation=new Quaternion().setFromUnitVectors(Y,axis)
       rotation.multiply(new Quaternion().setFromAxisAngle(Y,.213+.416*sin(a)-1.387*cup))
       action.tool={pos:point,q:rotation,kind:scoop?'ladle':'spoon',visible:stand>.416,load:scoop?ease(.068,.237,c.age)*(1-ease(.989,1.269,c.age)):0}
       const fingers=V(1,0,0).cross(axis).normalize().applyAxisAngle(axis,.419)
       const normal=axis.clone().cross(fingers)
       action.right=pose(point.clone().addScaledVector(axis,.333),fingers,normal,V(-1,-.713,-.41),'grip')
    }
    if(!carry)action.left=pose(V(site.x+station.radius+.093,station.rim-.06,site.z-.159),V(.059,-.1,1),V(0,-1,-.11),V(.97,-.64,-.413),'douce')
    if(c.sample)assess(action,c.sample,t)
 }else if(station===passBell){
    const site=relativeTo(q,station)
    action.point=V(site.x,station.y,site.z)
    const serve=ease(.028,.856,c.age)
    receptacle.lerp(action.point,serve)
    receptacle.y+=.041*sin(PI*serve)
    action.lean=.374
    action.nod=.316
    action.braced=.093
    const button=relativeTo(q,{x:station.bellX,z:station.bellZ})
    const ring=ease(.611,.949,c.age)*(1-ease(.952,1.217,c.age))
    action.right=pose(V(-.231,1.163,.391).lerp(V(button.x,station.y+.106,button.z-.096),ring),
         V(.028,-.273,1),V(.039,-1,-.132),V(-1,-.382,-.948),'ligne')
 }else if(carry){
    const wave=sin(q.stride*2)
    receptacle.y+=.013*wave*ease(0,1.146,q.speed)
    action.lean=.061
 }
 if(carry){
    action.bowl={pos:receptacle,q:swivel,dish,meal:c.plating||c.state==='ladle'}
    action.left=balance(receptacle,swivel)
    if(station===passBell){
       if(c.carry?.art)swivel.setFromAxisAngle(Y,diff(0,q.a)*ease(.021,.851,c.age))
       const release=ease(.493,1.166,c.age)
       action.left.hand.add(V(.165*release,.078*release,-.152*release))
    }
 }
 return action
}
