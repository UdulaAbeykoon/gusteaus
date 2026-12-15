import {Color,Vector3} from 'three'
import {ease,mix} from '../run.js'
import {berth} from './seine.js'
import {cabin,offsetAt} from './mooring.js'
import {lampStand} from './roofplan.js'

// Keep the number of lights in the shader constant. Off the quay, the
// same two lights illuminate the lantern and the window at the roof run.
export function passengerLights(lantern,nightLight,bounce,rim,fill,sky,moon){
 const {x,y,z}=berth,S=2.43
 const white=new Color(0xffe5c1),pink=new Color(0xcb8166),gold=new Color(0xffc680),blue=new Color(0xabcaff)
 const centre=new Vector3()
 const lights=[lantern,nightLight]
 return (p,f)=>{
   const u=p.x-x,v=p.z-z,w=p.y-y
   if(Math.abs(u)>18||Math.abs(v)>19||w>13){
      lantern.position.set(lampStand.x,lampStand.y,lampStand.z+.096);nightLight.position.set(-1.09,24.78,80.935)
      lantern.intensity=1.081;nightLight.intensity=3.32
      return 0
   }
   const loft=(1-ease(cabin.h-.42,cabin.h+.13,w))*(1-ease(1.292,2.207,-w))
   const onboard=(1-ease(6.079,7.549,Math.abs(u)))*(1-ease(1.976,2.279,Math.abs(v)))*loft
   // Nearest ceiling globes. Crossfade a third at the end of each
   // interval so there is no light popping as the player changes table.
   for(let q=0;q<2;q++){
      const lamp=lights[q],i=Math.round((u/S-q)/2)*2+q,d=Math.abs(u/S-i)
      const sourceX=x+i*S
      lamp.position.set(sourceX,y+1.646+offsetAt(f,sourceX,z),z)
      lamp.intensity=Math.abs(i)>2?0:4.18*(1-ease(.69,1,d))*(.72+.28*loft)
   }
   if(onboard<=0)return 0
   const centreY=y+offsetAt(f,p.x,z)
   sky.color.lerp(white,onboard);sky.groundColor.lerp(pink,onboard)
   sky.intensity=mix(sky.intensity,.557,onboard)
   moon.color.lerp(gold,onboard)
   centre.set(p.x+1.019,centreY+1.974,z+.662)
   moon.position.lerp(centre,onboard);moon.intensity=mix(moon.intensity,.843,onboard)
   bounce.position.lerp(centre.set(p.x-.184,centreY+1.271,z+1.102),onboard)
   bounce.intensity=mix(bounce.intensity,1.65,onboard);bounce.color.lerp(gold,onboard)
   rim.color.lerp(blue,onboard)
   rim.position.lerp(centre.set(p.x+.88,p.y+.851,z-1.869),onboard)
   rim.intensity=mix(rim.intensity,2.08,onboard)
   fill.color.lerp(white,onboard*.964)
   return onboard
 }
}
