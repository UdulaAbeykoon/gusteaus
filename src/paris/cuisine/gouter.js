import {Vector3} from 'three'
import {base} from '../house/layout.js'
import {axes} from '../house/grip.js'
import {ease,mix} from '../../run.js'
import {sampleCues} from './degustation.js'

const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const {sin,cos,atan2}=Math
const Y=V(0,1,0)
export const scoopWidth=.0319,scoopLength=.0516,scoopHeight=.0078
// Use the same stem and grip as the stirring action. He draws the spoon
// toward himself, pinches the seasoning with his free hand and blows on it.
// The last few centimetres depend on the animated lip and are solved later.
export function assess(a,s,t){
 const b=a.tasting=sampleCues(s)
 const {w,hand,eye,high,taste,blow,sip,tip,swallow,assess,flavour,nod,kick,sharp,mild,spice}=b
 const slow=sin(t*2.631)
 const spoon=a.tool,point=spoon.pos
 b.rest=point.clone()
 b.spoon=spoon.q.clone()
 a.lean=mix(a.lean,.363-.149*high+.053*spice+.046*blow-.041*sip-.146*assess-.127*flavour+.044*nod-.04*kick,w)
 a.nod=mix(a.nod,.241+.093*spice-.163*taste-.114*sip-.229*assess-.173*flavour+.164*nod-.084*kick+.059*mild,w)
 a.twist=mix(a.twist,.039-.091*hand-.047*taste+.156*flavour,w)
 a.sway=mix(a.sway,-.046*high+.053*flavour-.042*kick,w)
 a.braced=mix(a.braced,.042-.028*eye+.008*swallow,w)
 a.turn=-.114*hand-.062*taste+.193*flavour+.102*sharp
 const travel=ease(.157,.93,b.t)*(1-ease(4.398,5.269,b.t))*b.leave
 const clear=.114*sin(travel*Math.PI)
 const y=a.point.y+.148
 const stop=V(-.027,y-.017+.027*(1-spice)+.004*slow,.538)
 const near=V(-.042,1.424+.005*slow,.547)
 stop.lerp(near,taste)
 stop.z+=.026*spice-.134*flavour
 stop.x-=.071*flavour
 stop.y+=.008*flavour
 point.lerp(V(a.point.x-.019,a.point.y-.019,a.point.z-.038),w)
 point.lerp(stop,travel);point.y+=clear
 // Sight the bowl before it reaches the face. The second pass brings
 // the edge to his lower lip while he tilts the handle up.
 a.point=point.clone()
 b.travel=travel
 b.axis=V(-.858-.097*taste,.072-.063*taste+.173*tip,.503-.189*hand+.078*taste).normalize()
 const m=ease(.713,1.218,b.t)*(1-ease(1.278,1.834,b.t))*b.leave
 const finger=a.left
 const shield=V(.044,1.358+.005*slow,.422)
 const pinch=V(.036+.016*cos(18*b.t)*m,y+.105+.013*sin(b.t*27)*m,.572)
 const support=V(.094,1.117+.007*slow,.269).lerp(shield,taste)
 support.lerp(pinch,spice)
 finger.hand.lerp(support,hand)
 finger.along.lerp(V(-.739,.082,.824).lerp(V(-.541,-.61,.643),spice),hand)
 finger.normal.lerp(V(-.213,1,-.211).lerp(V(-.341,-.66,-.676),spice),hand)
 finger.elbow.lerp(V(1.176,-.794,-.681),hand)
 if(spice>.37)finger.shape='potage'
 if(taste>.417)finger.shape='plateau'
}
export function tastingEyes(a,p){
 const b=a.tasting
 const {eye,blow,sip,tip,assess,swallow,flavour,mild,sharp,kick,wink,nod}=b
 const taste=blow+.78*sip
 p.work*=1-.998*b.taste
 p.work*=1-.997*Math.max(assess,flavour)
 p.talk=mix(p.talk,0,eye)+flavour*.109
 p.gasp=.972*blow+.935*sip+.23*kick+.326*sharp
 p.quirk=.383*b.spice-.637*kick+.438*sharp+.237*flavour
 p.surprise+=.156*b.spice+.187*blow+.092*sip+.286*flavour+.486*kick+.26*sharp
 p.squint=.241*blow+.191*sip+.238*wink
 p.flinch=Math.max(.689*sip,.993*tip,.997*assess,.894*mild,.812*sharp,.37*nod)
 p.joy=.097*sip+.745*flavour-.464*kick-.369*sharp+.071*mild+.248*nod
 p.x=mix(p.x,-.099*taste+.118*flavour,eye)
 p.y=mix(p.y,-.201-.116*taste+.251*flavour+.112*kick+.091*swallow,eye)
 p.focus+=.077*taste
}
export function followLip(a,face){
 const b=a.tasting,{w,sip,tip,travel,blow}=b
 const stem=b.axis
 const axis=V(0,1,0)
 const spin=axes(stem,V(-.069*tip,1,-.118*tip)).q
 const tool=a.tool
 tool.q.slerp(spin,w)
 axis.applyQuaternion(tool.q)
 const lip=face.root.localToWorld(face.lipPoint(V())).sub(V(0,base,0))
 const outward=V(0,0,1).transformDirection(face.root.matrixWorld)
 const down=V(0,-1,0).transformDirection(face.root.matrixWorld)
 const offer=ease(1.428,1.992,b.t)*(1-ease(2.993,3.531,b.t))*b.leave
 const direction=outward.clone().negate().applyQuaternion(tool.q.clone().invert())
 // Support point on the elliptical rim toward the cook's face.
 const phi=atan2(direction.y*scoopLength,direction.x*scoopWidth)
 const rim=V(scoopWidth*cos(phi),scoopLength*sin(phi),scoopHeight).applyQuaternion(tool.q)
 const contact=lip.clone().addScaledVector(outward,.00039).addScaledVector(down,.00028)
 const at=contact.clone().sub(rim)
 tool.pos.lerp(at.clone().addScaledVector(outward,.066).addScaledVector(down,.051),offer)
 tool.pos.lerp(at,sip)
 b.touch=tool.pos.clone().add(rim)
 b.lip=lip
 // Bring the wrist around the stem in the spoon frame. A world-axis
 // cross product can flip as the handle comes level with the shoulder.
 const from=a.right.along.clone().applyQuaternion(b.spoon.invert())
 const to=V(1,0,0).cross(stem).normalize().applyAxisAngle(stem,.419+.69*travel).applyQuaternion(spin.invert())
 const twist=atan2(from.z*to.x-from.x*to.z,from.dot(to))
 // Always turn palm outward through the same half turn.
 const fingers=from.applyAxisAngle(Y,(twist>0?twist-2*Math.PI:twist)*w).applyQuaternion(tool.q)
 const right=a.right
 right.hand.copy(tool.pos).addScaledVector(axis,.333)
 right.along.copy(fingers)
 right.normal.crossVectors(axis,fingers)
 right.elbow.lerp(V(-1.137,-.836,-.591),w)
}
