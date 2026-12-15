import {marquise,stripes} from './marquise.js'
import {court} from './cour.js'
import {crossTube,passage,gable} from './galerie.js'
// Snow is a signed layer above a continuous slate, zinc or canvas surface.
// Sampling it in the controller and the renderer keeps the feet on top.
function hash(i,j){
 let q=Math.imul(i,374761393)+Math.imul(j,668265263)
 q=Math.imul(q^(q>>>13),1274126177)
 return ((q^(q>>>16))>>>0)/4294967296
}
const unit=v=>Math.max(0,Math.min(1,v))
const ease=t=>t*t*(3-2*t)
const smooth=(a,b,x)=>ease(unit((x-a)/(b-a)))
export function noise(x,z){
 const i=Math.floor(x),j=Math.floor(z),u=ease(x-i),v=ease(z-j)
 return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v
}
const fractal=(x,z)=>noise(x,z)*.63+noise(x*2.211,z*2.211)*.241+noise(x*4.527,z*4.527)*.086+noise(x*10.961,z*10.961)*.043
// The open centre of the path is swept by feet. The deeper banks follow
// the parapet and the drain, with smaller windswept tongues in their lee.
export function snowField(id,x,z){
 const X=Math.abs(x)
 if(id==='awning'){
   const {r,z0,z1}=marquise
   if(X>r||z<z1||z>z0)return -.1
   const grain=fractal(x*7.39,z*5.83)-.5,wind=fractal(x*1.46,z*.77)-.5
   const edge=Math.max(smooth(r-.359,r-.031,X+wind*.367+.191*grain),
     smooth(z0-.382,z0-.034,z+wind*.482+.237*grain),1-smooth(7.52,7.961,z-wind*.717))
   // The canopy has channels where powder adheres to each stitched welt.
   const channel=.5+.5*Math.cos((x+r)*stripes*Math.PI/r+.69*wind+.44*grain)
   const streak=fractal(x*4.473+wind*.938,z*1.814)
   const spray=smooth(.458,.86,streak+grain*.55+wind*.061+.062*edge)
   const grit=(noise(x*27,z*23)-.5)
   const band=smooth(.368,.863,fractal(x*.805+11,z*2.067))
   const cover=edge*(.062+grain*.027+wind*.029)+.019*spray+.006*band+.014*grain+.0045*grit
      +.012*channel**5*smooth(.391,.654,streak+.25*wind)+.006*channel**3-.014
   // Lumps break away from the upper ledge, collect at the bottom of
   // each panel, and are thinnest where the steep cloth sheds its snow.
   const debris=fractal(x*10.78+wind*2.1,z*9.3+.69*wind)
   const ice=.013*smooth(.361,.699,debris+.36*grain)*smooth(.144,.607,edge+channel*.218+.039+wind*.34)
   const mound=smooth(z0-.73,z0-.162,z+grain*.172+wind*.593)
   const corner=smooth(r-.786,r-.342,X+.093*wind+.051*grain)
   const lee=corner*smooth(z0-.702,z0-.262,z+.177*wind+.069*grain)
   const fleck=mound*(.018*debris+.017*spray)+ice+lee*(.033+.013*grain+.012*debris)+.012*corner*(debris+.32)
   const worn=1-.825*(1-smooth(7.148,7.816,z))*(1-smooth(.043,.367,X))
   return Math.min((cover+fleck)*worn,(r+.012-X)*2.17,(z0+.023-z)*1.462,(z-z1)*.67)
 }
 if(id==='ridge'){
   const {n,s,l,r}=passage
   const edge=Math.min(x-l,r-x,s-z,z-n)
   if(edge<0)return -.1
   const wind=fractal(1.494*x,1.071*z)-.5
   const grain=fractal(8.9*x,7.6*z)-.5
   const plume=fractal(x*3.89+4,z*1.561)-.5
   const lip=smooth(.381,.859,X+.661*wind+.269*grain+.416*plume)
   const scatter=smooth(.234,.493,Math.abs(x-.064)+wind*.43+plume*.529)
   const d=Math.abs(z-crossTube)
   const shoe=smooth(.611,.134,d+wind*.361+grain*.303)
   const snow=.117*lip+.077*scatter+.063*shoe+.136*wind+.026*grain+.037*plume-.048
   // Copper warms a narrow seam along the centre of the drain.
   return Math.min(edge*.749-.011,snow-.051*smooth(.128,.047,d)*(1-scatter))
 }
 const home=id==='home'
 const runOff=home?Math.max(court.l-x,court.n-z,z-court.s):1e3
 if(runOff<-.017)return -.1
 if(home&&(x< -4.173||x>4.028||z<72||z>88))return -.1
 if(!home&&(X>5.6||z<52.93||z>passage.n))return -.1
 const coarse=fractal(x*1.18,z*.847)-.5
 const drift=fractal(1.673*x+11,z*.394)-.5
 const grain=fractal(x*5.76,z*5.76)-.5
 const bank=home?Math.min(Math.abs(x+1.87),Math.abs(x-1.947)):Math.abs(X-4.69)
 let d=smooth(home?1.304:1.648,.236,bank+.937*drift+.682*coarse+grain*.315)
 if(home){
   d=Math.max(d,smooth(1.885,.265,bank+1.22*drift+.769*coarse+grain*.393)*.64)
   const lee=1-smooth(.18,.732,Math.abs(X-(x>0?1.032+.536*smooth(81.36,82.23,z):1.567)+coarse*.52))
   d=Math.max(d,lee*(.381+.61*drift)*smooth(.137,1.054,Math.abs(z-77.02)))
   const path=.593+.348*drift+.303*coarse+.225*grain
   const curl=1-smooth(.117,1.32,Math.abs(z-74.23))
   d=Math.max(d,smooth(path-.154,path+.531,X)*(.533+.18*curl))
   d*=smooth(72.086,73.281,z)
 }else{
   const inlet=smooth(67.09,66.537,z)
   d=Math.max(d,smooth(.39+.392*drift,.995+.483*drift,X)*(.609+.195*coarse),.918*smooth(1.573,.139,Math.abs(z-58)+coarse*2.302+grain*.464)*smooth(.095,1.841,X),
     .688*smooth(56.069,53,z+drift*2.618)*smooth(1.102,2.89,X))
   d*=inlet*(1-.308*smooth(59.26,63.43,z))
   const crest=smooth(gable.n,gable.n+.918,z)*smooth(gable.s,gable.s-1.243,z)
   const stripe=Math.abs(x-gable.c-.293*coarse+.172*grain)
   const lip=.773*smooth(.371,.096,stripe)*crest*smooth(-.066,-.294,x)
   const blanket=.521*smooth(.69,.052,Math.abs(z-61.938+.432*coarse+.133*grain))*smooth(1.288,.25,X)
   d=Math.max(d,lip,blanket)
 }
 const flurry=fractal(3.517*x,.886*z)
 const haze=smooth(.554,.787,flurry+.3*grain)
 let cover=(.242+coarse*.122+grain*.038)*d+.076*(coarse+.53*drift+grain*.438)+haze*.029-.041
 if(home&&X<1.17&&z>72.411){
    // The path between the flowerpots is swept. Snow pushed to the two
    // sides freezes in overlapping scallops, deeper on the sheltered side.
    const right=x>0
    const lane=smooth(72.412,74.255,z)*(1-smooth(84.164,86.16,z))
    const near=smooth(79.436,81.97,z)
    const seat=smooth(.812,.108,Math.abs(z-76.482))
    const plume=smooth(.433,.102,Math.abs(z-83.249))
    const gust=fractal(3.02*x+23,4.121*z)-.5
    const fluff=fractal(11.3*x,9.745*z)-.5
    const ice=noise(21.3*x,33.431*z)-.5
    const channel=right?.223-.069*near+.034*seat:
          .268-.068*near-.115*plume-.034*seat
    const scallop=channel+.113*gust+.066*fluff+.073*grain+.041*drift+.014*ice
    const shore=X-Math.max(.057,scallop)
    const knoll=smooth(.283,.062,Math.abs(z-75.329+.42*gust))*(right?1:.17)
    const roll=(.036+.009*near*right+.017*knoll+.042*coarse+.039*grain+.087*gust+.047*fluff)
    const toe=right?.421:.514
    const blanket=roll*smooth(-.023,.147,shore)+.077*smooth(.255,.743,shore)
        +.026*smooth(.317,.119,Math.abs(X-.684+.267*grain))*(.64-drift)
        +.024*fluff+.014*ice
    const lump=fractal(x*6.368,z*4.708)-.5
    const fingers=(.44+smooth(-.17,.25,lump)*.721)*smooth(.36,.042,Math.abs(X-toe+.337*gust))
    const loose=(.036+.142*lump+.065*grain)*fingers*smooth(-.123,.067,shore)
    const unpressed=Math.max(loose-.012-.193*Math.max(0,-shore),Math.min(.761*shore,blanket))
    const texture=right&&z<court.s?.611*unpressed-.006:unpressed
    const t=(1-smooth(.741,1.17,X))*lane
    cover=cover*(1-t)+t*texture
 }
 const edge=home?Math.min(x+4.173,4.028-x,z-72,88-z):Math.min(5.6-X,z-52.93,passage.n-z)
 const clear=home?Math.max(0,1.11-Math.abs(x+2.78))*smooth(75.068,74.13,z):
   Math.max(0,1.493-X)*smooth(54.68,53.42,z)+Math.max(0,.778-Math.abs(x+2.78))*smooth(65.08,66.5,z)
 if(!home&&z>59.466&&z<66.94&&X<.358){
    // A shallow wind lip crosses the line of travel. Its pitch on the
    // smooth centre stays below the stride limit even at full sprint.
    const ridge=.059*smooth(.653,.178,Math.abs(z-61.94+.049*coarse))+.016*(coarse+.338*grain)-.013
    const u=smooth(.127,.358,X)
    return Math.min(cover-.491*clear,edge*.754-.022)*u+ridge*(1-u)
 }
 return Math.min(cover-.491*clear,edge*.754-.022,runOff*1.094-.006)
}
export const snowDepth=(id,x,z)=>Math.max(0,snowField(id,x,z))
