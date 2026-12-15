import {tipZ,sailX} from './track.js'
import {CatmullRomCurve3,Vector3} from 'three'
// A folded marquee letter projecting over the lane. Depth from its middle
// plane, then the outside radius of the stamped return, in metres. The mesh
// and the paw solve read the same curved crown, reveal and rolled edge.
export const returnProfile=[
 [0,.189],[.052,.1888],[.129,.187],[.135,.1866],
 [.139,.184],[.143,.183],[.148,.184],[.152,.186],
 [.159,.1865],[.165,.185],[.169,.181],[.171,.175],[.1715,.163],
 [.175,.162],[.192,.161],[.197,.1635],[.2,.165],
 [.206,.165],[.21,.162],[.212,.157],[.2125,.151]
]
export const faceDepth=.183,edgeDepth=returnProfile.at(-1)[0]
export function metalRadius(depth){
 const d=Math.abs(depth)
 for(let i=1;i<returnProfile.length;i++){
    const [q,r]=returnProfile[i]
    if(d>q)continue
    const [a,b]=returnProfile[i-1]
    return b+(r-b)*(d-a)/(q-a)
 }
 return null
}
export const brassSamples=127
const letters=[
  [[.981,.651],[1.014,.802],[.783,.977],[.172,1.084],[-.39,.992],[-1.025,.57],[-1.216,-.013],[-1.033,-.589],[-.548,-.947],[.124,-1.032],[.688,-.843],[.961,-.524],[.991,.013]],
  [[.031,.003],[.513,.036],[1.012,.052],[1.297,.149]],
  // The tail of the script G returns in an ascending loop. Keep both
  // sides of the swash open enough to set the individual globe holders.
  [[.991,.013],[.88,-.559],[.866,-.943],[1.102,-1.024],[1.639,-.811],[2.174,-.394],
   [2.495,.089],[2.488,.456],[2.237,.587],[1.945,.523],[1.625,.193],[1.523,-.227],
   [1.786,-.473],[2.208,-.57],[2.625,-.393]]
 ]
export const alpha=.194,dx=Math.cos(alpha),dz=Math.sin(alpha)
export const brackets=[[4.138,-1.339],[7.266,2.621]]
export const signX=sailX(tipZ)-.265
export const signAt=(x,y,z=0)=>[signX+1.082*x*dx+z*dz,16.936+y*1.297,tipZ+.024-1.082*x*dz+z*dx]
export const strokes=letters.map(path=>new CatmullRomCurve3(path.map(([x,y])=>new Vector3(...signAt(x,y)))))
export function signPlan(slab,anchor){
  for(const line of strokes){
     const count=Math.ceil(line.getLength()/.123)
     for(let j=0;j<=count;j++){
        const {x,y,z}=line.getPointAt(j/count)
        const box=slab(x,z,.383,.535,y+.188,y-.185,'letter')
        box.round=.208
     }
  }
  for(const [x,u] of brackets){
     const [X,Y,Z]=signAt(u,-1.356,-.196)
     const N=11
     for(let i=0;i<N;i++){
        const t=(i+.5)/N
        slab(x+t*(X-x),7.044+t*(Z-7.044),.15,(Z-7.044)/N+.012,15.138+t*(Y-15.08),15.023+t*(Y-15.08),'bracket')
     }
     anchor(X,Y+.088,Z,'bracket')
  }
  const n=16
  for(let i=0;i<n;i++){
     const [x,y,z]=signAt(brackets[0][1]+(brackets[1][1]-brackets[0][1])*(i+.5)/n,-1.356,-.196)
     slab(x,z,.301,.171,y+.056,y-.06,'bracket')
  }
}
