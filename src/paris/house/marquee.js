import * as T from 'three'
import {hue as h} from './palette.js'
import {tau,half,sweep,mesh} from './workshop.js'
import {texture} from '../materials.js'
// The rooftop beacon has an original bent-tube alphabet with an arch of stars
// over a chef's toque. A sandstone cornice and exposed iron rig support it.
const glyphs={
 G:[[[.831,.758],[.769,1],[.562,1.119],[.238,1.057],[.094,.68],[.065,.373],[.186,.097],[.435,-.001],[.749,.076],[.823,.47],[.474,.47]]],
 U:[[[.091,1.12],[.091,.256],[.171,.098],[.376,0],[.609,.037],[.753,.17],[.776,1.12]]],
 S:[[[.753,.927],[.582,1.088],[.324,1.092],[.097,.919],[.132,.689],[.571,.479],[.691,.368],[.671,.127],[.451,.013],[.214,.013],[.04,.163]]],
 T:[[[0,1.094],[.824,1.094]],[[.42,1.092],[.42,.014]]],
 E:[[[.737,1.086],[.089,1.086]],[[.093,1.086],[.093,.013]],[[.09,.013],[.746,.013]],[[.094,.572],[.604,.572]]],
 A:[[[.02,.003],[.414,1.131]],[[.414,1.131],[.839,0]],[[.162,.426],[.671,.426]]],
 "'":[[[.074,1.09],[.049,.861]]]
}
export function marquee(k,originX,originY,originZ){
 const {m,bar,ring,orb,oval,box,edge,shaped,put,drum,sparkle,lump}=k
 const stalk=new T.MeshStandardMaterial({color:0x381d27,metalness:.637,roughness:.392})
 const crimson=new T.MeshStandardMaterial({color:0x952020,metalness:.471,roughness:.243,emissive:0xbd1804,emissiveIntensity:.642})
 const amber=new T.MeshBasicMaterial({color:new T.Color(5.893,1.473,.393)})
 const tint=0xffcf61
 const origin=(x,y,z=0)=>[originX+x,originY+y,originZ+z]
 const letters="GUSTEAU'S"
 const scale=1.378
 for(let j=-3;j<=3;j++){
   bar(0xffffff,origin(j*1.81,-.813,-.246),origin(j*1.81,1.981,-.246),.062,stalk,'box')
   bar(0xffffff,origin(j*1.81,-.839,-1.711),origin(j*1.81,1.744,-.271),.053,stalk,'box')
 }
 for(const y of [.031,.669,1.673])bar(0xffffff,origin(-6.589,y,-.241),origin(6.487,y,-.241),.067,stalk,'box')
 let x=-5.816
 for(const key of letters){
   const height=.257-.00836*x*x
   for(const line of glyphs[key]){
     const points=line.map(([a,b])=>origin(x+a*scale,height+scale*b))
     const path=new T.CatmullRomCurve3(points.map(pt=>new T.Vector3(...pt)))
     const tube=(r,offset,mat)=>{
       const geo=new T.TubeGeometry(path,line.length>2?38:4,r,8)
       put(geo,0xffffff,0,0,offset,1,1,1,mat)
       for(const p of [points[0],points.at(-1)])oval(0xffffff,p[0],p[1],p[2]+offset,r,r,r,mat)
     }
     tube(.132,0,crimson);tube(.066,.109,amber)
     const n=Math.max(1,Math.round(path.getLength()/.19))
     for(let i=0;i<n;i++){
        const pos=path.getPointAt(i/n)
        oval(tint,pos.x,pos.y,pos.z+.191,.034,.034,.029,m.lit)
        if(i%3===1)sparkle(pos.x,pos.y,pos.z+.184,.657,.854,0xff8523)
     }
   }
   x+=key==="'"?.348:1.397
 }
 for(let s of [-1,1]){
    bar(0xffffff,origin(s*1.626,1.78,-.322),origin(s*.648,3.898,-.322),.082,stalk,'box')
    bar(0xffffff,origin(s*3.799,1.23,-.271),origin(s*1.36,2.73,-.25),.053,stalk,'box')
    const scroll=[]
    for(let i=0;i<=42;i++){
       const t=i/42,r=.377*(1-t*.883)
       scroll.push(origin(s*(2.48+Math.cos(t*7.596)*r),2.526+Math.sin(t*7.596)*r,.012))
    }
    put(sweep(scroll,.054,54),h.brass,0,0,0,1,1,1,m.gold)
 }
 const y=originY+3.029
 drum(h.old,originX,y,originZ-.185,1.526,.182,m.gold,[half,0,0])
 drum(0x72202b,originX,y,originZ-.077,1.438,.178,m.enamel,[half,0,0])
 for(const [r,c,mat] of [[1.564,h.brass,m.gold],[1.479,0xffffff,amber],[1.36,tint,m.gold]])
   ring(c,originX,y,originZ+.029,r,r,mat,[0,0,0],0)
 // Enamel medallion. The artwork was drawn for this sign, with no portrait.
 const image=texture(768,768,(c,w,H)=>{
    const g=c.createRadialGradient(371,263,112,385,408,428)
    g.addColorStop(0,'#bf3432');g.addColorStop(1,'#501526')
    c.fillStyle=g;c.fillRect(0,0,w,H)
    c.translate(w/2,H/2);c.rotate(-.137)
    c.beginPath();c.moveTo(-136,152);c.lineTo(-155,1)
    c.bezierCurveTo(-317,0,-279,-223,-117,-175)
    c.bezierCurveTo(-92,-307,101,-314,129,-175)
    c.bezierCurveTo(268,-206,310,-1,153,2)
    c.lineTo(135,152);c.quadraticCurveTo(0,195,-136,152)
    c.fillStyle='#ffebbe';c.fill()
    c.lineWidth=14;c.strokeStyle='#b67c41'
    for(let q of [-1,0,1]){c.beginPath();c.moveTo(q*81,89);c.quadraticCurveTo(q*91,-5,q*118,-44);c.stroke()}
    c.beginPath();c.moveTo(-139,88);c.quadraticCurveTo(0,116,140,88);c.stroke()
    c.rotate(.137)
    c.fillStyle='#ffe2a3';c.font='italic 79px Georgia';c.textAlign='center';c.fillText('Paris',0,269)
 })
 const badge=new T.MeshStandardMaterial({map:image,emissiveMap:image,emissive:0xffcd80,emissiveIntensity:1.697,roughness:.434})
 put(new T.CircleGeometry(1.343,48),0xffffff,originX,y,originZ+.062,1,1,1,badge)
 for(let j=0;j<48;j++){
    const pt=origin(1.423*Math.cos(tau*j/48),3.029+1.423*Math.sin(tau*j/48),.116)
    oval(tint,...pt,.032,.032,.033,m.lit)
    if(j%3===1)sparkle(...pt,.683,.769)
 }
 const star=mesh('marquee star',()=>{
   const p=new T.Shape()
   for(let i=0;i<10;i++){
      const r=i%2?.124:.288,x=Math.sin(i*Math.PI/5)*r,y=Math.cos(i*Math.PI/5)*r
      if(!i)p.moveTo(x,y);else p.lineTo(x,y)
   }
   p.closePath()
   return new T.ExtrudeGeometry(p,{depth:.064,bevelSegments:1,bevelThickness:.016,bevelSize:.014})
 })
 for(let j=-2;j<=2;j++){
   const a=j*.439,pt=origin(Math.sin(a)*1.968,3.029+Math.cos(a)*1.976)
   bar(h.brass,origin(Math.sin(a)*1.547,3.029+Math.cos(a)*1.547),pt,.031,m.gold)
   put(star,0xffc269,...pt,1,1,1,m.lit,[0,0,-a*.23])
   sparkle(...pt,1.467,1.14)
 }
}
