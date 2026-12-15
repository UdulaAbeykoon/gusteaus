import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {seine} from './seine.js'
const tau=Math.PI*2,half=Math.PI*.5
export const gilts=0xe7a948,dark=0x394443,moss=0x566558,pearl=0xead2af,ash=0xbdb1a1,steel=0x506975
export const turn=(steps,points)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),steps)
export const bevel=new RoundedBoxGeometry(1,1,1,2,.047)
export const reed=new T.TorusGeometry(1,.057,7,32)
export const coil=new T.TorusGeometry(1,.017,6,28)
export const pipe=(points,radius,n=17,count=7)=>{
 const arc=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 return new T.TubeGeometry(arc,n,radius,count)
}
// The double bell, ovolo and reed are separate from the stone plinth.
// The lamp cup holds a cream opaline globe, protected by a bronze finial.
const shaft=turn(20,[[0,0],[.841,0],[1,.01],[1,.082],[.884,.091],[.91,.111],[.893,.153],[.667,.183],
 [.579,.228],[.582,.268],[.678,.279],[.718,.309],[.54,.323],[.576,.36],[.493,.43],[.443,.578],
 [.419,.719],[.574,.733],[.55,.754],[.388,.779],[.47,.881],[.559,.964],[.936,1],[0,1]])
const cup=turn(20,[[0,-.21],[.041,-.192],[.042,-.153],[.087,-.111],[.094,-.103],[.091,-.064],[.119,-.049],[.165,-.041],[.166,0],[.139,.024],[0,.036]])
const finial=turn(16,[[0,0],[.096,0],[.092,.032],[.041,.047],[.056,.083],[.044,.112],[.018,.14],[0,.197]])
const globe=turn(20,[[.015,0],[.135,.017],[.181,.087],[.237,.143],[.261,.249],[.262,.299],[.245,.389],[.199,.466],[.156,.492],[.098,.531],[0,.547]])
const stem=pipe([[0,.573,0],[.209,.649,0],[.463,.653,0],[.669,.819,0],[.776,1.043,0],[.774,1.276,0]],.0376,21)
const curl=pipe([[.222,.28,0],[.276,.518,0],[.46,.633,0],[.643,.599,0],[.701,.475,0],[.609,.411,0],[.557,.482,0],[.602,.529,0]],.0254,24)
const flute=pipe([[.211,.162,0],[.26,.488,0],[.208,.837,0],[.135,1.039,0]],.027)
export function gaslights(k,m,map){
 const {put,box,oval,bar,tube,sparkle,range}=k
 const {ashlar,bronze,gilding}=m
 const cube=(c,x,y,z,w,h,d,mat)=>put(bevel,c,x,y,z,w,h,d,mat)
 const ring=(c,x,y,z,r,mat=bronze)=>put(reed,c,x,y,z,r,r,r,mat,[half,0,0])
 function light(x,y,z,r){
   put(cup,moss,x,y,z,r,r,r,bronze)
   put(globe,0xffedd8,x,y,z,r,r,r,m.globe)
   put(finial,gilts,x,y+.528*r,z,r,r,r,gilding)
   ring(gilts,x,y-.036*r,z,.167*r,gilding)
   sparkle(x,y+.297*r,z,4.46*r,1.047,0xffb760)
   sparkle(x,y+.297*r,z,1.57*r,1.237,0xffdf98)
 }
 for(const {x,z,h,y,large,centre,s} of map.banks.lanterns){
    const R=large?(centre?.456:.373):.286,H=h-1.446
    range(268)
    box(ash,x,y+.546,z,2.091*R,1.092,2.091*R,ashlar)
    cube(pearl,x,y+1.121,z,2.394*R,.211,2.394*R,ashlar)
    cube(ash,x,y+.112,z,2.441*R,.224,2.441*R,ashlar)
    cube(moss,x,y+1.224,z,2.173*R,.132,2.173*R,bronze)
    put(shaft,dark,x,y+1.237,z,R*.91,H-.491,R*.91,bronze)
    light(x,y+h-.696,z,large?(centre?1.36:1):.867)
    if(large){
       range(168)
       for(let j=0;j<4;j++){
          const a=j*half+Math.PI*.25-s*.186
          const U=x+Math.cos(a)*.774,V=z-Math.sin(a)*.774,Y=y+h-2.377
          put(stem,moss,x,Y,z,1,1,1,bronze,[0,a,0])
          put(curl,dark,x,Y,z,1,1,1,bronze,[0,a,0])
          put(flute,gilts,x,Y-.043,z,1,1,1,gilding,[0,a,0])
          oval(gilts,x+Math.cos(a)*.576,Y+.764,z-Math.sin(a)*.576,.064,.193,.058,gilding,[.414,a,-.993,'YXZ'])
          light(U,Y+1.341,V,centre?.948:.834)
       }
    }
    range(78)
    for(const [a,r] of [[.076,1.041],[.292,.745],[.333,.622],[.724,.606],[.78,.437],[.892,.529]])
       ring(gilts,x,y+1.237+(H-.491)*a,z,r*R*.914,gilding)
    for(let j=0;j<10;j++){
       const a=tau*j/10,u=Math.cos(a),v=Math.sin(a),t=R*.427
       bar(moss,[x+u*t,y+1.237+(H-.491)*.394,z+v*t],
          [x+u*t*.87,y+1.237+(H-.491)*.709,z+v*t*.87],.0091,bronze)
       oval(j%2?gilts:moss,x+u*R*.718,y+1.731,z+v*R*.718,.039,.238,.036,j%2?gilding:bronze,[u*.262,0,-v*.183])
    }
    for(let i of [-1,1]){
       const v=x+R*1.063*i
       put(coil,gilts,v,y+.654,z,R*.679,R*.773,R*.546,gilding,[0,half,0])
       oval(gilts,v,y+.652,z,.049,.097,.076,gilding)
       for(let j=0;j<8;j++){
          const q=j*Math.PI*.25
          oval(gilts,v,y+.657+R*.37*Math.cos(q),z+R*.37*Math.sin(q),.028,.071,.037,gilding,[q,0,0])
       }
       for(const j of [-1,1])bar(pearl,[v,y+.218,z+j*R*.847],[v,y+1.043,z+j*R*.847],.017,ashlar)
    }
 }
 for(const b of map.banks.posts){
    const {x,z,top,y0}=b
    range(149)
    put(shaft,dark,x,y0,z,.171,top-y0-.57,.171,bronze)
    light(x,top-.612,z,.887)
    range(51)
    for(const t of [.097,.271,.773])ring(gilts,x,y0+t*(top-y0-.57),z,.167*(1-t*.73),gilding)
 }
 range(0)
}
