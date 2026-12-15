import {CatmullRomCurve3,Vector3} from 'three'
import {ease,clamp} from '../../run.js'
import {passBell} from './stations.js'

const {sin,cos,atan2,max,round}=Math
const lane=.581
const clear=1.292-lane
const turn=(a,b,u)=>a+u*atan2(sin(b-a),cos(b-a))
// Each way out of the service aisle has a different turn around the
// chairs. The last step faces the open part of the diner's place setting.
const routes={
 man:[[-9.841,lane],[-15.461,.542],[-20.48,.53],[-22.112,.492],
    [-22.839,.339],[-23.167,-.132],[-23.162,-.981],[-22.98,-1.634]],
 lucien:[[-8.704,lane],[-9.188,.423],[-9.684,-.214],[-10.341,-1.341],
    [-10.997,-2.314],[-11.624,-2.964],[-11.804,-3.311]],
 oscar:[[-9.841,lane],[-15.461,.542],[-20.38,.521],[-22.315,.558],
    [-23.142,.831],[-23.589,1.647],[-24.137,2.716],[-24.076,3.711],
    [-23.762,4.537],[-23.352,5.032]]
}
const ramp=1.863
const edge=x=>x*x*x*(1-.5*x)
function distance(t,start,end){
 const q=clamp(t-start,0,end-start),n=end-start
 const d=q<ramp?ramp*edge(q/ramp):q>n-ramp?n-ramp-ramp*edge((n-q)/ramp):q-.5*ramp
 return d/(n-ramp)
}
// Two points on Lucien's route cut across the dessert circuit. Hold the
// cloche at the preceding foot plant, with room for both extended trays.
export function crossingDue(orders,frame){
 if(orders?.trip?.id!=='lucien')return false
 const q=orders.foot
 if(!(q>6.91&&q<17.102||q>34.083&&q<43.455))return false
 return sin(frame.yaw)<0?frame.x>=-8.518&&frame.x<=-7.413:frame.x>=-12.237&&frame.x<=-11.261
}
// A diner or the player might already have stopped the other waiter in
// the intersection. Charles has time to come to rest on two feet before
// committing to the crossing. Never wait on an offscreen, stale pose.
export function pauseAtCrossing(orders,frame,t,dt,pace){
 const q=orders.foot,trip=orders.trip
 const stop=q<19?11.497:38.497
 if(q<stop-.389||q>stop+.55||!frame||Math.abs(t-frame.time)>.139||dt<=0||dt>.13)return 0
 const occupied=q<stop+.00001&&frame.x< -8.546&&frame.x> -11.228&&Math.abs(frame.z+.324)<.433
 if(!occupied&&trip.held==null)return 0
 const before=trip.held??1
 const target=occupied?Math.sqrt(max(0,3.937*(stop-q))):1
 const speed=Math.min(target,before+dt*3.141,1)
 trip.held=speed===1?null:speed
 return occupied?max(dt*(1-speed),dt-max(0,stop-q)*pace):dt*(1-speed)
}
const cache=new WeakMap()
export function passage(site){
 if(!routes[site?.guest])return null
 if(cache.has(site))return cache.get(site)
 const {x,z}=site
 const line=site.frame.a+.206
 const goal={x:x-.603*sin(line),z:z-.603*cos(line),yaw:line}
 const knots=[[passBell.x,lane],...routes[site.guest],[goal.x,goal.z]]
 const curve=new CatmullRomCurve3(knots.map(([x,z])=>new Vector3(x,0,z)))
 curve.arcLengthDivisions=knots.length*84
 const length=curve.getLength()
 const extra=max(0,2*round((length/.487+ramp-16.32)*.5))
 // Footsteps run at normal speed on the straight. The timed pickup,
 // presentation and final turn stay on their original beats.
 const cue=step=>step<=12?step:step<=20+extra?12+8*(step-12)/(8+extra):
    step-extra
 const point=(d,o)=>curve.getPointAt(clamp(d),o)
 const mid=new Vector3(),first=mid.clone(),last=mid.clone()
 function route(step){
    const q=cue(step),finish=step-2*extra
    const travel=distance(step,8.31,24.63+extra)-distance(step,31.98+extra,47.731+2*extra)
    const outgoing=q>=29
    point(travel,mid);point(travel-.577/length,first);point(travel+.577/length,last)
    const sign=outgoing?-1:1
    const heading=atan2((last.x-first.x)*sign,(last.z-first.z)*sign)
    const sidestep=1-ease(5.49,9.083,q)+ease(46.94,50.29,finish)
    const faceTable=ease(20.281,24.433,q)-ease(31.322,35.919,q)
    const tray=turn(heading,goal.yaw,faceTable)
    const yaw=turn(0,tray,ease(6.281,10.106,q)-ease(45.278,50.19,finish))
    return {x:mid.x,z:mid.z+clear*sidestep,yaw}
 }
 const stepFor=q=>q<=12?q:q<=20?12+(q-12)*(8+extra)/8:q+extra
 const schedule={route,extra,goal,site,length,cue,stepFor}
 cache.set(site,schedule)
 return schedule
}

