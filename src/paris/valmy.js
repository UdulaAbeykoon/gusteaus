import * as T from 'three'
import {kit,white} from './kit.js'
import {masonry} from './masonry.js'
import {canal as Z} from './seine.js'
import {arc,treadEdge,lowerArc,crown,footWidth,going,steps,roadway} from './canal.js'
import {dark,pearl,gilts,ash,bevel,reed,turn,coil} from './candelabra.js'

const PI=Math.PI,tau=2*PI,half=PI/2,tilt=[0,half,0]
const vert=0x366660,bottle=0x25504e,pine=0x183534,oxide=0x936146,edge=0x697778

function sweep(L,bottom,top,n=64){
 const p=new T.Shape()
 for(let j=0;j<=n;j++){
   const z=L*(2*j/n-1)
   if(!j)p.moveTo(z,bottom(z))
   else p.lineTo(z,bottom(z))
 }
 for(let j=n;j>=0;j--){
   const z=L*(2*j/n-1)
   p.lineTo(z,top(z))
 }
 return new T.ExtrudeGeometry(p,{bevelEnabled:false,depth:1}).translate(0,0,-.5)
}
const crest=sweep(going,lowerArc,z=>arc(z)-.071)
const band=sweep(going,z=>lowerArc(z)-.024,z=>lowerArc(z)+.041)
const cordon=sweep(going,z=>arc(z)-.076,z=>arc(z)+.052)
const rib=sweep(going,z=>arc(z)+1.117,z=>arc(z)+1.196)
const low=sweep(going,z=>arc(z)+.211,z=>arc(z)+.245)
const snow=sweep(going,z=>arc(z)+1.196,z=>arc(z)+1.219)
const turnRail=turn(12,[[.072,0],[.081,.034],[.068,.052],[.041,.092],[.047,.139],[.023,.258],[.019,.874],[.034,.921],[.026,.942],[.049,1.023],[.031,1.172]])
const taper=turn(20,[[.151,0],[.171,.018],[.163,.041],[.121,.068],[.121,.181],[.101,.192],[.116,.216],[.084,.237],[.059,.361],[.061,.374],[.049,.39],[.032,.846],[.046,.858],[.034,.882],[.037,.915],[.119,.964],[.136,1]])
const glow=turn(8,[[.043,0],[.157,.037],[.205,.382],[.207,.421],[.058,.457]])
const cap=turn(8,[[.239,0],[.268,.027],[.236,.059],[.152,.106],[.121,.171],[.049,.184],[0,.19]])
const bollard=turn(22,[[0,0],[.134,0],[.127,.041],[.089,.053],[.068,.177],[.076,.264],[.116,.291],[.111,.334],[.089,.357],[0,.364]])
const merlon=turn(14,[[.074,0],[.076,.117],[.058,.193],[.043,.249],[.072,.309],[.08,.398],[.067,.487],[.042,.559],[.033,.674],[.059,.759],[.068,.798],[.069,.894],[.083,.921]])
const highway=sweep(11.329,z=>roadway(0,z)-.341,z=>roadway(0,z),48)
const wing=sweep(11.329,z=>roadway(0,z)-.273,z=>roadway(0,z)+.067)
const rampRail=sweep(11.329,z=>roadway(0,z)+.968,z=>roadway(0,z)+1.079)
const pedestal=sweep(11.329,z=>roadway(0,z),z=>roadway(0,z)+.107)
const stone=sweep(10.07,z=>-.191-.0121*z*z,()=>-.063,36)

function footbridge(k,m,b){
 const {put,box,oval,bar,tube,range}=k
 const {bronze:iron,gilding:gold,slabs,ashlar}=m
 const x=b.x,W=footWidth*.5
 const c=x===70||x===-310?edge:vert
 range(187)
 // Three cast ribs carry the same varying stone runs as the collision
 // profile. The spandrels get progressively deeper towards the springing.
 for(const i of [-1,0,1]){
    const u=x+i*(W-.147)
    put(crest,c,u,0,Z,1,1,.139,iron,tilt)
    put(band,pine,u,0,Z,1,1,.236,iron,tilt)
    put(cordon,pine,u,-.113,Z,1,1,.247,iron,tilt)
 }
 for(let j=0;j<steps;j++){
    const a=treadEdge(j),d=treadEdge(j+1)
    const z=(a+d)*.5,y=(j+1)*crown/steps
    const run=a-d
    range(164)
    for(const s of [-1,1]){
       if(j===steps-1&&s<0)continue
       const len=j===steps-1?run*2:run,v=j===steps-1?Z:Z+s*z
       box(j%4===0?0xae9887:0xc2b4a1,x,y-.126,v,footWidth-.067,.252,len+.0001,slabs)
       if(j!==steps-1)box(pine,x,y-.23,v,footWidth-.215,.073,.121,iron)
       range(57)
       for(const t of j===steps-1?[-1,1]:[s]){
          const u=Z+t*(a-.009)
          put(bevel,pearl,x,y-.0136,u,footWidth-.054,.026,.057,ashlar)
          box(0xb29e78,x,y-.002,u-t*.066,footWidth-.113,.005,.018,gold)
          for(let q of [-1,1]){
             const wx=x+q*(W-.156)
             oval(white,wx,y+.004,u-t*.117,.111,.019,Math.min(.145,run*.37),m.snow)
             tube(oxide,x+q*(W-.287),y+.002,u-t*.069,.014,.006,gold)
          }
       }
       range(164)
    }
 }
 for(const s of [-1,1]){
    const u=x+s*(W-.047)
    const V=u+s*.048
    range(215)
    put(low,bottle,u,0,Z,1,1,.057,iron,tilt)
    put(rib,pine,u,0,Z,1,1,.087,iron,tilt)
    put(snow,white,u,0,Z,1,1,.103,m.snow,tilt)
    const panels=26
    for(let j=-panels/2;j<=panels/2;j++){
       const z=going*2*j/panels,y=arc(z)
       range(191)
       put(turnRail,c,u,y,Z+z,.821,1,.857,iron)
       if(j===panels/2)continue
       const z1=z+going*2/panels,h=arc(z1),middle=(z+z1)*.5,H=arc(middle)
       const delta=Math.atan((h-y)/(z1-z))
       const slope=1/Math.cos(delta)
       const a=Z+z,v=Z+z1,v0=Z+middle
       range(126)
       for(const sign of [-1,1]){
          const from=sign>0?.243:1.129,to=sign>0?1.129:.243
          bar(c,[u,y+from,a],[u,h+to,v],.014,iron,'box')
       }
       bar(bottle,[u,y+.738,a],[u,h+.738,v],.014,iron)
       range(64)
       const q=new T.Quaternion().setFromEuler(new T.Euler(-delta,half,0,'XYZ'))
       put(reed,vert,V,H+.687,v0,.191*slope,.183,.694,iron,q)
       tube(gilts,V,H+.687,v0,.039,.063,gold,[0,0,half])
       if(j)tube(gilts,u,y+1.023,a,.049,.042,gold)
       for(let i=0;i<4;i++){
          const edge=z+(z1-z)*(i+.5)/4
          const head=arc(edge),foot=lowerArc(edge)
          bar(pine,[u,head+.217,Z+edge],[u,head+.43,Z+edge],.0087,iron)
          for(const v of [foot+.086,head-.124])oval(oxide,u+s*.015,v,Z+edge,.014,.016,.016,iron)
       }
    }
 }
}
function lantern(k,m,l){
 const {x,y,z,h}=l,{put,bar,tube,oval,sparkle,range}=k
 const top=y+h-.626
 range(188)
 put(taper,bottle,x,y,z,1,h-.614,1,m.bronze)
 put(glow,0xfff6ca,x,top,z,1,1,1,m.globe)
 put(cap,pine,x,top+.421,z,1,1,1,m.bronze)
 oval(gilts,x,top+.634,z,.054,.063,.054,m.gilding)
 sparkle(x,top+.202,z,2.64,1.374,0xffaa51)
 sparkle(x,top+.218,z,1.07,1.039,0xffedaf)
 range(72)
 for(const a of [.092,.234,.38,.83,.911,.958])
   tube(gilts,x,y+(h-.626)*a,z,.063+.064*(1-a)**2,.035,m.gilding)
 for(let i=0;i<8;i++){
    const a=i*tau/8,v=Math.sin(a),w=Math.cos(a)
    bar(pine,[x+.16*v,top+.03,z+.16*w],[x+.21*v,top+.429,z+.21*w],.014,m.bronze)
 }
 for(const a of [.032,.42])put(coil,pine,x,top+a,z,a===.42?.227:.167,a===.42?.227:.167,.464,m.bronze,[half,0,0])
 oval(white,x,top+.57,z,.162,.027,.169,m.snow)
}

function road(k,m,b){
 const {x,w}=b,pivot=b.canal==='pivot'
 const {box,tube,put,bar,range,oval}=k,{bronze,gilding}=m
 const H=w*.5
 range(236)
 put(highway,pivot?0x796960:0x887977,x,0,Z,1,1,w,m.granite,tilt)
 if(pivot){
    tube(vert,x,-.896,Z+7.786,2.431,1.012,bronze)
    tube(oxide,x,-.292,Z+7.786,2.584,.331,bronze)
 }else put(stone,ash,x,0,Z,1,1,w-.16,m.ashlar,tilt)
 for(const s of [-1,1]){
    const u=x+s*(H-.047)
    const color=pivot?pine:pearl,body=pivot?bronze:m.ashlar
    range(218)
    put(wing,color,u,0,Z,1,1,.224,body,tilt)
    put(pedestal,color,u,0,Z,1,1,.167,body,tilt)
    put(rampRail,color,u,0,Z,1,1,.202,body,tilt)
    put(rampRail,white,u,.042,Z,1,1,.191,m.snow,tilt)
    if(pivot)for(const v of [-1,1]){
        box(vert,u,-.137,Z+v*5.61,.129,.389,11.127,bronze)
        box(dark,u,-.332,Z+v*5.61,.239,.071,11.167,bronze)
    }
    range(116)
    const count=pivot?24:79
    for(let j=0;j<=count;j++){
       const h=22.658/count,z=-11.329+j*h,y=roadway(0,z)
       if(!pivot){
          put(merlon,ash,u,y+.076,Z+z,.912,1,.912,m.ashlar)
          if(j%10===0)put(bevel,ash,u,y+.516,Z+z,.253,1.021,.286,m.slabs)
          continue
       }
       box(vert,u,y+.517,Z+z,.102,1,.072,bronze)
       box(oxide,u,y-.097,Z+z,.251,.299,.086,bronze)
       if(j!==count){
          const Y=roadway(0,z+h)
          bar(vert,[u,y+.137,Z+z],[u,Y+.961,Z+z+h],.023,bronze)
          bar(vert,[u,y+.961,Z+z],[u,Y+.137,Z+z+h],.023,bronze)
          put(reed,edge,u,y+.509,Z+z+h*.5,.349,.34,.3,bronze,tilt)
       }
       for(const v of [-.167,.062,.963])oval(gilts,u+s*.091,y+v,Z+z,.036,.043,.043,gilding)
    }
    for(const t of [-1,1]){
       const v=Z+t*9.74,y=roadway(0,9.74)
       put(bevel,ash,u,y+.407,v,.462,1.217,.493,m.ashlar)
       put(bevel,pearl,u,y+1.019,v,.547,.119,.541,m.slabs)
       put(bevel,white,u,y+1.094,v,.524,.058,.499,m.snow)
    }
 }
}

function towpath(k,m,map){
 const {put,bar,range,box,oval}=k
 const {ashlar,slabs,bronze,gilding}=m
 for(const side of [-1,1]){
   const v=Z+side*10.331
   for(let j=-19;j<=19;j++){
      range(324)
      box(0x8c7e78,j*24,-1.247,v,24,2.403,.649,ashlar)
      box(0xb39d82,j*24,-.052,v,24,.142,.702,slabs)
      box(0x978778,j*24,-.19,v-side*.297,24,.124,.114,ashlar)
      range(88)
      for(let n=-4;n<=4;n++){
         const a=j*24+n*24/9
         box(0x463534,a,-.584,v-side*.413,.133,1.008,.124,bronze)
         box(oxide,a,-.321,v-side*.476,.146,.079,.026,gilding)
         if((j+n)%2)continue
         oval(dark,a,-.379,v-side*.541,.086,.047,.043,bronze)
         put(reed,dark,a,-.461,v-side*.54,.119,.119,.141,bronze)
      }
   }
 }
 for(const q of map.channel.shores){
    range(166)
    box(ash,q.x,(q.top+q.y0)*.5,q.z,q.w,q.top-q.y0,q.d,ashlar)
    put(bevel,pearl,q.x,q.top-.101,q.z,q.w+.218,.253,q.d+.17,slabs)
    for(const i of [-1,1]){
       const X=q.x+i*q.w*.426
       put(bevel,ash,X,.128,q.z,.451,1.244,q.d+.114,ashlar)
       for(const sign of [-1,1]){
          const D=q.z+sign*.407
          bar(vert,[X,.287,D],[X,.889,D],.038,bronze)
       }
    }
 }
 for(const b of map.channel.bollards){
    const {x,z}=b
    range(91)
    put(bollard,pine,x,.019,z,1,1,1,bronze)
    oval(white,x,.388,z,.094,.014,.093,m.snow)
    put(reed,oxide,x,.307,z,.116,.116,.179,gilding,[half,0,0])
    put(coil,oxide,x,.171,z,.089,.089,.249,bronze,[half,0,0])
 }
 range(0)
}
export function valmy(scene,scans,map){
 const root=new T.Group()
 root.name='Saint-Martin';scene.add(root)
 const m=masonry(scans)
 m.snow=new T.MeshStandardMaterial({roughness:.69})
 const k=kit(root,36)
 for(const b of map.bridges){
    if(b.canal==='foot')footbridge(k,m,b)
    else road(k,m,b)
 }
 towpath(k,m,map)
 for(const l of map.channel.lamps)lantern(k,m,l)
 const update=k.close()
 return (p,night)=>{
    root.visible=Math.abs(p.z-Z)<234||p.y>79
    if(!root.visible)return
    m.globe.emissiveIntensity=2.424+night*3.873
    update(p,night)
 }
}
