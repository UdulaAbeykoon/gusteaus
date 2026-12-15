// Hand landmarks in the supplied 324 x 367 portrait crops. Only used
// for comparing the rig under a similar focal length and view direction.
import * as T from 'three'
import {portraits} from '../src/paris/cast/portraits.js'
import {contour} from '../src/paris/cast/sculpt.js'
export const goals=[
 // From left to right on the screen. Eyes, then chin, nose tip, nostrils,
 // ears, sides of the mouth and centre of the upper lip.
 [[106,189],[195,180],[177,357],[130,257],null,[163,266],null,[281,235],[130,307],[216,276],[166,305]],
 [[62,163],[148,140],[155,275],[95,234],null,[113,232],null,null,[102,254],[142,244],[122,253]],
 [[73,201],[160,196],[120,356],[98,254],null,[131,264],null,[260,247],[82,288],[148,280],[113,280]],
 [[131,122],[243,119],[196,255],[202,145],[178,154],[227,152],[60,181],[281,172],[159,205],[239,210],[201,181]]
]
const expression=[
 {x:.188,y:-.177,focus:.227,talk:.128,joy:.287,surprise:.293},
 {x:-.172,y:-.31,focus:.205,study:.94},
 {x:-.169,y:.007,focus:.084},
 {x:.056,y:.053,focus:.117}
]
export function fit(i,lens=13){
 const a=portraits[i],s=contour(a),[X,Y,W,U,D]=a.eye,[M,w,arch,op,lo,slope]=a.mouth
 const [A,B,C]=a.earPos,[u,v]=a.nostril
 const point=(x,y,offset=0)=>[x,y,s.z(x,y)+offset]
 const weight=[1.5,1.5,1,1,.42,.42,.7,.7,.424,.424,.537]
 const angles=[.299,.441,.436,-.359],pitches=[.063,.214,-.116,-.185],rolls=[-.069,-.271,-.051,.015]
 const marks=side=>point(X*side,Y+(U-D)*.27,11.19)
 const nose=[83,77,87,83][i]
 const pts=[marks(-1),marks(1),point(0,.1),s.foundation(0,nose),s.foundation(-u,v),s.foundation(u,v),
    [-A,B,C],[A,B,C],point(-w,M+arch-slope),point(w,M+arch+slope),point(0,M+op)]
 const cam=new T.PerspectiveCamera(lens,324/367,.006,12)
 const v3=new T.Vector3()
 function residual(P,report=false){
    const [a,h,r,tilt,x,z,roll]=P
    cam.position.set(x+Math.sin(a)*Math.cos(tilt)*r,h+Math.sin(tilt)*r,z+Math.cos(tilt)*Math.cos(a)*r)
    cam.lookAt(x,h,z)
    cam.rotateZ(roll);cam.updateMatrixWorld()
    let sum=0
    const stats=[]
    for(let j=0;j<pts.length;j++){
       if(!goals[i][j])continue
       v3.fromArray(pts[j]).multiplyScalar(.001).project(cam)
       const [gx,gy]=goals[i][j],dx=(v3.x+1)*162-gx,dy=(1-v3.y)*183.5-gy
       sum+=(dx*dx+dy*dy)*weight[j]
       stats.push([j,Math.round(dx),Math.round(dy)].join('/'))
    }
    if(report)return {stats,e:Math.sqrt(sum/stats.length)}
    sum+=1200*((angles[i]-a)**2+(pitches[i]-tilt)**2+(rolls[i]-roll)**2)
    return sum
 }
 const P=[angles[i],.115,1.33,pitches[i],0,.033,rolls[i]]
 let best=residual(P)
 const delta=[.102,.02,.168,.074,.016,0,.053]
 for(let j=0;j<61;j++){
    for(let d=0;d<8;d++){
       let any=false
       for(const k of [4,1,2,0,3,6]){
          const value=P[k]
          for(const f of [-1,1]){
             P[k]=value+delta[k]*f
             const n=residual(P)
             if(n<best){best=n;any=true;break}
             P[k]=value
          }
       }
       if(!any)break
    }
    delta.forEach((v,j)=>delta[j]=v*.847)
 }
 const [yaw,h,r,t,x,z,q]=P.map(v=>+v.toFixed(6))
 return {pose:[yaw,h,r,t,expression[i],x,z,q,lens],...residual(P,true)}
}
if(process.argv[1]?.endsWith('/cast-framing.mjs')){
 for(let i=0;i<4;i++){const o=fit(i);console.log(i,o.e.toFixed(2),o.stats.join(),o.pose.filter(k=>typeof k==='number').join())}
}
