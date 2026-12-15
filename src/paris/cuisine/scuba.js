import {Vector3} from 'three'
import {base} from '../house/layout.js'
import {clamp,mix,ease} from '../../run.js'
const {sin,cos}=Math
const aim=new Vector3(),eye=new Vector3(),snout=new Vector3()
export function underLens(cam,frame,target,r,tall,pip){
 const d=r.broth.dive
 if(!d)return 0
 const s=d.site,a=r.yaw,p=d.p,y=base+s.y
 const first=ease(0,.317,p)
 const below=ease(.139,.556,p)
 const submerged=ease(.161,.801,p)
 const crowded=4*below*(1-below)
 const zoom=clamp(r.zoom,.79,1.129)
 const h=.168-.238*below+.015*below*clamp(r.pitch-d.down,-1,1)
 const radius=.179+.026*below
 const x=s.x+radius*-sin(a),z=s.z+radius*cos(a)
 eye.set(x,y+h,z)
 pip.nose(snout)
 aim.set(s.x+d.x*.765*submerged,y+mix(.059,d.level-.006,submerged),s.z+d.z*.765*submerged)
 aim.lerp(snout,.147+.179*tall+.131*crowded)
 cam.position.lerp(eye,first)
 aim.lerp(target,1-first)
 cam.lookAt(aim)
 cam.fov=mix(cam.fov,(61+11.8*below+tall*22.5+12.7*crowded)*zoom,first)
 cam.near=mix(.009,.004,first)
 frame.x*=1-first;frame.y*=1-first
 d.filter=ease(.015,-.037,cam.position.y-y)
 return cam.position.distanceTo(aim)
}
