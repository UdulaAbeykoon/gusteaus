import {Vector3,Quaternion,Euler} from 'three'
import {ease,mix,clamp} from '../../run.js'
import {portionsAtTable} from '../house/plating.js'
import {relativeTo} from './serviceFloor.js'
import {layerPose,each,strokes} from './ratatouille.js'

export const spread=.081,plane=.028,thickness=.116
const {sin,cos,PI,max,min}=Math
const V=(x,y,z)=>new Vector3(x,y,z)
const up=V(0,1,0)
const serve=(hand,along,normal,elbow,shape)=>({hand,along,normal,elbow,shape})
const axis=V(-.618,.715,-.621).normalize()
export const clusters=Array.from({length:strokes},(_,i)=>{
 const group=portionsAtTable.slice(i*each,i*each+each)
 const at=V()
 for(const b of group)at.add(V(b.x*spread,plane+thickness*b.y,b.z*spread))
 return at.divideScalar(each)
})
// The six outside stacks and the seventh in the centre fit the inside
// of the porcelain prep bowl. Work clockwise from the near edge.
export function stackAt(i){
 const a=PI/3*i+.097
 return i===6?V(0,.039,0):V(.047*sin(a),.047+.002*sin(3*i),-.047*cos(a))
}
// Operate a serving spoon. In the loading phase the convex end
// lifts four slices out of the prep bowl and lays them against the sauce.
// In the second phase it moves around the rim and tips towards the centre.
export function confitMotion(q,c,t,balance){
 const k=c.braising,s=c.active,state=c.state
 const {x,z}=relativeTo(q,s),timer=c.age
 const point=V(x,s.y,z)
 const angle=k.angle
 const act={a:c.alpha,lean:.477,braced:.098,nod:.418,twist:.079,sway:0,point:point.clone().add(V(0,.065,0))}
 const layers=c.carry?.type==='ingredients'
 const lift=state==='liftPan',dressing=state==='dress',release=state==='release'
 const rotation=new Quaternion()
 const rest=V(.274,1.163+.004*sin(3.64*t),.367)
 const place=V(.172,1.074,.564)
 const aside=V(x+.263,.919,z-.076)
 if(layers){
    const {progress,lifted,toPan,drop}=layerPose(c)
    const batch=Math.min(strokes-1,c.fan.length/each)
    const source=rest.clone().lerp(place,c.alpha)
    const centre=clusters[batch],target=point.clone().add(centre)
    const offset=stackAt(c.slots?.[batch]??batch)
    const home=source.clone().add(V(-.004,.136,.009))
    const low=source.clone().add(offset)
    low.y-=.0014
    const dip=ease(0,.13,progress)*(1-ease(.145,.261,progress))
    const returning=ease(.736,1,progress)
    const end=target.clone().add(V(-.0075,.043,-.003))
    // Lift vertically out of the china first. Once clear, carry the
    // level slices across the lip and lower them over the sauce.
    const spoon=home.clone().lerp(low,ease(.008,.131,progress))
    spoon.x=mix(spoon.x,end.x,toPan)
    spoon.z=mix(spoon.z,end.z,toPan)
    const high=source.y+.119
    const rise=mix(spoon.y,high,ease(.132,.267,progress))
    spoon.y=mix(rise,end.y,ease(.362,.552,progress))
    const spread=drop
    const withdraw=ease(.579,.734,progress)
    const follow=spoon.clone()
    follow.y+=.0014
    follow.lerp(source.clone().add(offset),1-ease(.115,.145,progress))
    follow.lerp(target,spread)
    spoon.x-=.061*withdraw
    spoon.z-=.049*withdraw
    spoon.y+=.057*ease(.641,.767,progress)
    spoon.y=mix(spoon.y,high+.016,ease(.746,.886,progress))
    spoon.lerp(home,returning)
    act.stroke={carry:follow.sub(target),bowl:source.clone().sub(point),centre,progress,drop,spread,batch,slots:c.slots}
    act.lean+=.103*toPan*(1-returning)
    act.twist+=.143*toPan*(1-returning)
    act.sway=-.026*lifted
    act.bowl={pos:source,q:rotation,dish:c.carry,meal:false}
    act.left=balance(source,rotation)
    act.right=paddle(act,spoon,-.032-.496*withdraw*(1-returning),.126*toPan*(1-returning),c.alpha,dip)
 }else if(!dressing&&!lift&&!release){
    const sweep=.5-.5*cos(angle)
    const radius=mix(.079,.027,sweep)
    const spoon=point.clone().add(V(radius*sin(angle),.051+.119*sweep,radius*cos(angle)))
    act.sway=.023*sin(angle)
    act.lean+=.04*cos(angle)
    act.twist+=.092*sin(angle)
    act.right=paddle(act,spoon,-.139+1.15*ease(.56,.89,sweep),-.133*sin(angle),c.alpha)
    act.drip=ease(.353,.673,sweep)*(1-ease(.918,1,sweep))
    act.left=serve(point.clone().add(V(.129,.047,-.071)),V(.042,.129,1),V(-1,.583,-.119),V(.94,-.61,-.16),'douce')
    if(c.fromPrep&&c.age<.824){
       const lower=ease(.012,.622,c.age),back=ease(.421,.824,c.age)
       const position=place.clone().lerp(aside,lower)
       position.y+=.057*sin(PI*lower)
       act.empty=position
       const hold=balance(position,rotation)
       hold.hand.lerp(act.left.hand,back)
       hold.hand.y+=.048*sin(PI*back)
       hold.along.lerp(act.left.along,back);hold.normal.lerp(act.left.normal,back)
       if(back>.546)hold.shape='douce'
       act.left=hold
    }
 }else if(dressing){
    const reach=ease(.013,.279,timer)*(1-ease(.583,.828,timer))
    const X=x-.046+.041*cos(timer*23.6),H=s.y+.267+.016*sin(timer*31.73)
    act.right=serve(V(-.214,1.194,.431).lerp(V(X,H,z-.087),reach),
       V(.062,-.511,1),V(.27,-1,-.133),V(-1,.31,-.37),'potage')
    act.garnish=reach
    act.left=serve(point.clone().add(V(.147,.097,-.083)),V(-.09,.08,1),V(-1,.228,-.011),V(.87,-.641,-.216),'douce')
 }else{
    const travel=release?1:ease(.399,1.381,timer)
    const engage=release?1:ease(.01,.387,timer)
    const free=release?1:ease(.802,1.402,timer)
    const food=point.clone().lerp(rest,travel)
    food.y+=.087*sin(travel*PI)
    const hold=balance(food,rotation)
    const hand=food.clone().add(V(.131,.044,-.068))
    hand.lerp(food.clone().add(V(.192,.094,-.122)),1-engage)
    hold.hand.lerp(hand,1-free)
    hold.along.lerp(V(-.041,.019,1),1-free)
    hold.normal.lerp(V(-1,.262,-.107),1-free)
    hold.shape=free<.466?'douce':'plateau'
    act.left=hold
    act.right=serve(food.clone().add(V(-.131,.044,-.068)).lerp(V(-.231,1.144,.418),1-engage+free),
       V(.051,.059,1),V(1,.316,-.088),V(-1,-.45,-.077),'douce')
    act.lean=.584-.516*travel
    act.braced=.116-.098*travel
    act.nod=.391-.331*travel
    act.point.copy(food);act.point.y+=.088
    act.bowl={pos:food,q:rotation,dish:c.carry||k.dish,meal:true,confit:true}
 }
 return act
}
function paddle(act,tip,roll,swivel,alpha,tilt=0){
 const dir=axis.clone().lerp(up,.353*tilt).normalize().applyAxisAngle(up,swivel)
 const rotation=new Quaternion().setFromUnitVectors(axis,dir).multiply(new Quaternion().setFromAxisAngle(axis,roll))
 act.tool={pos:tip,q:rotation,kind:'palette',visible:alpha>.33}
 const fingers=V(1,0,0).cross(axis).normalize().applyAxisAngle(axis,.40).applyQuaternion(rotation)
 return serve(tip.clone().addScaledVector(dir,.314),fingers,dir.clone().cross(fingers),V(-1,-.612,-.129),'grip')
}

