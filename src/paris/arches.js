import * as T from 'three'
import {seine,crossings,mainHeight} from './seine.js'
import {bevel,coil,ash,pearl,turn,gilts,moss,dark,steel} from './candelabra.js'
import {kits} from './calcaire.js'
import {white} from './kit.js'
const half=Math.PI*.5,turnX=[0,half,0],tau=Math.PI*2
const {z:Z,centre:X,half:span,top}=seine
const steps=94
// One continuous swept web, with separate flange plates and two rows
// of flush rivets. Fifteen parallel spans carry the main carriageway.
function curved(low,high){
 const path=new T.Shape()
 for(let i=0;i<=steps;i++){
    const x=span*(2*i/steps-1)
    if(!i)path.moveTo(x,low(x))
    else path.lineTo(x,low(x))
 }
 for(let i=steps;i>=0;i--){
    const x=span*(2*i/steps-1)
    path.lineTo(x,high(x))
 }
 return new T.ExtrudeGeometry(path,{bevelEnabled:false,depth:1}).translate(0,0,-.5)
}
const upper=q=>mainHeight(q+Z)
const web=curved(q=>upper(q)-.698,q=>upper(q))
const lower=curved(q=>upper(q)-.771,q=>upper(q)-.671)
const band=curved(q=>upper(q)-.083,q=>upper(q)+.031)
const edge=curved(q=>upper(q)-.173,q=>upper(q)-.122)
const baluster=turn(14,[[0,0],[.933,0],[1,.059],[.923,.093],[.462,.143],[.536,.199],[.854,.266],
 [.934,.344],[.902,.413],[.786,.496],[.523,.61],[.434,.692],[.47,.747],[.749,.791],
 [.742,.849],[.654,.904],[1,.954],[1,1],[0,1]])
function ribs(k,m){
 const {range,put,box,bar,oval}=k,{bronze,gilding}=m
 range(326)
 for(let j=-7;j<=7;j++){
    const x=X+j*2.811
    put(web,steel,x,0,Z,1,1,.392,bronze,turnX)
    put(lower,dark,x,0,Z,1,1,.753,bronze,turnX)
    put(band,steel,x,0,Z,1,1,.629,bronze,turnX)
    if(Math.abs(j)===7)put(edge,gilts,x,0,Z,1,1,.469,gilding,turnX)
    if(Math.abs(j)<7&&j%2)continue
    for(let i=-9;i<=9;i++){
       const z=Z+i*5.41,y=mainHeight(z)
       const h=-.397-y
       if(h>.192)box(steel,x,y+h*.5,z,.369,h+.208,.317,bronze)
       if(i===9||h<.308)continue
       bar(steel,[x,y,z],[x,-.482,z-5.41*Math.sign(i)],.19,bronze,'box')
    }
 }
 for(let i=-10;i<=10;i++)box(steel,X,-.566,Z+i*5.262,39.54,.36,.317,bronze)
 for(const s of [-1,1]){
    const x=X+s*19.688
    range(164)
    for(let i=-18;i<=18;i++){
       const z=Z+i*2.965,y=mainHeight(z)
       box(moss,x+s*.213,y-.334,z,.129,.697,.124,bronze,[Math.atan(.00421*(z-Z)),0,0])
       for(const side of [-1,1])oval(gilts,x+s*.278,y-.336,z+.038*side,.063,.161,.046,gilding)
       if(i%3===0||i===18)continue
       for(let j=0;j<6;j++){
         const u=z+.47*j+.214,h=mainHeight(u)
         oval(0xc49657,x+s*.198,h-.261,u,.042,.047,.047,gilding)
         oval(0x675746,x+s*.198,h-.59,u,.034,.043,.043,bronze)
       }
    }
 }
 range(0)
}
export function arches(k,m){
 const {range,put,box,oval,bar}=k,{ashlar,bronze,gilding,granite,slabs}=m
 const {reveal,crown}=kits()
 ribs(k,m)
 for(const {x,w,d,iron} of crossings){
    const W=iron?25.6:w-6.22,H=iron?.041:.067,D=(w-W)*.5
    range(349)
    box(0x504955,x,(H-.526)/2,Z,W,H+.526,d,granite)
    for(let s of [-1,1]){
       const v=x+s*(w*.5-D*.5),t=x+s*(w*.5-.306)
       box(0x938e8a,v,(top-.526)*.5,Z,D,top+.526,d,slabs)
       box(0xb3aca4,x+s*(W*.5+.109),top-.059,Z,.224,.139,d+.006,ashlar)
       box(0xd1c2ae,t,-.146,Z,.703,.534,iron?113.04:125.6,ashlar)
       const Y=iron?1.083:.999,L=iron?56.3:61.88
       box(0x635257,t,top+.012,Z,.562,.129,L*2,ashlar)
       box(ash,t,top+.144,Z,.424,.171,L*2,ashlar)
       box(pearl,t,top+.221,Z,.459,.055,L*2,ashlar)
       box(ash,t,top+Y-.152,Z,.422,.073,L*2,ashlar)
       box(pearl,t,top+Y-.081,Z,.496,.106,L*2,ashlar)
       box(white,t,top+Y-.024,Z,.468,.048,L*2,m.snow)
       box(dark,t,top-.061,Z,.667,.158,L*2,bronze)
       if(iron)box(gilts,t,top-.039,Z,.682,.029,L*2,gilding)
       range(166)
       const n=iron?261:271
       for(let j=0;j<n;j++){
          const z=Z+L*(2*(j+.5)/n-1)
          put(baluster,pearl,t,top+.242,z,.141,Y-.419,.141,ashlar)
       }
       range(276)
       for(const side of [-1,1]){
          const z=Z+span*side
          if(s<0){
          box(ash,x,-5.164,z,w+.961,10.372,2.386,ashlar)
          for(let j=0;j<4;j++)box(j%2?pearl:ash,x,-.828-.182*j,z,w+1.389,.14,2.712+j*.037,ashlar)
          box(0x6a685b,x,-7.12,z,w+1.32,1.329,2.628,ashlar)
          }
          if(iron)continue
          const u=x+s*(w*.5+.088)
          for(const t of [10.9,32.7]){
             const q=Z+side*t
             if(s<0)box(0x847776,x,-5.33,q,w+.348,9.82,3.19,ashlar)
             for(const [h,a,r,c] of [[-5.39,9.96,1.591,ash],[-.544,.211,1.726,pearl],[-1.06,.265,1.743,pearl],[-7.26,1.09,1.924,ash]]){
                k.tube(c,u,h,q,r,a,ashlar)
             }
          }
       }
       if(!iron){
          for(let i=-2;i<=2;i++){
             const z=Z+i*21.8
             put(crown,pearl,x+s*(w*.5+.09),-5.861,z,9.98,5.207,.277,ashlar,turnX)
             if(s<0)put(reveal,0x968377,x,-5.88,z,9.39,4.532,w,ashlar,turnX)
          }
       }
    }
 }
 range(0)
}
