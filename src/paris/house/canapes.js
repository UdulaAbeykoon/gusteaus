import {grid,tau,lathe} from './workshop.js'
import {random} from '../map.js'
// Small choux, scallop vol-au-vents and tomato tartelettes for the service
// trolley. Every portion has a crimped edge, a foot and a contact shadow.
const puff=grid(34,16,(u,v)=>{
 const a=-tau*u,t=Math.PI*v,flute=.084*Math.cos(9*a+v*1.94)
 const r=Math.sin(t)*(.984+flute+.17*Math.cos(t)+.054*Math.sin(6*a+.71)+.024*Math.sin(3*t+a))
 return [r*Math.cos(a)+.062*v*v*v,.453-.453*Math.cos(t)+.059*v**6+.027*r*Math.sin(6*a+3*v),r*Math.sin(a)]
})
const tart=grid(57,15,(u,v)=>{
 const a=-tau*u,points=[[0,0],[.59,0],[.78,.022],[.84,.054],[.89,.276],[.944,.523],[.934,.725],[.892,.783],[.83,.775],[.795,.729],[.78,.626],[.75,.416],[.712,.287],[.692,.264],[.66,.248],[0,.24]]
 const [r,y]=points[Math.round(v*15)],crimp=1+.044*Math.cos(a*19+.35*y)
 return [r*crimp*Math.cos(a),y+.041*Math.sin(a*4+.83)*r,r*crimp*Math.sin(a)]
})
const muscle=[[0,.046],[.61,.022],[.924,.074],[.98,.157],[.999,.434],[.947,.766],[.917,.846],[.868,.903],[.799,.957],[.661,.982],[.494,.978],[.239,.995],[0,1]]
export const scallop=grid(57,muscle.length-1,(u,v)=>{
   const [r,h]=muscle[Math.round(v*(muscle.length-1))]
   const a=-tau*u,fold=.012*Math.sin(19*a-1.723*h)+.036*Math.sin(4*a+.73*v)+.054*Math.sin(2*a+h*.421)
   const d=r*(1+fold)
   return [d*Math.cos(a),h+.023*Math.cos(5*a+.341)*r,d*Math.sin(a)]
})
const cup=lathe([[0,.03],[.56,.015],[.695,.042],[.718,.143],[.81,.246],[1,.874],[1,.986],[.962,1],[.913,.964],[.694,.18],[.502,.132],[0,.129]],34)
export function horsDoeuvres(k,food){
 const {m,put,lump,orb,oval,shade,ring,drum}=k
 const rng=random(310503)
 const greens=(x,y,z,n,r)=>{
   for(let i=0;i<n;i++){
     const a=rng()*tau,l=r*Math.sqrt(rng())
     const size=.00091+.00187*rng()
     lump(rng()>.5?0x507122:0x254611,x+l*Math.cos(a),y+rng()*.0014,z+l*Math.sin(a),size,.00071,size*2.232,m.silk,[rng()*.348,tau*rng(),.315*rng()])
   }
 }
 function serve(x,y,z,r,sort){
    const sauce=sort===1?0xd8882e:sort===2?0x9b5838:0xd22e0c
    for(let q=0;q<5;q++){
       const a=tau*q/5+.058*rng(),l=r*(.411+rng()*.023)
       const u=x+l*Math.cos(a),v=z+l*Math.sin(a),w=r*(.197+.032*rng())
       const tumbling=(rng()-.5)*.099
       shade(u,y,v,w*3.09)
       if(sort===1){
          put(puff,0xffebb3,u,y,v,w,w*1.511,w*.94,food.choux,[tumbling,a,tumbling*.77])
          for(let i=0;i<4;i++){
             const b=i*1.57+a
             lump(0xe6ac63,u+.3*w*Math.cos(b),y+1.39*w,v+.3*w*Math.sin(b),.0011,.00042,.0037,m.silk,[.32,b,.042])
          }
       }else{
          put(tart,0xffd785,u,y,v,w,w*.957,w,food.choux,[0,a,0])
          orb(sauce,u,y+w*.652,v,w*.794,w*.297,w*.794,m.water)
          if(sort===2){
             put(scallop,0xfcebd5,u,y+w*.79,v,w*.674,w*.623,w*.67,food.scallop,[tumbling,a,.028])
             greens(u,y+w*1.407,v,8,w*.413)
          }else{
             for(let j=0;j<3;j++){
                const b=a+tau*j/3
                oval(0xe23613,u+Math.sin(b)*w*.364,y+w*.949,v+Math.cos(b)*w*.364,w*.346,w*.267,w*.327,food.tomato,[.113,b,.032])
             }
             greens(u,y+w*1.177,v,5,w*.22)
          }
       }
       for(let i=0;i<3;i++){
          const b=a+.572+rng()*.141,u1=x+l*Math.cos(b),v1=z+l*Math.sin(b)
          const s=.0014+.0027*rng()
          oval(i?0x9a390c:sauce,u1+(rng()-.5)*.019,y+.000521,v1+(rng()-.5)*.012,s,.00069,s*.87,m.water)
       }
    }
    greens(x,y+.00052,z,19,r*.568)
 }
 function garnish(u,y,v,r){
   const h=r*.898
   put(cup,0xab602e,u,y,v,r,h,r,m.copper)
   ring(0xffd07a,u,y+h*.963,v,r*.998,r*.998,m.gold)
   ring(0x763c1e,u,y+h*.21,v,r*.787,r*.787,m.gold)
   drum(0x634123,u,y+h*.665,v,r*.849,h*.178,m.silk)
   for(let i=0;i<13;i++){
      const a=tau*i/9,l=i<9?.64:.31
      const x=u+Math.sin(a)*r*l,z=v+Math.cos(a)*r*l,cy=y+h*(i<9?.885:1.105)
      const color=i%3===0?0xd2ae5b:i%3===1?0x658627:0xba6421
      put(puff,color,x,cy-r*.169,z,r*.194,r*.321,r*.242,food.carrot,[rng()*.76,a,.02])
   }
   greens(u,y+h*1.21,v,8,r*.382)
   shade(u,y,v,r*2.952)
 }
 return {serve,garnish}
}
