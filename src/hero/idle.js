import {ease} from '../run.js'

// Most of the idle is held. The eyes notice a sound, the head turns a beat
// later, then the ears settle independently. Grooming follows the breath.
export function idleBeat(dwell){
 const t=dwell%15.823
 const window=(a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t))
 const check=window(3.426,3.639,4.221,4.973)
 const ears=window(3.272,3.431,3.89,4.568)
 const listen=window(12.977,13.31,13.771,14.456)
 const wash=window(9.26,9.644,10.748,11.26)
 const press=window(9.478,9.746,10.628,10.924)
 const stroke=(t-9.698)*11.152
 return {check,ears,listen,wash,press,stroke}
}

// The paws go to the rim first. The nose follows the dish down,
// inhales with the eyes shut and then rises into a wide-eyed smile.
export function aroma(age){
 const cue=(a,b,c,d)=>ease(a,b,age)*(1-ease(c,d,age))
 const reach=ease(.179,.563,age)**2.39*(1-ease(.858,1.238,age))
 const inhale=cue(1.354,1.642,1.787,1.944)
 const taste=cue(1.216,1.562,2.477,2.993)
 const surprise=cue(1.751,2.002,2.704,3.117)
 return {reach,inhale,taste,surprise}
}
