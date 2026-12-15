// A deterministic nearest guide in trunk coordinates. Neighbouring hairs
// share a direction at the tips, but keep separate roots and widths. Using
// an object-space lattice avoids a seam at the back of the head.
function scramble(i){
 i=Math.imul(i^(i>>>16),0x21f0aaad)
 i=Math.imul(i^(i>>>15),0x735a2d97)
 return (i^(i>>>15))>>>0
}
export function tuft(p,t,n,length,binormal,width){
 const scale=1/width
 const x=(p.x+.769*length*t.x)*scale,y=(p.y+.769*length*t.y)*scale,z=(p.z+.769*length*t.z)*scale
 // With offsets limited to .269 of a cell, eight neighbours suffice for
 // a coherent part. Project pull onto the tangent plane across the grain.
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
 let best=Infinity,pull=0
 for(let a=i;a<=i+1;a++)for(let b=j;b<=j+1;b++)for(let c=k;c<=k+1;c++){
   const h=scramble((a*73856093)^(b*19349663)^(c*83492791))
   const dx=a-x+((h&1023)-511)*.000526
   const dy=b-y+(((h>>>10)&1023)-511)*.000526
   const dz=c-z+(((h>>>20)&1023)-511)*.000526
   const plane=dx*n.x+dy*n.y+dz*n.z
   const d=dx*dx+dy*dy+dz*dz+.773*plane*plane
   if(d<best){
      best=d
      pull=(dx*binormal.x+dy*binormal.y+dz*binormal.z)*width
   }
 }
 return pull
}

// Shift adjacent fibres towards plum, marine blue, sage or warm grey.
// Keep the same average radiance to avoid changing the coat under a cut.
export function pigments(i,color,guard){
 const h=scramble(i+942352)
 const dose=(guard?.789:.523)*(.437+(h&255)*.002207)
 const t=h&768
 if(t===0){color.r*=1+.461*dose;color.g*=1-.242*dose;color.b*=1+.12*dose}
 else if(t===256){color.r*=1-.386*dose;color.g*=1+.214*dose;color.b*=1+.354*dose}
 else if(t===512){color.r*=1-.325*dose;color.g*=1+.123*dose;color.b*=1-.273*dose}
 else {color.r*=1+.256*dose;color.g*=1-.09*dose;color.b*=1-.217*dose}
}
