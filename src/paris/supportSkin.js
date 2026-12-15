import {marquise as cloth,stripes} from './marquise.js'
import {signAt,dx,dz,strokes,metalRadius,edgeDepth,brassSamples} from './letter.js'

// Evaluate the same two triangles as the cloth patch. In the powder's
// feathered margin use the top of both skins, within 1.4 mm of the fabric.
function plane(columns,rows,getY){
 const values=new Float32Array((columns+1)*(rows+1))
 for(let k=0;k<values.length;k++)values[k]=getY(k,k%(columns+1),Math.floor(k/(columns+1)))
 const stride=columns+1
 return (u,v)=>{
    const x=u*columns,y=v*rows
    const i=Math.min(columns-1,Math.floor(x)),j=Math.min(rows-1,Math.floor(y))
    const a=x-i,b=y-j,q=i+j*stride
    return a>b?values[q]*(1-a)+(a-b)*values[q+1]+b*values[q+stride+1]:
       values[q]*(1-b)+(b-a)*values[q+stride]+a*values[q+stride+1]
 }
}
// Read live y coordinates. The vertices retain their base x,z during a wave.
function livePlane(position,columns,rows){
 const stride=columns+1
 return (u,v)=>{
    const x=u*columns,y=v*rows
    const i=Math.min(columns-1,Math.floor(x)),j=Math.min(rows-1,Math.floor(y))
    const a=x-i,b=y-j,q=3*(i+j*stride)+1,w=3*stride
    return a>b?position[q]*(1-a)+(a-b)*position[q+3]+b*position[q+w+3]:
       position[q]*(1-b)+(b-a)*position[q+w]+a*position[q+w+3]
 }
}
export function clothSupport(geometry,N,M,scene){
 const {r,z0,z1}=cloth
 const attr=geometry.attributes
 const panels=Array.from({length:stripes},(_,i)=>{
    const g=scene.getObjectByName('Canvas '+i).geometry
    return livePlane(g.attributes.position.array,22,123)
 })
 const snow=livePlane(attr.position.array,N,M)
 const layer=plane(N,M,k=>attr.layer.getX(k))
 return (x,z)=>{
    const u=.5+x/(2*r),v=(z0-z)/(z0-z1)
    if(u<0||u>1||v<0||v>1)return null
    const j=Math.min(stripes-1,Math.floor(u*stripes)),low=panels[j](u*stripes-j,v)
    return layer(u,v)<-.013?low:Math.max(low,snow(u,v))
 }
}

// Project a vertical ray into the letter plane and form the upper envelope
// of the curved crown. Every depth row follows the folded brass section.
const [ox,,oz]=signAt(0,0)
const points=strokes[0].getSpacedPoints(brassSamples).filter(p=>p.y>17.95)
const profile=points.map(p=>({u:(p.x-ox)*dx-(p.z-oz)*dz,y:p.y}))
const edge=-.855,span=1.934
let crown
function crownSurface(){
 const strip=new Float32Array(773)
 for(let j=0;j<strip.length;j++){
    const u=edge+span*j/(strip.length-1)
    let h=17.91
    for(let i=1;i<profile.length;i++){
       const a=profile[i-1],b=profile[i]
       if(u<Math.min(a.u,b.u)||u>Math.max(a.u,b.u))continue
       h=Math.max(h,a.y+(u-a.u)*(b.y-a.y)/(b.u-a.u))
    }
    strip[j]=h
 }
 const n=706,m=173
 const base=plane(n,m,(_,i,j)=>{
    const u=edge+span*i/n,q=edgeDepth*j/m
    const r2=metalRadius(q)**2
    const k=(u-edge)*(strip.length-1)/span
    const d=Math.sqrt(r2)*(strip.length-1)/span
    let h=17.91
    for(let l=Math.max(0,Math.ceil(k-d));l<=Math.min(strip.length-1,k+d);l++){
       const v=(k-l)*span/(strip.length-1)
       h=Math.max(h,strip[l]+Math.sqrt(Math.max(0,r2-v*v)))
    }
    return h+.00018
 })
 return (x,z,tail=false)=>{
    const u=((x-ox)*dx-(z-oz)*dz-edge)/span
    const q=Math.abs((z-oz)*dx+(x-ox)*dz)/edgeDepth
    if(u<0||u>1)return null
    // A moving link cannot bend around the brass welt in one step.
    // Continue the tangent as a curved guide for the approaching tail.
    if(tail&&q>.756){
       if(q>1.548)return null
       return base(u,.756)+.001-.086*(q-.756)**2
    }
    return q<=1?base(u,q):null
 }
}
export function atSign(x,z){
 return (crown??=crownSurface())(x,z)
}
export function tailAtSign(x,z){
 return (crown??=crownSurface())(x,z,true)
}
export function letterFlight(x,y,z){
 return y>18.142&&y<19.007&&Math.abs(x-ox)<1.13&&Math.abs(z-oz)<.69
}
