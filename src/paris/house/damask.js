import {occupied} from './reservations.js'
const tau=Math.PI*2
const roll={teacher:.026,judge:.045,'business-woman':.037,'elderly-man':.024,'elderly-woman':.024,man:.017}
const sat=x=>Math.max(0,Math.min(1,x))
const smooth=x=>sat(x)**2*(3-2*sat(x))
// Table angle is applied by the instance. z = cos(j*tau/count) in
// table space, so each tuck follows its chair when furniture is rotated.
export function damask(table,u,v){
 const a=(1-u)*tau,f=Math.min(1,v*17/3),t=Math.max(0,(v*17-3)/14)
 const pleat=Math.cos(18*a+Math.sin(a*4)*.72+.21*t)+.36*Math.sin(36*a+.631*t)+.196*Math.sin(6*a+4*t)
 let r=f*(.984+.043*(1-Math.exp(-t*18))+(.057*pleat+.044)*t**1.27)
 let y=-t*.508-.011*t+.0064*t*pleat+.032*Math.cos(4*a-.14)*t*t-.002*f
 if(table&&t>0)for(let j=0;j<table.count;j++){
    const guest=occupied(table.index,j)
    if(!guest)continue
    const p=a+j*tau/table.count
    if(Math.sin(p)<0)continue
    const s=table.r*Math.abs(Math.cos(p))
    if(s>.362)continue
    const contact=1-smooth((s-.193)/.157)
    const lift=guest.model==='elderly-woman'?.0745:guest.model==='business-woman'?.037:.022
    const neck=smooth((t-.102)/.293)
    const fall=smooth((t-.389)/.521)
    // The cloth falls inside the knees with a seam on either side.
    // A small hollow remains between the knees and under the seat.
    const radius=1-(.027-roll[guest.model]+lift*fall+.0033*Math.cos(71*s)+.008*pleat)*neck/table.r
    const gather=.026*Math.sin(2*Math.PI*contact)*neck
    r+=(radius-r)*contact*neck+gather
    y+=contact*t*t*(.024+lift*.36)
 }
 return [r*Math.cos(a),y,r*Math.sin(a)]
}
export const hasGuests=t=>Array.from({length:t.count},(_,j)=>occupied(t.index,j)).some(Boolean)
