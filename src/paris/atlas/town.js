import {edge,north,tower} from '../geography.js'
import {canal,seine,berth} from '../seine.js'
import {west,east,depth} from '../house/layout.js'
import {rails,gutterTurn,hookPoint} from '../track.js'
import {ink,claret,paper,ocean,worldPen} from './engraving.js'

const deck='#f1d6a8',sap='#7e885b'
export function town(c,plan,map){
 const {line,box,dot,hatch,scale:s}=worldPen(c,plan)
 const local=plan.page===1
 c.beginPath();c.rect(-edge,north,2*edge,edge-north);c.clip()
 box(0,(north+edge)*.5,2*edge,edge-north,'#f4e4c2',ink,1.33)
 const visible=(x,z,w,d)=>Math.abs(x-plan.x)<plan.w*.5/s+w*.5&&Math.abs(z-plan.z)<plan.h*.5/s+d*.5
 for(const arr of [map.suburbs.buildings,map.blocks]){
    for(const {x,z,w,d,id} of arr){
       if(!visible(x,z,w,d))continue
       const fill=['#cfaa75','#cba576','#dfb987','#d8b17d','#ddb788'][id%5]
       if(local){
         box(x+.454,z+.47,w,d,'#8556363b',null,0,.74)
         box(x,z,w,d,fill,'#7f533a',.9,.71)
         box(x,z,w-2.196,d-2.196,'#e1bc89','#b18557',.54,.43)
         if(id%5)hatch(x,z,w-2.453,d-2.453,2.363,'#81583286',.51)
         else {
           box(x,z,w*.391,d*.466,'#f4d9a8','#9b7349',.68,.14)
           box(x,z,w*.39-1.61,d*.466-1.61,null,'#b68354',.57)
         }
       }else box(x,z,w,d,fill,'#875a3b',.37)
    }
 }
 for(const {x,z,R} of map.suburbs.groves)if(visible(x,z,2*R,2*R))dot(x,z,R,'#b8b880',sap,.7)
 const T=tower
 box(T.x,T.z+145,164,466,'#b0b57bdc',sap,.75)
 box(T.x,T.z+211,52,292,paper,sap,.75)
 for(let i=0;i<5;i++){
    box(T.x,T.z+96+i*56,43,47,'#b8b879',sap,.7)
    box(T.x,T.z+96+i*56,34,39,null,paper,.64)
 }
 const legs=T.foot*.5
 for(const a of [-1,1]){
   line([[T.x-legs,T.z-a*legs],[T.x+legs,T.z+a*legs]],ink,s*7)
   for(const b of [-1,1]){
      box(T.x+a*(legs-12),T.z+b*(legs-12),24,24,ink,paper,.83)
      box(T.x+a*46,T.z+b*46,14,14,deck,ink,.9)
   }
 }
 box(T.x,T.z,38,38,claret,paper,.74)
 box(T.x,T.z,24,24,null,paper,.68)
 const {parvis:p,stair:m,gardens}=map.hill
 box(p.x,p.z,p.w,p.d,deck,ink,.82)
 box(p.x,p.z+2,p.w-6,p.d-10,null,'#92542a',.64)
 for(const {x,z,w,d} of gardens)box(x,z,w,d,sap,ink,.62)
 box(m.x,m.z,m.w,m.d,deck,ink,.89)
 hatch(m.x,m.z,m.w,m.d,local?1.49:6,ink,.5)
 // Major volumes of the basilica on the hill.
 for(const a of [0,-1,1])for(const b of [0,-1,1]){
    const r=a===0&&b===0?12:a*b?4.49:7.18
    dot(p.x+a*16,p.z-8+b*16,r,'#ad7145',ink,.74)
    dot(p.x+a*16,p.z-8+b*16,r*.784,deck,ink,.42)
 }
 for(const [z,r,bridges] of [[seine.z,seine.half,map.banks.bridges],[canal,10,map.channel.spans]]){
    if(!visible(0,z,edge*2,r*2+60))continue
    box(0,z,edge*2,r*2+6,'#f1d6a8','#916d42',.68)
    box(0,z,edge*2,r*2,'#76a7a0',ocean,.8)
    for(const u of [-1,1])for(let j=0;j<3;j++)
       line([[-edge,z+u*(r-1.21-j*1.5)],[edge,z+u*(r-1.21-j*1.5)]],'#c3d3b7',local?.65:.274)
    if(local){
       for(let i=0;i<r*.713;i++){
          const a=z+Math.cos(i*121.941)*r*.77
          for(let b=-edge+(i*11)%48;b<edge;b+=45){
            line([[b,a],[b+15+i%3*7,a]],'#f4edd385',.58)
          }
       }
    }
    for(const b of bridges){
       box(b.x,z,b.w,b.d,deck,ink,local?.97:.54)
       if(local){
          for(const a of [-1,1]){
             line([[b.x+a*b.w*.325,z-b.d/2],[b.x+a*b.w*.325,z+b.d/2]],ink,.53)
             for(const d of [-1,1])dot(b.x+a*b.w*.443,z+d*b.d*.42,.536,ink)
          }
          if(b.steps)for(let i=-9;i<10;i++)line([[b.x-b.w*.45,z+i*1.4],[b.x+b.w*.45,z+i*1.4]],ink,.56)
       }
    }
 }
 const ship=berth
 box(ship.x,ship.z,ship.length,ship.beam,claret,paper,.81,ship.beam*.49)
 box(ship.x,ship.z,13,4,deck,ink,.64,.733)
 dot(ship.x+1.87,ship.z,1.023,ink)
 for(const group of [map.trees.trees,map.parks.trees])for(const q of group){
    if(!visible(q.x,q.z,8,8))continue
    const r=1.457+q.r*2.629
    if(local)dot(q.x+.236,q.z+.321,r,'#67452852')
    dot(q.x,q.z,r,local?'#a3ad6f':sap,'#617038',local?.64:.207)
    if(local)dot(q.x-.23,q.z-.31,r*.452,'#c1c486')
 }
 box((west+east)/2,0,east-west,depth*2,claret,ink,.86,.47)
 if(local){
   box((west+east)/2,0,east-west-2,depth*2-2,null,paper,.84)
   line([[-8.34,depth-1],[-8.34,-depth+1]],paper,.62)
   const a=rails[2]
   box(0,(a.z0+a.z1)*.5,a.r*2,a.z0-a.z1,claret,ink,.68)
   for(let i=-3;i<=3;i++)box(a.r*i/3.75,(a.z0+a.z1)*.5,a.r/7.5,a.z0-a.z1,paper)
   // The roof drains curve down towards the lights. Draw their path from
   // the actual gutter spline and leave gaps where the player must jump.
   for(const q of rails.slice(0,2)){
      const pts=[]
      for(let j=0;j<=24;j++){
         const z=q.z0-(q.z0-q.z1)*j/24
         pts.push([q.bend?gutterTurn(z):q.x,z])
      }
      line(pts,'#6c4533',3.14);line(pts,paper,1.43)
   }
   dot(hookPoint.x,hookPoint.z,.791,paper,claret,1.42)
 }
 c.restore()
}

