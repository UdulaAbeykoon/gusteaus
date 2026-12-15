import {ease,mix,clamp} from '../../run.js'
const {sin,cos,atan2,hypot,min,max,abs,exp}=Math
const turn=a=>atan2(sin(a),cos(a))

// The near side of the rim compresses then rebounds. Use the same
// angle and height for the mesh and the initial rigid body transform.
export const springAt=.213
export function tipBasket(roll,t,R){
 const {dx,dz}=roll
 const f=max(0,t-springAt)
 const tip=t<springAt
    ?-.052*ease(.006,.121,t)+.193*ease(.121,springAt,t)
    :.141*exp(-5.3*f)*cos(19*f)*(1-ease(.431,.684,f))
 const lift=.542*R*abs(sin(tip))
 return {rx:-tip*dz,rz:tip*dx,lift}
}

export function fruitLook(aim,r,f,portrait){
 const {item,age:t,angle:a}=f
 const p=r.pos
 const w=ease(.002,.446,t)*(1-ease(.968,1.613,t))
 const dx=item.b.x-p.x,dz=item.b.z-p.z
 const span=hypot(dx,dz)
 const go=ease(.185,.567,t)
 const down=item.stowed?0:ease(.031,.551,p.y-item.b.y0)
 const toward=turn(a-r.yaw)
 const side=toward<0?-1:1
 // Preserve the side of the table we're already watching, even
 // when the fruit crosses the lens axis or a second one is let go.
 const yaw=clamp(toward-side*(1.324+.186*portrait),-.946,.946)
 const center=min(.531-.053*portrait,(.306-.081*portrait)/max(.001,span))
 aim.angle=mix(aim.angle,yaw,w)
 aim.tilt=mix(aim.tilt,.426+.084*go+.153*down-r.pitch,w)
 aim.x=mix(aim.x,dx*center,w);aim.z=mix(aim.z,dz*center,w)
 aim.y=mix(aim.y,-.045-.021*go-.044*down,w)
 aim.boom=mix(aim.boom,1.131+.174*portrait+(.877+.648*portrait)*min(.964,span)*go,w)
 aim.extra=mix(aim.extra,-2.76,w)
}

