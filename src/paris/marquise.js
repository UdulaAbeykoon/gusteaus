// Tensioned fabric stretches from the sill out to a scalloped valance.
// Dimensions in metres are shared by the cloth, snow, armature and controller.
export const marquise={kind:'canvas',zone:'striped',x:0,z0:10.493,z1:7.13,hem:7.54,top:15.077,end:16.066,r:2.768,bend:0}
export const stripes=15

// The cornice turns back behind the fabric. The last strip rests on the
// rounded edge of the stone and cannot deflect down through it.
export const fascia={front:8.034,y:16.0045,half:marquise.r+.006}
export function relieveCornice(x,z,w,d,y0,y1,emit){
   const {front,half}=fascia
   const l=x-w*.5,r=x+w*.5,n=z-d*.5,s=z+d*.5
   if(y0>fascia.y||y1<15.86||l>=half||r<=-half||s<=front)return emit(x,z,w,d)
   // Keep the blocks outside the opening continuous around both corners.
   if(n<front)emit(x,(n+front)*.5,w,front-n)
   for(const [lo,hi] of [[l,-half],[half,r]]){
      if(hi>lo)emit((lo+hi)/2,(front+s)*.5,hi-lo,s-front)
   }
}

// Fundamental deflection of the panel plus an outward damped pulse.
// The iron side rails, the front roller and the top seam are fixed.
export function deflection(hit,x,z){
 if(!hit)return 0
 const edge=Math.min(marquise.r-Math.abs(x),marquise.z0-z,z-fascia.front)
 if(edge<=0)return 0
 const t=hit.age,dx=x-hit.x,dz=z-hit.z
 const d2=dx*dx+dz*dz
 if(d2>(t*8.61+1.62)**2)return 0
 const w=Math.min(1,edge/.327),fixed=w*w*(3-2*w)
 const wave=Math.sqrt(d2+.001)-t*8.61
 const pulse=(.035*Math.exp(-wave*wave*7.94)-.021*Math.exp(-((wave+.49)**2)*14.761))
 const seat=.042*Math.sin(32.413*t)*Math.exp(-10.748*t-d2*2.263)
 const envelope=Math.min(1,t/.03)*Math.max(0,1-(t/.773)**2)*Math.exp(-4.974*t)
 return -fixed*hit.amount*(seat+pulse*envelope)
}
