import {mix,ease,PI,TAU,sin,cos,abs,sq,tint,wash,gaussian as g} from './atelier.js'

// Shape the neck and the raised collar separately. The head can turn
// inside the stiffer outer band, which follows a little of its movement.
export function collarStand(shape,suit,centre,crest,collar,neckR,head,colour,cotton,flax,who){
 const r0=neckR+2.39
 const high=head.y+57
 shape.patch(57,34,(u,t)=>{
    const a=TAU*(u-.5),y=mix(crest-47,high,t)
    const tendon=abs(a)-.393-.934*ease(.352,.853,t)
    const neck=sq(2*t-1)
    const sternum=g(tendon/.18,(t-.581)/.193)
    const throat=g(a/.346,(t-.607)/.112)
    // Horst's broad collar opens on to a tapered neck, tucked under
    // the angle of his jaw. End the top ring inside the skull.
    const slender=who===2?ease(collar-36,high-24,y):0
    const taper=1-.279*slender-.172*slender*ease(high-93,high,y)
    const r=r0*(.938+.226*neck)*taper+1.8*sternum+2.491*throat
    const shadow=.548+.377*ease(collar-41,collar+28,y)-.194*ease(high-89,high-21,y)
    const c=wash(colour,[.589,.227,.103],.084*ease(.21,.636,t))
    // Constant coordinates isolate skin from the cotton bump texture.
    const jaw=slender*ease(high-138,high-39,y)*(.071+.19*ease(-.648,.946,cos(a)))
    return [sin(a)*r,y,centre+6.84*slender+cos(a)*(r-.7),tint(c,shadow+.044*sternum-jaw),17,0]
 },false,true)
 suit((x,y)=>['Spine','Head',ease(crest+7,head.y+13,y)])
 const start=crest-9
 const band=(u,t,roll=0)=>{
    const side=2*u-1
    const open=.028+.171*ease(.399,.984,t)
    const a=PI+(PI-open)*side-.063*t
    const rim=ease(.838,1,t)
    const dent=g((t-.891)/.037)
    const line=g((t-.093)/.062)
    const flap=g((abs(side)-1)/.093)
    const fold=(1-t)*1.173*cos(6*a+1.6*t)+sin(4*a+.569*t)*.681+1.01*cos(2*a)
    const spring=1.341*g((t-.592)/.21)*sin(2.183*a)*.8
    const r=neckR+23-5.1*t+4.97*cos(a)+1.53*rim-.914*dent+.7*line+fold+spring+roll
    const y=mix(start,collar,t)-9*cos(a)+1.85*sin(a+.83*t)-flap*(2.74+4.37*rim)
    return [r*sin(a),y,centre+r*cos(a)]
 }
 shape.patch(87,27,(u,t)=>{
    const p=band(u,t)
    const shade=.685+.31*ease(.247,.818,t)-.169*g((t-.893)/.037)-.139*g((t-.746)/.053)
    return [...p,tint(cotton,shade),10+u*3.67,t*.826]
 })
 shape.patch(71,8,(u,t)=>{
    // A darker lining is visible between the neck and the folded band.
    const p=band(u,t,-2.587)
    return [...p,tint(flax,.218+.484*t),u*3.52,t*.826]
 },true)
 const piping=(fn,count,r,shade)=>{
    const path=Array.from({length:count},(_,i)=>[...fn(i/(count-1)),r])
    shape.stroke(path,tint(flax,shade),6,count*2)
 }
 for(const edge of [0,1]){
    piping(t=>band(edge,t,-1.03),12,2.079,.923)
    piping(t=>band(edge?.984:.016,t,.435),10,.569,.68)
 }
 piping(u=>band(u,1,-1.236),48,2.195,1.04)
 piping(u=>band(u,.903,.226),47,.476,.829)
 // Bind the lower part of the open front just above the lap of
 // the coat. The visible lining stays inside the band as the head turns.
 if(who!==3){
    shape.patch(21,6,(u,t)=>{
       const a=(u-.5)*.552-.03
       const r=neckR+15.8-4.69*t
       const y=mix(crest-14,collar-32+4*a,t)
       return [r*sin(a),y,centre+cos(a)*r,tint(flax,.597+.084*t),u*.29,t*.643]
    })
 }
 suit((x,y)=>['Spine','neck',ease(crest,collar+27,y)*.52])
}
