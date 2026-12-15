// Frames at 60 Hz for the uninterrupted playable roof route.
export const marks=[13,57,117,163,236,289,342,377,415,441,491,519]
export const vaultMarks=marks.map((n,i)=>[i+4,n/60])
export const outlineIndex=frame=>marks.includes(frame)?4+marks.indexOf(frame):null
export function overlap(a,b,w=514,h=902){
   const bytes=new Uint8Array(w*h)
   let onlyA=0,onlyB=0,both=0
   for(let i=0;i<a.length;i+=2)bytes.fill(1,a[i],a[i]+a[i+1])
   for(let i=0;i<b.length;i+=2)for(let k=b[i];k<b[i]+b[i+1];k++)bytes[k]|=2
   for(const code of bytes){
      if(code===1)onlyA++
      if(code===2)onlyB++
      if(code===3)both++
   }
   return 100*both/(both+onlyA+onlyB)
}
