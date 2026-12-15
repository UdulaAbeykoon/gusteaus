import {refreshNormals} from '../house/smoothing.js'
import {BufferGeometry,BufferAttribute,DynamicDrawUsage} from 'three'
import {ease,clamp,mix} from '../../run.js'
const {PI,sin,cos,max,min,sqrt,abs,pow,hypot,atan2,exp}=Math
export const crepeRadius=.131,thickness=.00214
// Smoothly wrap a thin sheet around a circular crease. The outer layers
// run farther than the lining. A second fold needs room for the first.
function crease(v,x,y,angle,radius){
 if(x<=0||angle<=0){v.x=x;v.y=y;return}
 const a=min(angle,x/radius),d=x-a*radius
 const u=cos(a),w=sin(a)
 v.x=(radius-y)*w+d*u
 v.y=radius-(radius-y)*u+d*w
}
const butter=(a,t)=>sin(a*13.4+t)*cos(a*18.1-t)+.47*sin(a*37.51+.41)
export function crepeShape(n=60){
 const g=new BufferGeometry(),index=[]
 const M=(n+1)**2
 const count=M*2
 const colour=new Float32Array(count*3)
 const uv=new Float32Array(count*2)
 const pos=new Float32Array(count*3),profile=[]
 const boundary=[]
 // A square parameter domain preserves both fold axes while the outer
 // boundary remains round. Give the wet edge a torn, slightly uneven lip.
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const a=2*i/n-1,b=2*j/n-1
    const u=a*sqrt(1-.5*b*b),v=b*sqrt(1-.5*a*a)
    const r=hypot(u,v),t=atan2(v,u)
    const edge=ease(.791,1,r)
    const k=crepeRadius*(1+edge*(.011*sin(8*t)+.013*sin(17*t+.62)+.008*cos(57*t)))
    const wobble=.413*sin(t*11)+.346*cos(t*19)+.163*cos(t*29)
    const lace=1-.364*edge*(.78+.42*wobble)
    // Each air pocket has its own nucleation time as the batter sets.
    const A=12.3*u+1.214*sin(6*v),B=12.3*v-.841*cos(21*u)
    const m=Math.round(A),l=Math.round(B)
    const h=sin(m*5.712+l*12.763)*21732
    const seed=h-Math.floor(h)
    const D=(A-m)**2+(B-l)**2
    const air=exp(-D*(21+44*seed))*(.0041-.0031*seed)*ease(.94,.611,r)
    const pores=sin(214*u-9*v)*cos(61*v+114*u)+.616*cos(483*v)
    const shade=lace*(.945+.027*pores+.017*cos(12*t+r*7))
    const pore=.000107*pores
    const id=j*(n+1)+i
    profile.push({x:k*u,z:k*v,r,edge,wobble,seed,air,pore,half:.5*thickness*lace})
    for(let side=0;side<2;side++){
       const key=side*M+id
       uv[2*key]=.501+.472*(side?-u:u)
       uv[2*key+1]=(side?.75:.25)+.232*v
       colour[key*3]=shade
       colour[key*3+1]=shade*(.977-.137*edge)
       colour[key*3+2]=shade*(.931-.216*edge)
       if(!i||!j)continue
       const a=key-n-2,b=a+1,c=key-1,d=key
       if(!side)index.push(a,c,b,b,c,d)
       else index.push(a,b,c,b,d,c)
    }
 }
 for(let i=0;i<n;i++)boundary.push(i)
 for(let j=0;j<n;j++)boundary.push(j*(n+1)+n)
 for(let i=n;i>0;i--)boundary.push(M-n-1+i)
 for(let j=n;j>0;j--)boundary.push(j*(n+1))
 for(let i=0;i<boundary.length;i++){
    const j=boundary[i],k=boundary[(i+1)%boundary.length]
    index.push(j,k,j+M,k,k+M,j+M)
 }
 g.setIndex(index)
 const xyz=new BufferAttribute(pos,3).setUsage(DynamicDrawUsage)
 g.setAttribute('position',xyz)
 g.setAttribute('uv',new BufferAttribute(uv,2))
 g.setAttribute('color',new BufferAttribute(colour,3))
 const temp={x:0,y:0}
 let last
 function form({fill=1,sear=1,air=0,flip=0,flow=0,angle=0,rim=0,fold=0,droop=0}={}){
    const key=[fill,sear,air,flip,flow,angle,rim,fold,droop].join(':')
    if(last===key)return
    last=key
    const roll=PI*flip,C=cos(roll),S=sin(roll)
    const first=ease(.044,.442,fold),second=ease(.512,.91,fold)
    const spread=sqrt(clamp(fill))*(.686+.314*ease(.0,.645,sear))
    const base=.00098*(1-sear),hot=ease(.13,.96,sear)
    const centreX=.059*ease(.358,.501,fold),centreZ=.054*ease(.813,.99,fold)
    const forward=cos(angle),across=sin(angle)
    const close=ease(.348,.803,flip)
    for(let i=0;i<M;i++){
       const {x:X,z:Z,edge,r,wobble,pore,seed,half,air:bubble}=profile[i]
       const w=flow*(1-hot)
       const run=(X*across+Z*forward)/crepeRadius
       const size=spread*(1+w*(.091*run+.052*edge*wobble))
       const lift=bubble*ease(.041+.456*seed,.254+.47*seed,sear)*(1-ease(.568+.237*seed,.924+.056*seed,sear))
       const lip=edge*(.0014+.0012*wobble)*hot
       const ripple=lift+lip+pore*(.15+.85*hot)
       const bend=(.0034*sin(X*52+Z*27)+.018*(r*r-.481))*(2*flip-1)*air
       for(let side=0;side<2;side++){
          let x=size*X,z=size*Z,y=ripple*(1-2*close)+(side?-half:half)*(1+.046*wobble)+base
          const h=y*C-z*S+bend
          z=y*S+z*C;y=h
          if(rim){
             const e=ease(.003,.106,x)
             y+=e*rim*(.062-.033*ease(.097,.135,x));x-=rim*e*.029
          }
          if(fold){
             // Offset the crease by half the arc consumed by the fold.
             // Let the lower edge extend a little beyond its neighbour.
             const a=.00337*first,b=.0114*second
             crease(temp,a-x,y,first*PI,.00336)
             x=a-temp.x-centreX;y=temp.y
             crease(temp,b-z,y,second*PI,.00956)
             z=b-temp.x-centreZ;y=temp.y
             y+=.001*ease(.021,.078,x-.43*z)*second
          }
          y-=droop*.027*(z*z+x*x)/(.116*.116)
          const k=3*(side*M+i)
          pos[k]=x;pos[k+1]=y;pos[k+2]=z
       }
    }
    xyz.needsUpdate=true
    refreshNormals(g)
    g.computeBoundingBox();g.computeBoundingSphere()
 }
 form()
 return {g,form}
}
