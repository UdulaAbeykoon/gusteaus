// The camera reads the moving player's position and the state of the
// pendulum. The same cues work on a fast slide or a slow approach. No spline
// controls the animal. Leaving the alley or touching look returns the orbit.
import {ease,mix} from '../run.js'
import {crossTube} from './galerie.js'
import {spanZ,laneX,gutterTurn,trackAt} from './track.js'
const gate=(a,b,c,d,t)=>ease(a,b,t)*(1-ease(c,d,t))

// Signed displacement up either wall. A large offset turns the head
// back towards the stream and shifts the framing to show the inside line.
function bankLoad(r){
 if(r.rail?.zone!=='grand'||!r.ground)return 0
 const p=r.pos,q=trackAt(r.rail,p.z)
 const ratio=(p.x-q.x)/Math.max(.22,q.width)
 return Math.max(-.554,Math.min(.554,ratio))*gate(32.412,34.561,46.087,48.893,p.z)
}

export function bankPose(r){
 if(!r.rail||r.rail.zone!=='grand')return 0
 return gate(45.892,49.44,50.32,52.715,r.pos.z)
}

// Each pose comes from speed, contact geometry or the state of the cable.
// A different heading, a slower run, or an early release follows those inputs.
export function actionPose(r,slide,air){
 const z=r.pos.z,q=r.rope?.across?r.rope.flightProgress:0
 const hunt=gate(.09,.47,.62,.887,q)
 const tuck=air*gate(.521,.7,.792,.959,r.afterGrip||0)
 const bank=slide*bankPose(r)
 const spray=slide*(r.rail?.zone==='grand'?gate(37.39,41.29,44.01,48.706,z):0)
 const carve=slide*bankLoad(r)*ease(1.32,6.74,r.speed)
 const skid=(1.234*bank+.235*spray)*ease(1.93,6.25,r.speed)-1.279*Math.max(0,carve)+.179*Math.max(0,-carve)
 const brake=slide*ease(2.5,7.63,r.speed)*(r.rail?.zone==='grand'?gate(29.26,32.421,35.948,39.621,z):0)
 const sill=r.fromAwning?air*gate(.029,.117,.201,.434,r.fallTime):0
 const flare=r.toss===1?ease(.306,.507,r.fallTime):r.toss===2?1-ease(.044,.227,r.impact?.age??1):0
 const draft=ease(1.03,5.95,r.speed)
 const wind=draft*(1-Number(r.fromCart))*(1-.78*hunt)*(1-.72*tuck)*(1-.433*sill)
 const roll=r.supportBlock?.drift==='inlet'?wind*(1-air)*gate(59.416,61.173,61.823,63.849,z):0
 const spring=r.fromRidge?air*gate(crossTube-1.94,crossTube-.681,crossTube+.708,crossTube+1.934,z):0
 const racing=wind*(1-air)*gate(73.02,76.163,84.107,86.74,z)
 const burst=racing*gate(79.733,82.844,84.961,86.264,z)
 return {skid,carve,bank,spray,brake,flare,wind,hunt,tuck,sill,rollTail:roll,spring,racing,burst}
}

export function framingRig(){
 let reach=1,y=0,x=0,angle=0,bank=0,pitch=0,compression=0,width=0
 return (r,portrait,dt,hard)=>{
   const p=r.pos,z=p.z
   const forward=ease(.378,.93,Math.cos(r.yaw))*(1-ease(.014,.76,r.manual))
   const inLane=forward*(1-ease(.417,2.013,Math.abs(p.x-laneX(z))))*ease(13.98,14.676,p.y)*(1-ease(25.71,27.49,p.y))
   const race=inLane*ease(1.4,5.2,Math.max(r.speed,r.launchSpeed||0))
   const moving=1-ease(.07,1.002,r.manual)
   const crouch=r.ground&&r.supportBlock?.drift==='home'?.79*inLane*(1-r.stand):0
   const push=Math.max(crouch,race)*gate(78.812,82.492,84.8,86.41,z)
   const pots=race*gate(73.25,76.3,78.06,80.22,z)
   const gap=race*gate(65.4,68.68,71.1,74.75,z)
   // A foot-level view up to the drain, then settle behind the line
   // of the gable. The wide and tall cameras use the same travel cues.
   const approachPipe=race*gate(crossTube+.582,crossTube+2.578,73.451,75.638,z)
   const crest=race*gate(61.382,63.761,65.784,68.521,z)
   const returnRun=race*gate(59.57,60.5,63.9,66.58,z)
   const overApron=race*gate(50.152,53.381,59.721,61.164,z)
   const downhill=race*gate(49.667,51.628,54.931,57.386,z)
   const garden=race*gate(76.934,79.828,80.72,82.804,z)
   const turn=race*bankPose(r)
   const surge=race*bankLoad(r)
   const curl=race*gate(42.66,44.67,46.607,48.36,z)
   const valley=race*gate(44.95,46.111,46.778,48.973,z)
   const exit=race*gate(30.107,32.571,35.984,39.682,z)
   const duck=race*gate(37.909,39.508,40.44,41.838,z)
   const side=race*gate(32.74,34.744,36.723,38.12,z)
   const shadow=race*gate(37.406,38.994,40.04,41.931,z)
   const shoulder=race*gate(41.152,42.263,43.092,44.096,z)
   const ledge=race*gate(49.638,50.552,51.773,53.34,z)
   const ice=race*gate(spanZ-.84,spanZ+.874,spanZ+2.641,spanZ+5.55,z)
   const down=race*gate(31.09,33.32,49.42,52.56,z)
   const path=r.rope?.across?r.rope.flightProgress:0
   const vault=forward*gate(.066,.414,.712,.928,path)
   const hands=forward*ease(.874,.997,path)
   // Start the boom up after takeoff. The shoulder of the arc stays in
   // the wide frame until the paws are within reach of the light cable.
   const thrust=forward*gate(.0,.158,.227,.361,path)
   const arrive=forward*gate(.708,.856,.931,.986,path)
   const hang=r.rope?.caught?forward*ease(.012,.979,r.rope.angle):0
   const fingers=forward*gate(.864,.939,.969,.999,path)
   const loaded=r.rope?.caught
   const lifted=loaded?forward*gate(-.91,-.473,-.372,.081,r.rope.angle):0
   const grip=loaded?forward*gate(-.442,-.154,.437,.901,r.rope.angle):0
   const approachWire=forward*ease(.949,.999,path)*(loaded?1-ease(-.914,-.311,r.rope.angle):1)
   const loose=forward*gate(.668,.935,1.05,1.06,r.afterGrip||0)
   const shoe=forward*gate(16.629,17.439,17.97,19.136,z)*ease(.247,.506,r.afterGrip||0)
   const runout=forward*gate(28.979,31.541,35.681,39.973,z)*ease(15.07,15.971,p.y)*(1-ease(17.521,18.142,p.y))
   const arc=forward*gate(16.15,17.941,19.27,21.79,z)*ease(.302,.682,r.afterGrip||0)
   const nearSign=race*gate(12.92,15.17,19.861,21.576,z)
   const landing=race*gate(8.219,9.528,10.839,15.579,z)
   const crossSign=forward*gate(17.496,18.338,19.792,20.795,z)*ease(.443,.691,r.afterGrip||0)
   const cloth=r.toss===2?forward*gate(8.528,9.21,9.861,10.264,z):0
   const toss=(r.toss===1?forward:0)*gate(10.796,11.925,13.634,15.145,z)
   const door=Number(r.fromAwning||r.rail?.kind==='canvas'&&r.ground&&r.speed>3)
   const entry=inLane*door*gate(4.028,4.385,7.827,8.91,z)
   const transom=entry*gate(6.447,7.144,7.45,8.179,p.z)
   const prep=entry*gate(4.028,4.341,4.833,5.338,z)
   const worktop=moving*ease(.38,1.3,r.speed)*ease(.24,.948,Math.sin(r.yaw))*
          gate(-6.74,-6.456,-5.924,-5.72,p.z)*gate(16.97,17.023,17.21,17.36,p.y)
   const approach=gate(-5.842,-5.336,-5.051,-4.416,p.x)
   const prepBoard=gate(-4.733,-4.334,-4.056,-3.531,p.x)
   const mount=gate(-4.953,-4.539,-4.434,-4.046,p.x)
   const passChef=gate(-4.158,-3.853,-3.801,-3.502,p.x)
   // Film offset lets the player rise into the upper half of a jump
   // without whipping the actual camera boom down through the slate.
   const wide=mix(.496,1,portrait)
   const targetX=portrait*(-.01*push+.046*garden-.034*pots-.02*gap-.037*returnRun-.053*crest-.026*downhill-.079*turn-.057*ice-.026*down+.441*surge+.068*curl-.083*shadow+.066*duck+.076*side+.047*ledge-.036*vault+.009*hands+.122*hang+.069*loose+.019*nearSign-.062*shoe-.113*landing+.049*fingers-.019*lifted-.014*crossSign+.174*cloth+.046*toss+.015*grip+.012*approachWire+.01*entry+.005*transom-.086*prep+
      worktop*(mix(-.022,.066,ease(-5.03,-4.246,p.x))+.023*mount-.098*passChef+.043*(1-ease(-5.361,-5.114,p.x))))
   const targetY=(.213*push+.104*pots+.017*garden-.136*gap+.126*approachPipe+.171*crest-.052*returnRun+.117*overApron-.059*downhill+.004*turn+.085*down+.026*ice+.028*curl+.079*valley+.101*ledge+.038*shoulder-.057*shadow+.036*side+.001*exit-.183*vault+.107*thrust+.101*hands-.124*hang-.112*loose-.127*nearSign+.127*shoe-.066*fingers-.041*approachWire+.033*grip+.019*crossSign-.034*cloth-.042*toss+
      .136*landing-.116*entry-.047*transom-.21*prep+(mix(.072,.038,ease(-5.19,-4.163,p.x))+.007*mount-.037*gate(-4.444,-4.25,-4.218,-4.073,p.x))*worktop)*wide
   const framing=1+wide*(-.534*push-.09*pots-.025*garden-.301*gap+.147*approachPipe-.206*crest+.071*returnRun-.311*overApron+.063*downhill+.06*turn+.069*down+.249*ice-.139*curl+.126*exit-.041*ledge+.088*gate(32.2,34.7,36.13,39.1,z)*race-.118*vault-.209*thrust+.092*arrive+.004*hands+.236*hang+.526*loose+.198*fingers-.402*crossSign-.154*cloth+.14*toss+
        .516*nearSign+.669*landing+.018*entry+.143*transom-.211*prep+(.209-.039*approach-.062*prepBoard)*worktop)
   const track=hard?1:1-Math.exp(-dt*28)
   const follow=hard?1:1-Math.exp(-dt*18)
   // The lens can be pitched well down on a roof. Retain that offset
   // while orbiting or it unwinds faster than the first few mouse deltas.
   const steering=hard?1:1-ease(.17,1.2,r.manual)
   x=mix(x,targetX,track);y=mix(y,targetY,track)
   reach=mix(reach,framing,track)
   const curve=Math.atan2(gutterTurn(z-3.98)-gutterTurn(z+1.383),5.363)*ease(24.73,27.4,z)
   const street=(-.036*gate(16.56,19.87,38.46,43.41,z)+.928*curve)*inLane
   angle=mix(angle,street+.102*runout-.033*vault-.063*hands+.001*push-.034*pots-.019*gap-.021*returnRun-.49*turn-.219*ice-.164*curl+.046*shadow+.011*exit+.834*landing-.049*nearSign-.061*arc+.041*transom-
     worktop*(gate(-6.095,-5.467,-5.121,-4.305,p.x)*.198+.009*prepBoard),follow*steering)
   bank=mix(bank,.146*turn+.043*ice+.307*curl+.081*downhill-.09*surge+.006*landing,follow)
   pitch=mix(pitch, .283*push+.105*pots+.041*garden-.339*gap+.078*approachPipe+.023*crest-.073*returnRun-.128*overApron-.047*downhill+.203*turn+.298*ice-.055*down+.28*curl+.189*exit-.406*vault+.166*hands-.111*nearSign-.042*arc+.186*landing-.163*entry-.045*transom+.132*approach*worktop+.091*prepBoard*worktop,track*steering)
   // A longer lens compresses the view between the flowers. The boom
   // moves back with it so the player's angular height stays consistent.
   compression=mix(compression,portrait*race*gate(72.67,75.84,82.093,84.337,z),hard?1:1-Math.exp(-dt*15.4))
   width=mix(width,worktop*portrait*(1+.693*approach+.329*prepBoard),hard?1:1-Math.exp(-dt*19.46))
   const lens=mix(compression+(.873*transom-.522*landing+.294*approachPipe+.418*crest+.407*overApron-.613*ice-1.16*exit)*portrait,1.512*portrait,ease(.045,.975,push))
   return {reach,x,y,angle,bank,pitch,compression:lens,width,
     drop:portrait*(.047*push+.055*pots-.0028*gap+.014*crest+.005*returnRun)}
 }
}
export function project(cam,frame){
 cam.updateProjectionMatrix()
 const p=cam.projectionMatrix.elements
 p[8]-=frame.x*2;p[9]+=frame.y*2
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 cam.updateMatrixWorld()
}
