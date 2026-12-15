import {Vector3,Matrix4,Quaternion} from 'three'
import {ease,mix} from '../../run.js'
import {drawingTop} from './rosette.js'
const V=(x,y,z)=>new Vector3(x,y,z)
const up=V(0,1,0)
const {sin}=Math

// Use one axis for the handle and for the centre of the right-hand
// grip. The point of the spout stays on the vertical above the drawing.
export function pipingPose(c,act,bowl,t){
 const p=c.piping,s=p.art.spice
 const ready=ease(.017,.606,c.age)
 const back=ease(.006,.569,p.retire||0)
 const pose=ready*(1-back),off=1-pose
 const draw=p.force
 const tilt=draw*.238+.033*sin(t*3.71)
 const rise=.029+.009*sin(t*2.341)+.046*(1-draw)
 const before=V(.174,1.245,.453)
 bowl.lerp(before,1-back).lerp(V(.069,1.174,.431),pose)
 const tip=bowl.clone().add(V(mix(p.x,-.103,p.park||0),drawingTop+rise,mix(p.z,-.052,p.park||0)))
 tip.x-=.198*off;tip.y+=.147*off;tip.z-=.037*off
 const axis=V(-.893,.269+tilt,-.387).normalize()
 const lateral=axis.clone().cross(up).normalize()
 const top=lateral.clone().cross(axis)
 const rotation=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(lateral,axis,top))
 const along=V(1,0,0).cross(axis).normalize().applyAxisAngle(axis,.37)
 const normal=axis.clone().cross(along)
 act.point=bowl.clone()
 act.nod=mix(act.nod,.46,pose)
 act.twist=mix(act.twist,-.031+.22*p.x,pose)
 act.lean=mix(act.lean,.219,pose)
 act.sway=.004*sin(t*3.31)
 act.right={hand:tip.clone().addScaledVector(axis,.184),along,normal,elbow:V(-1,-.72,-.23),shape:'grip'}
 act.tool={kind:'sauce',pos:tip,q:rotation,visible:pose>.031,draw,spice:s,rise,pose,time:t,
    down:bowl.y+drawingTop}
}
