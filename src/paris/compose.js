import {clamp,ease,mix} from '../run.js'
const rad=Math.PI/360
const wrap=theta=>Math.atan2(Math.sin(theta),Math.cos(theta))
// Convert the free-look focal length into a dolly distance. This keeps the
// same angular size at the point the orbit pivots about.
export function magnification(fov,extra){
 return Math.tan((fov+extra)*rad)/Math.tan(fov*rad)
}
const lensFields=['tilt','boom','x','y','z','extra','focus','shiftX','shiftY']
export function stationCamera(kitchenLook){
 let lastYaw=0,lastPitch=0,carry=null
 let previous=null,shot=null,release=null,origin=null
 return function frame(r,reveal,counter,bend,tall,wide,fov,dt,hard){
   // A respawn creates a fresh position. No close-up or manual offset
   // from the old location should be applied to the new one.
   if(origin!==r.pos){origin=r.pos;hard=true}
   if(hard||r.chef?.mounted)previous=shot=release=carry=null
   const trolley=ease(0,1,r.trolleyView||0)*(1-counter)
   const take=(reveal||counter||trolley||shot||release)&&r.manual>.001
   const yaw=take&&!hard?lastYaw:r.yaw,pitch=take&&!hard?lastPitch:r.pitch
   const azimuth=-.086-.058*tall-yaw+(.091+.012*tall)*bend
   const aim={
     angle:reveal*mix(-.199-.115*tall,.221,wide)+counter*wrap(azimuth),
     tilt:reveal*mix(-.057+.061*tall,-.168,wide)+counter*(.244+.06*tall-(.027-.023*tall)*bend-pitch),
     boom:1+(.173*wide+.032*tall)*reveal-counter*(.052+.314*tall-(.071-.047*tall)*bend),
     x:reveal*tall*.047+counter*(.073+.031*tall-.013*(1-tall)*bend),
     y:reveal*(.066-.022*tall)-counter*(.066+.0156*tall-(.029-.006*tall)*bend),
     z:counter*(.031-.002*tall),extra:5.74*reveal+counter*tall*(9.52-.831*bend),focus:1-counter*.123-.052*reveal*tall
   }
   aim.shiftX=aim.shiftY=0
   if(trolley){
      // Start low enough to see over the saucers. Float up over the shelf,
      // keeping the window behind the jumper, then pan to the broad rim.
      // The last metre of travel and the landing, not a timer, bend the arm.
      const arc=r.fromCart||r.onPass
      const hop=arc&&!r.onPass?ease(0,.105,r.fallTime)*(1-ease(.211,.411,r.fallTime)):0
      const land=r.onPass?1:arc?ease(-5.846,-6.133,r.pos.z):0
      const waiting=(1-hop)*(1-land),up=land*(r.stand||0)
      const vertical=mix(.553,1,tall)
      aim.angle+=trolley*wrap( .219-yaw+.077*hop-.146*land-.166*up)
      aim.tilt+=trolley*(.051-.128*hop+.091*land+.095*up-pitch)
      aim.boom+=trolley*(-.096*waiting-.117*hop+.134*land-.303*up)
      aim.x+=trolley*(.013*waiting+.047*land+.012*up)
      aim.y-=trolley*(.051*waiting+.083*hop+.014*land+.05*up)*vertical
      aim.z+=trolley*(.027*land)
      aim.shiftX=trolley*(-.05*hop-.067*land+.033*up)*tall
      aim.shiftY=trolley*(-.151*waiting-.214*hop-.042*land+.013*up)*vertical
      aim.extra+=trolley*up*tall*5.457
      aim.focus-=trolley*(.039+.056*land)
   }
   // Let the eyes rise into the upper third after the breath. Leave
   // more of the porcelain below the wrists as they come forward.
   if(counter){
      const raised=r.surprise||0
      aim.shiftY+=counter*tall*(.015*bend-.011*raised-.005)
      if(r.atTray){
         const reach=ease(.31,.781,r.atWindow)
         const rest=1-Math.max(r.taste||0,raised)
         aim.shiftX+=counter*tall*(.019*rest*(1-bend)*reach-.03*(1-reach))
      }
   }
   const active=kitchenLook?.(aim,r,tall,wide,dt)
   if(take){
      // Use the view on screen even when the drag has already suppressed
      // the close-up. Do not let a second drag reapply the same offset.
      if(shot||release)Object.assign(aim,previous)
      release=null
      const zoom=r.zoom
      // Use the previous aim for the conversion so the first few pixels
      // of the player's drag survive the transition to the manual camera.
      r.yaw+=aim.angle;r.pitch=clamp(r.pitch+aim.tilt,-.69,1.34)
      r.zoom=clamp(zoom*aim.boom*magnification(fov,aim.extra),.48,2.86)
      aim.angle=aim.tilt=r.trolleyView=r.opening=r.atWindow=0
      aim.boom*=zoom/r.zoom
      aim.y+=(zoom-r.zoom)*.077
      carry={...aim,age:0}
   }else if(carry){
      carry.age+=dt
      const w=1-ease(0,.513,carry.age)
      const extra=carry.extra*w
      const offset=carry.boom*magnification(fov,carry.extra)-1
      aim.boom*=(1+offset*w)/magnification(fov,extra)
      aim.extra+=extra
      aim.shiftX+=carry.shiftX*w;aim.shiftY+=carry.shiftY*w
      aim.x+=carry.x*w;aim.y+=carry.y*w;aim.z+=carry.z*w
      aim.focus*=mix(1,carry.focus,w)
      if(!w)carry=null
   }
   if(!take&&shot&&shot!==active){
      // Returning from a bite on a walk/jump can otherwise change the
      // viewing angle, focal length and target all in a single frame.
      const turn=Math.abs(wrap(previous.angle-aim.angle))
      release={from:previous,age:0,duration:clamp(.32*turn,.32,.87)}
   }
   if(release){
      const {from,duration}=release
      const w=1-ease(0,duration,release.age+=dt)
      aim.angle+=wrap(from.angle-aim.angle)*w
      for(const key of lensFields)aim[key]=mix(aim[key],from[key],w)
      if(!w)release=null
   }
   shot=active
   previous=shot||release?{...aim}:null
   lastYaw=r.yaw;lastPitch=r.pitch
   return aim
 }
}
