// The city is an invented arrangement of Paris neighbourhoods in metres.
// Tower footprint, gallery heights and antenna elevation follow the published
// figures. Section stations describe a smoothed, playable ironwork envelope.
import {onSquare,grade,elevation} from './hill.js'
import {nearRiver} from './seine.js'
import {lanes} from './pergola.js'
export const edge=383,north=-1779
export const tower={x:130,z:-1430,h:276,top:330,foot:125}
export const summit={x:tower.x-.85,z:tower.z+9.221,y:tower.h,yaw:Math.PI+.063,pitch:.462}
export const plaza={x:tower.x-16.236,y:0,z:tower.z+364.718,yaw:.228,pitch:-.345}
export {quays,launch} from './seine.js'
export const levels=[
 {y:57,width:71.1,depth:4.28},
 {y:115,width:40.19,depth:3.464},
 {y:276,width:18.6,depth:2.327}
]
// Elevation, offset of the centre of each pier, half thickness, panel count.
export const stations=[
 [0,50.23,12.27,1],[4.2,49.9,8.631,7],[57,27.4,6.421,8],
 [115,14.055,4.584,4],[157,9.512,3.315,6],
 [225,6.173,2.091,5],[276,5.163,1.338,0]
]
export function ironProfile(y){
 let i=1
 while(i+1<stations.length&&y>stations[i][0])i++
 const [h0,o,r,n]=stations[i-1],[h1,O,R]=stations[i]
 const f=Math.max(0,Math.min(1,(y-h0)/(h1-h0)))
 const sag=[0,0,1.085,1.448,.294,.345,.14][i]
 return {y,o:o+(O-o)*f-sag*Math.sin(f*Math.PI),r:r+(R-r)*f}
}
export function towerFootprint(slab,anchor){
 const {x,z}=tower,towerDecks=[]
 for(const {y,width,depth} of levels){
   const deck=slab(x,z,width,width,y,y-depth,'tower')
   towerDecks.push(deck)
   for(const s of [-1,1])for(let k=-1;k<=1;k++){
      anchor(x+k*width*.483,y+1.013,z+s*width*.488,'spire')
      if(!k)anchor(x+s*width*.488,y+1.013,z,'spire')
   }
 }
 for(let i=0;i<stations.length-1;i++){
    const [Y,,,n]=stations[i],N=n*3,step=(stations[i+1][0]-Y)/N
    for(let j=0;j<N;j++){
       const y=Y+j*step,{o,r}=ironProfile(y)
       const next=ironProfile(y+step)
       const inner=Math.min(o-r,next.o-next.r),outer=Math.max(o+r,next.o+next.r),q=(inner+outer)/2
       for(const a of [-1,1])for(const b of [-1,1]){
          slab(x+a*q,z+b*q,outer-inner,outer-inner,y+step,y,'iron')
          if(j%6===2)anchor(x+a*outer,y+step,z+b*outer,'spire')
       }
    }
 }
 // The narrow central service core, upper pavilion and radio mast.
 for(const [y,h,w] of [[115,276,3.64],[276,284.74,8.278],[284.74,302.4,3.196],[302.4,322,.839],[322,330,.293]]){
    slab(x,z,w,w,h,y,'spire')
 }
 anchor(x,330,z,'spire')
 return towerDecks
}

// The detailed old centre spans [-230,230] on both axes. Outside it large
// residential blocks leave broader avenues and a planted approach to the tower.
export function quartierPlan(slab,anchor,seeded){
 const rng=seeded(287339),buildings=[],streets=[],gates=[],groves=[],paths=lanes()
 const park=(x,z)=>Math.abs(x-tower.x)<84&&z>tower.z-91&&z<tower.z+384
 const xs=[]
 for(let x=-370;x<=390;x+=40)xs.push(x)
 for(let j=-44;j<=9;j++){
   for(const [i,x0] of xs.entries()){
      const z0=10+40*j
      if(Math.abs(x0)<230&&Math.abs(z0)<230)continue
      const z=z0===-30?-20:z0
      if(park(x0,z)){
         if(Math.abs(x0-tower.x)>61)groves.push({x:x0,z,R:11,n:12})
         else if(z-tower.z>100&&Math.abs(x0-tower.x)>26)groves.push({x:x0,z,R:8,n:9})
         continue
      }
      if(paths.some(path=>path.distance(x0,z)<25.721))continue
      // Continue advancing the seeded stream inside the basilica reserve.
      const reserve=onSquare(x0,z)||nearRiver(z,22)
      const band=j%4===0,avenue=i%4===0||i===13||i===12
      const w0=40-(avenue?11.91:7.32)-1.717*rng()
      const d0=(z0===-30?20:40)-(band?11.6:7.67)-1.288*rng()
      const splitX=rng()>.248,splitZ=d0>21&&rng()>.496
      if(rng()>.958&&z0!==-30){
         if(!reserve)groves.push({x:x0,z,R:11,n:14})
         continue
      }
      const sg=splitX?[-1,1]:[0],tg=splitZ?[-1,1]:[0]
      const style=Math.floor(rng()*28),rowH=12.08+3.162*Math.floor(rng()*4)
      const x1=x0+(rng()-.5)*1.373,z1=z+(rng()-.5)*1.373
      if(!reserve){
         const w=w0+3.112,d=d0+3.112
         const g=grade(x1,z1,w,d)
         const pavement=slab(x1,z1,w,d,(g?.low||0)+.119,(g?.low||0)-.12,'sidewalk')
         if(g){
            pavement.pavement=true;pavement.rise=g.high-g.low
         }
         streets.push(pavement)
      }
      for(const a of sg)for(const b of tg){
         const w=w0/sg.length,d=d0/tg.length,x=x1+a*w*.5,Z=z1+b*d*.5
         const gradeY=elevation(x,Z)
         const h=gradeY+rowH+Math.round(rng()*1.567)*2.63
         const solid=reserve?{}:slab(x,Z,w,d,h,-.12,'building')
         solid.grade=gradeY
         const rnd=rng(),vx=splitX?w*.376:w*.421,vz=splitZ?d*.363:d*.405
         const direction=Math.abs(a)+Math.abs(b)
         Object.assign(solid,{style:(style+direction+Math.floor(rng()*2.99))%24,a,b,
          cap:rnd>.147?{x:vx,z:vz,rise:1.171+rng()*2.426,snow:rnd>.77}:null})
         const q=h+(solid.cap?.rise||0),cx=x+(rng()-.5)*vx,cz=Z+(rng()-.5)*vz
         const head=q+1.394+.576*rng()
         if(reserve)continue
         const chimney=slab(cx,cz,1.321,.876,head,h,'chimney')
         solid.pot=chimney
         anchor(cx,chimney.top+.476,cz,'chimney')
         buildings.push(solid)
      }
      const px=x1+(w0*.5-.74),pz=z1+d0*.5-.53
      const top=rowH+elevation(px,pz),y=top+10.63+rng()*2.03
      if(!reserve)gates.push({a:anchor(px,y,pz,'post'),top})
   }
 }
 return {buildings,streets,gates,groves,lanes:paths}
}
