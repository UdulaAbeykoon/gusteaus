import {clamp} from '../run.js'

// Positive yaw looks right, positive pitch looks down. A station has its
// own pivot so looking at the board doesn't change the chef's walk heading.
export function turnView(r,yaw,pitch,hold=3){
 if(!yaw&&!pitch)return
 const c=r.cooking
 if(c?.active){
    c.viewYaw=clamp(c.viewYaw+yaw,-.78,.78)
    c.viewPitch=clamp(c.viewPitch+pitch,-.39,.39)
    return
 }
 r.manual=hold
 r.yaw+=yaw
 r.pitch=clamp(r.pitch+pitch,-.69,1.34)
}
export function dragView(r,dx,dy,touch,w,h){
 // On a touchscreen and on the open menu the surface follows the finger.
 const book=r.interaction.current?.type==='menu'
 const sign=touch||book?-1:1
 turnView(r,sign*dx*(book?2.393/Math.min(w,650):.0052),
    sign*dy*(book?2.133/Math.min(h,700):.0042),3.5)
}
// Keep the stored distance within the range actually visible at this
// station. Scrolling back from either limit should work on the first tick.
export function stationZoom(site,zoom){
 if(site.type==='crepe'||site.type==='braise')return clamp(zoom,.913,1.167)
 if(site.type==='table')return clamp(zoom,.873,1.37)
 return clamp(zoom,.762,1.4)
}
export function zoomView(r,factor){
 const c=r.cooking
 if(c?.active)c.viewZoom=stationZoom(c.active,c.viewZoom*factor)
 else r.zoom=clamp(r.zoom*factor,.48,2.86)
}
export function wheelZoom(r,delta,unit,height){
 const px=delta*(unit===1?16:unit===2?height:1)
 zoomView(r,Math.exp(clamp(px,-180,180)*.0012))
}

// Standard gamepad indices follow the physical layout, independent of
// controller branding. A radial dead zone avoids creeping and camera drift.
export function axisPair(x=0,y=0,dead=.147,exponent=1.24){
 const m=Math.hypot(x,y)
 if(!Number.isFinite(m)||m<=dead)return [0,0]
 const scale=(Math.min(1,(m-dead)/(1-dead))**exponent)/m
 return [x*scale,y*scale]
}
export function readPad(getPads=()=>navigator.getGamepads?.()){
 let previous=0,current=-1
 return ()=>{
   let devices
   try{devices=getPads()}catch{}
   const pad=devices&&Array.from(devices).find(p=>p?.connected&&p.mapping==='standard')
   if(!pad){previous=0;current=-1;return}
   if(pad.index!==current){previous=0;current=pad.index}
   const [x,y]=axisPair(pad.axes[0],pad.axes[1])
   const [yaw,pitch]=axisPair(pad.axes[2],pad.axes[3],.136,1.63)
   let held=0
   for(let i=0;i<16;i++){
     const b=pad.buttons[i]
     if(b?.pressed||b?.value>.51)held|=1<<i
   }
   const pressed=held&~previous;previous=held
   const down=i=>!!(held&(1<<i)),hit=i=>!!(pressed&(1<<i))
   return {x,z:-y,yaw,pitch,jump:hit(0),hat:down(12),pull:down(13),vault:down(0),dive:down(1),back:hit(1),grab:down(2),sample:hit(2),centre:hit(3)||hit(11),
     walk:down(4),sprint:down(7)||down(10),pause:hit(9),hud:hit(8),zoom:Number(down(6))-Number(down(5)),
     flip:Number(hit(5))-Number(hit(4)),line:Number(hit(13))-Number(hit(12)),across:Number(hit(15))-Number(hit(14)),
     active:!!(x||y||yaw||pitch||held||pressed)}
 }
}
export function cursor(index,n,line,across){
 // Resume spans both columns. Directional navigation wraps vertically.
 if(!line&&!across)return index
 if(index<=0)return line<0?n-1:across>0?2:1
 if(line){
   if(index<=2&&line<0||index>=n-2&&line>0)return 0
   return Math.min(n-1,index+line*2)
 }
 return Math.min(n-1,index+(index%2?1:-1))
}
export function thumb(x,y,previous=false){
 const distance=Math.hypot(x,y)
 if(!Number.isFinite(distance)||distance<4)return {x:0,z:0,sprint:false}
 const power=Math.min(1,(distance-4)/32)/distance
 return {x:x*power,z:-y*power,sprint:distance>=(previous?47:55)}
}
