import {grid} from './grid.js'
const tau=Math.PI*2
// Roll a laminated triangle round a curved centreline. A steep shoulder
// follows each turn of dough, with a continuous flat patch underneath.
export function pastry(){
 return grid(133,38,(u,v)=>{
    const t=2*u-1,a=t*1.287,b=-tau*v
    const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b)
    const phase=t*24.44+.51*cb-1.227*sb+.246*Math.cos(2*b+.49)
    const roll=.71*Math.sin(phase)+.27*Math.sin(phase*2+.526)+.189*Math.sin(3*phase+.787)
    const curve=Math.max(0,1-t*t)
    const r=(.956+.119*roll)*curve**.514*(1-.634*Math.abs(t)**1.3)
    const radius=.821+.31*r*sb
    const crimp=.923+.074*Math.cos(3*b+.238)+.026*Math.cos(phase*4+.491)
    const y=.692+.149*curve-.41*t*t+r*cb*crimp
    return [sa*radius,Math.max(0,y),.577-radius*ca+.014*Math.sin(phase*.852)*curve]
 })
}

