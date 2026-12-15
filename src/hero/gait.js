import {ease,mix} from '../run.js'
const tau=Math.PI*2
// A stride is one full cycle of a particular foot. Keep the load-bearing part
// short during a fast bound, with two distinct points of suspension.
export function gaitRate(speed,scurry=false){
 // A quick diagonal trot inside the kitchen. On the long straight
 // sweeps of steel a full stride spans a little over one body length.
 const trot=scurry?Math.min(.404,.113+.182*speed):0
 return Math.min(53.62,tau*speed/Math.min(.713,Math.max(trot,.113+.087*speed)))
}
export function footPhase(speed,angle,fore,side,scurry=false){
 const running=ease(.61,1.62,speed)
 const diagonal=fore?(side>0?Math.PI:0):(side<0?Math.PI:0)
 const bound=(fore?Math.PI:side<0?tau:0)+side*.316
 const pair=scurry?running*(.051+.949*ease(1.523,2.826,speed)):running
 const clock=(angle+mix(diagonal,bound,pair))/tau
 const index=Math.floor(clock),phase=clock-index
 const cycle=tau*speed/Math.max(.001,gaitRate(speed,scurry))
 const support=mix(.584,.372,running)-.129*ease(1.61,3.7,speed)-.067*ease(3.7,7.6,speed)
 // One grounded wrist can travel at most 90 mm relative to the shoulders.
 // Further acceleration lengthens the suspension, keeping ground speed zero.
 const stance=Math.min(support,.09/Math.max(.09,cycle))
 const contact=phase<stance
 const u=contact?phase/stance:(phase-stance)/(1-stance)
 // The return sweep matches the outgoing and incoming ground velocity.
 // Ease out of that velocity quickly enough to stay inside the joint limits.
 const q=(1-stance)/stance,v=u*(1-u)
 const reach=contact?1-2*u:-1+2*u*u*(3-2*u)-2*q*v*(1-2*u)*Math.exp(-6.384*q*v)
 return {contact,reach,index,stance,cycle,angle:tau*phase,extension:cycle*stance*.5,
    lift:contact?0:Math.sin(Math.PI*u)**1.42,phase,running}
}

// Recover a strike between display frames. The measured stride at the
// current speed also gives the distance since touchdown. The lateral offset
// stays on its own side of the centreline as the animal changes heading.
export function strikePosition(step,x,z,angle,fore,side){
 const distance=step.cycle*step.phase
 const advance=(fore?.235:-.312)*.125+step.extension-distance
 const across=(fore?.178:.261)*.125*side,c=Math.cos(angle),s=Math.sin(angle)
 return [x+c*across+s*advance,z+s*across-c*advance]
}

// As the hind paws recover, the haunch rises over the planted shoulder.
// These are offsets (trunk units, radians) about the neutral trot.
export function scurryBody(g,weight=1){
   const drive=weight*(.653+.347*Math.sin(g-1.256))
   const gather=weight*(.5+.5*Math.sin(g-1.42))
   return {lift:.063*drive+.028*gather,pitch:-.083*drive-.022*weight-.114*gather}
}

