// The visual mesh and contact solver use a common cross-section in world metres.
// Rails are thin surfaces, so the space beneath a gutter stays traversable.
import {marquise,fascia} from './marquise.js'
import {noise,snowDepth} from './drifts.js'
const clamp=t=>Math.max(0,Math.min(1,t))
export const rails=[
 {kind:'chute',zone:'short',x:-2.78,z0:72.894,z1:66.71,top:23.058,end:22.651,r:.435,bend:0},
 {kind:'chute',zone:'grand',x:0,z0:53.653,z1:28.55,top:22.65,end:15.06,r:.527,bend:.207},
 marquise
]
// Two straight roofs meet a downhill gathering gutter. The last section
// winds around the hotel corner, dropping the player into Rue des Étoiles.
// Use coordinates along the street and across the curve for sliding.
export const hookPoint={x:12.598,z:21.684,y:18.969}
export const drainX=9.238
// Flare the outlet toward the street. The second curve meets a straight
// tangent so the camera can follow the slide without looking over the lip.
const shoulder=39.203,ramp=2.386,grade=.153
function outlet(z){
  const q=clamp((shoulder-z)/ramp)
  return grade*(Math.max(0,shoulder-z-ramp)+ramp*q*q*q*(1-.5*q))
}
export function gutterTurn(z){
 const u=clamp((51.511-z)/(51.511-41.079))
 return drainX*u*u*u*(10-15*u+6*u*u)+outlet(z)
}
// Sheets are meshed in rows of constant Z. Their lateral width is a
// projection of the true channel radius. Failing to correct the rows
// on the bend pinches the cross-section to half its width at the apex.
export function bendMetric(z){
 const u=clamp((51.511-z)/(51.511-41.079))
 const q=clamp((shoulder-z)/ramp)
 const dx=drainX*30*u*u*(1-u)*(1-u)/(51.511-41.079)+grade*q*q*(3-2*q)
 return Math.sqrt(1+dx*dx)
}
// Forward after leaving the lights is the diagonal across the canopy. At
// the top of the cloth the seam bends back toward the doors. The shoulder
// of the curve is symmetric, so its integral is half the turn interval.
const low=7.944,high=10.382
export const sailSlope=hookPoint.x/(hookPoint.z-.108-(low+high)*.5)
export function sailHeading(z){
 const u=clamp((z-low)/(high-low))
 return -Math.atan(sailSlope*u*u*(3-2*u))
}
export function sailX(z){
 const u=clamp((z-low)/(high-low))
 return sailSlope*(Math.max(0,z-high)+(high-low)*u*u*u*(1-.5*u))
}
// The shorter spring from the letter crosses the outer corner of the
// awning. Continue up the other diagonal after the fabric takes the load.
export const lipZ=marquise.z0-.268,tipZ=17.562
const toe=8.019,heel=8.965,span=heel-toe
const camber=(marquise.r-.457)/(lipZ-.5*(toe+heel))
export function returnHeading(z){
 const u=clamp((z-toe)/span)
 return Math.atan(camber*u*u*(3-2*u))
}
export function returnX(z){
 const u=clamp((z-toe)/span)
 return -camber*(Math.max(0,z-heel)+span*u*u*u*(1-.5*u))
}
export const crossSlope=(sailX(tipZ)-returnX(lipZ))/(tipZ-lipZ)

// Solve v for a ballistic crossing with linear drag. The projected
// velocity is the launch impulse only. The normal air controls remain
// active throughout, so strafe, dive and braking still change the outcome.
export const airAccel=9.74,airDrag=.31,streetGravity=22.7
export function signSpring(p,skew=0){
 const headingError=p.x-sailX(p.z)
 const z=lipZ-.028,x=returnX(z)-.018+headingError
 const y=sheetAt(marquise,x,z)??marquise.top
 const up=.684,height=Math.max(.059,p.y-y)
 const t=(up+Math.sqrt(up*up+2*streetGravity*height))/streetGravity
 const decay=-Math.expm1(-t*airDrag)/airDrag
 const length=Math.hypot(x-p.x,z-p.z)
 const speed=Math.min(24.6,(length-(t-decay)*airAccel/airDrag)/decay)
 const angle=Math.atan2(x-p.x,p.z-z)
 return {x:speed*Math.sin(angle)+skew*.62,y:up,z:-speed*Math.cos(angle),angle}
}
export function laneX(z){
 // The line from the drain mouth to the lit crossing opens the view
 // along the street. Both the hand target and camera use this bearing.
 if(z>=32.49)return gutterTurn(z)
 if(z>hookPoint.z-.108){
   const x=gutterTurn(32.49)
   return x+(hookPoint.x-x)*clamp((32.49-z)/(32.49-hookPoint.z-.1))
 }
 if(z>tipZ)return sailX(z)
 return z>lipZ?sailX(tipZ)+crossSlope*(z-tipZ):returnX(z)
}
// The sloping roof joins the western side of the flared gutter. Keeping
// it as a separate sheet leaves the service lane beneath it open to walkers.
export const apron={kind:'lead',zone:'west',x:.78,z0:53.46,z1:48.096,r:3.036,wall:-1.956}
// The outlet tip curls back up just beyond the launch. It stays a
// continuous walkable surface even if the player lets go of jump.
export function fluting(z){
 if(z>=32.548||z<=28.55)return 0
 const u=clamp((32.548-z)/1.348)
 const v=clamp((z-28.55)/2.65)
 return u*u*(3-2*u)*v*v*(3-2*v)
}
export function trackAt(o,z){
 if(o===apron){
    const gutter=trackAt(rails[1],z)
    const edge=gutter.x-gutter.width,width=(edge-apron.wall)*.5
    const x=edge-width,lip=gutter.y+profileAt(gutter,-gutter.width)
    const t=clamp((o.z0-z)/(o.z0-o.z1))
    const base=lip+width*(.292+.386*t)
    return {x,y:base,width,lip,t}
 }
 const t=clamp((o.z0-z)/(o.z0-(o.hem||o.z1)))
 const x=o.x+(o.zone==='grand'?gutterTurn(z):0)+o.bend*Math.sin(t*Math.PI*1.52)
 // The rolled inlet sits above the roof edge, then starts to descend.
 const run=o.zone==='grand'?.036:o.zone==='short'?.319:0
 const u=clamp((o.z0-.21-z)/(o.z0-.21-8.296))
 const q=o.kind==='canvas'?u*u*(3-2*u):clamp((t-run)/(1-run))
 const flare=o.zone==='grand'?fluting(z):0
 const y=o.top+(o.end-o.top)*q+(o.zone==='grand'?.358*Math.sin(q*Math.PI*2)+.24*flare:0)
 // The broad lead-in gathers meltwater from the roof. Downstream the
 // rolled half-pipe tapers to a small rain gutter under the aqueduct.
 const broad=o.zone==='grand'?roofMix(z):0
 const radius=o.zone==='grand'?.243+.015*Math.cos(t*Math.PI*2)+.638*broad+.003*flare+.194*clamp((z-47.881)/5.772):o.r
 const stretch=o.zone==='grand'?1+(bendMetric(z)-1)*(1-broad):1
 const width=radius*stretch
 const bank=-Math.sin(t*Math.PI*1.52)*o.bend*.196*Math.min(1,width/o.r)
 return {t,x,y,width,radius,bank,broad}
}
// A narrow stream winds across the copper, picking up speed from
// the wide collector. Distances are in metres along the roof. Use the
// same wet line for the shiny channel and for lateral water transport.
export function runnel(z){
 if(z>=48.514||z<=32.836)return 0
 const ease=t=>t*t*(3-2*t)
 const taper=ease(clamp((48.514-z)/1.943))*ease(clamp((z-32.836)/2.356))
 const wave=.126*Math.cos((z-45.931)*.642)
 const flare=1+.874*ease(clamp((z-43.414)/2.294))
 return wave*flare*taper*(.418+.582*ease(clamp((z-36.783)/2.574)))
}
export function roofMix(z){
 const f=clamp((z-45.92)/2.532)
 return f*f*(3-2*f)
}
export function clothHeight(o,x,z){
 const p=trackAt(o,z)
 // The side bars tension the canvas. Most of the sag falls between
 // them, with a quieter diagonal pull along each narrow panel.
 const span=Math.max(0,1-(x/o.r)**2),tension=Math.sin(p.t*Math.PI)
 const drag=Math.sin(x*8.516+.597*p.t)*.0076+Math.sin(x*3.47-p.t)*.0047
 const y=p.y+drag*span-.083*tension*span-.006*tension
 // The cloth is tensioned over a timber strip just below the window.
 // Flatten the ripples progressively as the stripe reaches the stone.
 const u=clamp((o.hem-z)/(o.hem-o.z1))
 const toe=clamp(1-Math.abs(z-fascia.front)/.419)
 return y+(16.14-y)*u*u*(3-2*u)+.017*toe*toe*(3-2*toe)
}
export function sheetAt(o,x,z){
 const p=trackAt(o,z)
 const side=Math.abs(x-p.x)
 if(z>o.z0+.08||z<o.z1-.08||side>p.width+.021)return null
 if(o===apron){
    return p.y+(p.x-x)*(.292+.386*p.t)
 }
 if(o.kind==='canvas')return clothHeight(o,x,z)+snowDepth('awning',x,z)
 const low=profileAt(p,x-p.x)
 const s=(side-p.width)/.036
 if(s<-1)return p.y+low
 return p.y+Math.max(low,profileAt(p,Math.sign(x-p.x)*p.width)+lipFrost(z,s,Math.sign(x-p.x)))
}
// Angle shared by the half-pipe shell, the rolled edge and the floor solve.
export const lipAngle=1.291
export const spanZ=39.795
export const spanY=trackAt(rails[1],spanZ).y+1.132
// Outlet icicles from left to right. X offset, length below the pipe,
// basal radius and small offset along the descent, all in metres.
export const hangingIce=[
 [-.791,.318,.049,-.034],[-.674,.216,.039,-.041],[-.551,.434,.047,.038],
 [-.382,.076,.047,.008],[-.282,.568,.077,.043],[-.218,.841,.077,.057],
 [-.171,.618,.056,.049],[-.106,.158,.037,-.053],[.111,.418,.068,.013],
 [.174,.794,.097,.048],[.263,.836,.084,.041],[.368,.517,.063,.028],
 [.434,.35,.059,-.044],[.706,.133,.046,.026],[.771,.253,.054,.011]
]
// Thin windblown crust over a rolled gutter. A smooth inner taper prevents
// the layer from floating where the snow melts away from the metal.
export function lipFrost(z,u,sign){
 const s=noise(z*1.76,10+sign)*.68+noise(5*sign,z*7.43)*.32
 const cap=Math.sqrt(Math.max(0,1-u*u))
 const grit=noise(z*34,1.663*u+sign)-.5
 const warm=clamp((44.7-z)/4.1)
 return cap*(.022+.091*Math.max(0,s-.189)+.009*grit)*(1-.747*warm)-.004-.008*u**4
}
export function profileAt(p,dx){
 const R=p.radius/Math.sin(lipAngle)
 const side=Math.max(-1,Math.min(1,dx/p.width))
 const low=R-Math.sqrt(Math.max(0,R*R-(side*p.radius)**2))+p.bank*side*side*side
 if(!p.broad)return low
 // A long sloped zinc apron drains into the curved copper run. The east
 // half turns up at the drip edge, the west joins the adjacent slates.
 const apron=p.width*(.012*side+.022*side*side+.041*side**6)
 return low+(apron-low)*p.broad
}
