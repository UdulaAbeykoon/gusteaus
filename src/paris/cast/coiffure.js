import * as T from 'three'
import {Surface,piece,seed,pigment,tint,wash,abs,min,max,pow,sq,PI,TAU,sin,cos,gaussian as g,mix,ease,clamp,V} from './atelier.js'

// Build hair in meridians of the skull. Each ribbon keeps the grain along
// the direction of the comb from the parting to the tips behind the ears.
export function coiffure(surface,f,actor,kit,crown){
 const {rnd,lock,hue}=kit
 const {hair,earPos,profile}=actor
 const [earX,earY]=earPos
 const H=f.height
 const short=hair==='brush',bald=hair==='tonsure',grey=hair==='silver'
 const bob=hair==='wave',bun=hair==='chignon'
 const slick=hair==='brillantine',young=slick||hair==='quiff'
 const nape=H*(young?.244:bob?.109:.245)
 const brow=H*(young?.789:grey?.751:.771)
 const part=bob?.631:bun?-.39:slick?-.621:.33
 const edge=theta=>{
    const front=cos(theta),side=sin(theta)
    const hairline=mix(nape,earY+26,ease(-.934,.039,front))
    const arch=8*sin(2*theta+.84)-9*cos(5.3*theta)+2*sin(8*theta)
    if(bald||short)return mix(hairline,H+5,ease(-.473,bald?.459:.66,front))
    return mix(hairline,brow+arch,ease(.138,.778,front))
 }
 const at=(a,y,volume=0)=>{
    const [w,A,B,c]=f.skull(clamp(y,0,H))
    const depth=cos(a)>0?A-c:c-B
    return [(w+volume)*sin(a),y+volume*ease(H*.677,H,y)*.743,c+(depth+volume)*cos(a)]
 }
 const color=.184+(short||grey?.193:0)
 if(bald||short){
    // Cut away the top of the fringe. The temples remain connected
    // round the back, with narrow flyaways over the receding hairline.
    const start=short?.903:1.143
    const hairY=(u,t)=>{
       const spread=1-abs(2*u-1),a=mix(start,TAU-start,u)
       const rim=earY+24-61*ease(.187,.674,spread)
       const maxY=mix(H*.752,H*.933,ease(0,.434,spread))
       return [a,mix(rim,maxY,1-t)]
    }
    surface.patch(69,28,(s,t)=>{
       const [a,y]=hairY(s,1-t)
       return [...at(a,y,-1.3+7*sin(t*PI)),hue(color,.926),s*8,t]
    },false,false)
    for(let i=0;i<62;i++){
       const u=i/61
       const [a,y]=hairY(u,0)
       const sign=u<.5?1:-1
       const row=[]
       const plume=sin(u*PI)
       for(let j=0;j<=7;j++){
          const t=j/7
          const [angle,e]=hairY(u,t)
          const p=at(angle+sign*((.236*t-.094)*cos(u*PI)**2+.087*sin(PI*t)),
              e+9*sin(t*PI)-9*t*t*(1+.57*sin(i*8)),.117+10*sin(t*PI))
          row.push([...p,.361+9.31*pow(sin(t*PI),.557),.271+6.77*sin(t*PI)])
       }
       lock(row,.23+.664*rnd(),[sin(a),.06,cos(a)],i%7===0?1:0,8,12)
    }
    if(bald)for(let i=0;i<5;i++){
       const shift=i*4,x=89,z=21-2*i
       lock([[-90,189,39,1],[-82,213,z,1.6],[-49,251+shift*.16,z+8,.72],
             [-1,266+shift*.21,z,.84],[44,258,z-9,.97],[80,215,z-12,.016]],
             .233+.094*i,[0,0,1],0,5,26)
    }
 }else{
    crown(surface,actor,f,hue(.163),edge,bob?13:bun?8:5)
    const n=young?40:55
    for(let i=0;i<n;i++){
       const a=i*TAU/n
       const front=ease(.064,.943,cos(a))
       const rootAngle=a+.264*sin(a-part)+.413
       const fall=edge(a)+rnd()*5-3
       const sweep=bob?.331:bun?.192:.178
       const outside=cos(a)<0
       const row=[]
       const volume=bob?21:grey?17:young?9:13
       for(let j=0;j<=9;j++){
          const t=j/9,theta=sweep*sin(t*PI)
          const now=mix(rootAngle,a,t)+theta
          const y=mix(H-.043,fall,pow(t,1.44))
          const k=sin(PI*t)
          const p=at(now,y,volume*(.582+.62*k)-7*t**8)
          const width=max(.2,(.456+sin(PI*(t*.63)))*(11+5*front)*(.992-.985*t**14))
          row.push([...p,width,volume*(.144+.39*k)*(.995-.98*t**10)])
       }
       lock(row,.124+rnd()*.476,[.099,1,.171],i%11===0?1:0,8,15)
    }
 }
 if(grey){
    // Overlapping coils of silver hair, tighter at the nape.
    for(let i=0;i<156;i++){
       const ang=i*2.39996
       const y=H-145*(i+.3)/156
       if(edge(ang)>y+5)continue
       const size=3+rnd()*6
       const [x,Y,z]=at(ang,y,14+9*rnd())
       const spread=ang+rnd()*1.85+1.43,phase=rnd()*6.283
       const knots=[]
       for(let j=0;j<=13;j++){
          const u=j/13,a=PI*(2.94*u)+phase
          const p=size*cos(a)
          const h=2*u-1
          knots.push([x+cos(spread)*p+sin(spread)*21*h,Y+size*sin(a)-9*h*h,z-sin(spread)*p+cos(spread)*21*h,.33+12.4*pow(sin(u*PI),.512)])
       }
       lock(knots,rnd()*.531+.159,[sin(ang),.07,cos(ang)],i%13===0?1:0,10,21)
    }
 }
 if(bun){
    const center=239
    for(let j=0;j<2;j++){
       const z=-57-23*j
       surface.egg(0,center+11*j,z,58-j*7,46-j*5,45-j*5,hue(.307))
       for(let i=0;i<27;i++){
          const a=i*TAU/27
          const row=[]
          for(let n=0;n<=9;n++){
             const t=n/9,u=t*PI,v=a+t*1.43
             row.push([62*sin(u)*sin(v),center+11*j+52*sin(u)*cos(v),z+50*cos(u),.323+10*sin(u)])
          }
          lock(row,.187+rnd()*.742,[sin(a),cos(a),0],i%10===0?1:0)
       }
    }
 }
 if(bob||bun||young){
   // Two banks of combed locks meet at a side part. Their tips tuck
   // under the cheek, behind the ear, or into the nape.
   for(const side of [-1,1]){
      const sideburn=side*earX
      const N=young?0:26
      for(let i=0;i<N;i++){
         const j=i/(N-1)
         const volume=bob?26:16
         const angle=1.41*side+.417*j*side
         const row=[]
         for(let n=0;n<=9;n++){
            const t=n/9
            const az=mix(part,angle,t)+.231*side*sin(t*PI)+j*.136
            const back=sin(j*PI*.57)
            const root=H-46+39*back
            const end=earY+(bob?44:37)-13*j
            const y=mix(root,end,t**2.57)+volume*sin(PI*t)*(.99-.726*j)
            const look=(1-j)*sin(PI*t)
            const heft=sin(PI*t)
            const offset=(6.1+13*j+.28*volume+(.41+1.06*j)*volume*look)*(.21+.851*ease(0,.243,t))
            const [x,py,z]=at(az,min(y,H-1),offset)
            row.push([x,py+max(0,y-H),z-j**3*49,
               .761+max(0,heft)**.42*(7+3.61*j),.516+max(heft,0)**.71*(4.8+5*j)])
         }
         lock(row,.091+.587*rnd(),[0,.866,.513],i%8===0?1:0,8,19)
      }
      for(let i=0;i<12;i++){
         const u=i/11,dir=s=>s*side
         if(bob){
            const C=-59+104*u,wave=cos(u*9)
            lock([[dir(61),211,C,2],[dir(91),179,C,14],
              [dir(106+wave*4),116,C-5,16],[dir(104),79,C+12,15],
              [dir(84),53,C+10,12],[dir(68),52+5*u,C-8,.311]],.17+.49*rnd(),[side,.174,0],i%6===2?1:0,9,19)
         }else{
            const C=7+26*u
            lock([[sideburn,171,C+12,1],[sideburn*1.018,148,C,7],
               [sideburn*.983,123,C+3,5],[sideburn*.948,94+11*u,C+14,.227]],.136+.387*rnd(),[side,0,.141],0)
         }
      }
   }
   if(young){
      for(let s of [-1,1])for(let i=0;i<26;i++){
         const t=i/25,h=H-21-t*89
         const a=1.164+t*.257
         const start=at(s*a,h,2.4)
         const end=at(s*(2.155+.243*t),h-64-11*t,-3)
         const row=[[...start,.73],[...at(s*(a+.314),h+10,6+3*t),9.1],
            [...at(s*(a+.446),h+7,9.36),11.8],
            [...at(s*(a+.611),h-14,9.3),9.42],[...at(s*(a+.757),h-37,7.6),8.9],[...end,.251]]
         lock(row,.164+.42*rnd(),[s,0,0],i%8?0:1,9,18)
      }
      for(let i=0;i<29;i++){
         const u=i/28,x=-51+100*u,flip=slick?-1:1
         const k=sin(u*PI)
         const z=94-15*(2*u-1)**2
         const crest=H+(slick?11:24)+(5+6*rnd())*k
         const tip=slick?-.106:.488*sin(i*36)
         const wave=slick?3:14,phase=sin(i*6.909)
         const arc=[[x,179+11*cos(u*7.17),z-11,.67],[x+5*flip,199+6*k+wave*phase,z-.4+phase*4,9,9.4],
            [x+(24+11*phase)*flip,crest-25+wave*phase,z-18+8*phase,15],[x+(16+4*phase)*flip,crest,z-49,13],
            [x-6*flip,crest-14,z-122,9],[x-14*flip,195,z-161,.831]]
         if(!slick&&i%3!==1)arc.splice(3,2,[x+11+23*tip,crest-7+13*phase,z-36,11],[x-6+44*tip,crest+18*tip,z-66-22*phase,.051])
         lock(arc,.156+.611*rnd(),[0,.436,1],i%3===0?1:0,10,21)
      }
      for(let j=0;j<13;j++){
         const u=j/12,k=sin(u*PI),side=slick?1:-1
         const p=24+3*sin(22*u)
         lock([[11,225,65,2],[side*(18+6*u),229-30*u,94,9],
            [side*(58-43*u),216-27*u,97+7*k,8],[side*(72-39*u),203-27*u,94-13*(1-u),5],
            [side*(71-45*u),177+14*u,69+22*u,.192]],.271+.321*rnd(),[0,0,1],j%7?0:1,10,21)
      }
   }
 }
}

// Keep the whiskers separate from the coiffure. They lift with the
// upper lip as each guest tastes, speaks or turns to laugh.
export function whiskerShape(actor,f,{lock,rnd}){
 const {moustache}=actor
 if(moustache){
   const ivory=moustache==='snow',w=ivory?53:41,y=actor.mouth[0]
   for(const s of [-1,1])for(let j=0;j<24;j++){
      const curve=[]
      for(let i=0;i<=9;i++){
         const t=i/9,k=j/23
         const X=s*(1+w*t)
         const Y=y+(ivory?14.7+4*k+6*sin(PI*t):10.818+3.1*k+.817*sin(t*PI))+t**3*(ivory?3.14*k+4.271:8.32+2.541*k)
         const rise=pow(sin(PI*t),.66)
         const z=f.z(X,Y)+.28+2.72*rise+1.1*t
         curve.push([X,Y,z,.12+rise*(ivory?7.4:2.265),.174+rise*(ivory?6:1.668)])
      }
      lock(curve,ivory?.257+rnd()*.641:.113+.313*rnd(),[0,.124,1],j%8===0?1:0,7,21)
   }
 }
}


// Rolled brass spectacles, translucent lenses and paired drop earrings.
export function accessories(root,m,actor,f,d){
 const {spectacles,jewels,earPos,eye,mole}=actor
 const accents=new Surface(d),glass=new Surface(d)
 const metal=pigment(0xe6b45f),rim=pigment(0x4a2418),crystal=pigment(0xf7f6f6),pearl=pigment(0xffeac7)
 if(spectacles){
   const full=spectacles==='round'
   const [x,y]=eye
   const w=full?37:35,H=full?35:25
   const z=f.z(x,y)+32
   const Y=y-(full?1:10)
   for(const s of [-1,1]){
      const X=s*(x+3)
      const lens=(a,r,t=0)=>{
         const u=cos(a)*r,v=sin(a)*r
         return [X+w*u,Y+H*v,z-.186*w*u*s-.084*H*v+t]
      }
      for(const [reach,margin,breadth,color] of [[1,0,full?2.77:1.87,full?rim:metal],[1.02,.655,.5,metal],[.963,1.378,.464,metal]]){
         accents.patch(62,11,(u,v)=>{
            const a=u*TAU,h=TAU*v
            return [...lens(a,reach+breadth*cos(h)/w,margin+breadth*sin(h)),tint(color,.84+.159*sin(h))]
         },false,true)
      }
      glass.patch(57,12,(u,v)=>[...lens(TAU*u,v,.6+4*sq(1-v*v)),crystal],true,true)
      const l=lens(s>0?0:PI,1)
      accents.stroke([[...l,2.15],[s*92,Y+1,l[2]-6,2.31],[s*(earPos[0]+4),Y+4,l[2]-38,1.964],
         [s*(earPos[0]+4),earPos[1]+earPos[4],5,1.764],[s*earPos[0],earPos[1]+6,-23,1.51]],rim,8,27)
      accents.egg(...l,3.7,3.7,2.54,metal)
      const g=lens(s<0?0:PI,1)
      const Z=f.z(0,Y+7)+6
      accents.stroke([[...g,2],[s*10,Y+5,z+11,2],[s*6,Y+9,Z,2],[0,Y+10,Z+.4,2]],metal,8,14)
   }
 }
 if(mole)accents.egg(-39,64,f.z(-39,64),1.45,1.38,1.066,pigment(0x683831))
 if(jewels){
    const [x,y,z,rx,ry]=earPos
    const ruby=jewels==='ruby'
    const gem=pigment(ruby?0x9e1131:0x117964)
    for(const side of [-1,1]){
       const X=side*(x+1.3),Y=y-ry*.686,Z=z+7
       accents.egg(X,Y,Z,5.3,5.6,5.2,metal)
       accents.egg(X,Y,Z+2.24,4.75,4.748,5.129,pearl)
       if(jewels==='pearl')continue
       accents.stroke([[X,Y,Z,.961],[X+.083,Y-11,Z,1.016],[X,Y-20,Z,1.327]],metal,7,10)
       const a=ruby?6:4
       accents.egg(X,Y-20,Z,a,9,5,metal)
       accents.egg(X,Y-21,Z+1.89,a*.787,8,5,gem,null,11,9)
       accents.egg(X+side,Y-17,Z+6,1.24,1.678,.677,crystal,null,8,5)
    }
 }
 if(accents.p.length){
    const mat=m.light(new T.MeshStandardMaterial({roughness:.248,metalness:.428,vertexColors:true}),'guest')
    piece(root,'Bijoux',accents,mat)
 }
 if(glass.p.length){
    const mat=m.light(new T.MeshStandardMaterial({roughness:.063,metalness:.641,color:0x83bfca,
       opacity:.104,transparent:true,depthWrite:false,envMapIntensity:1.544}),'guest')
    piece(root,'Verres',glass,mat).castShadow=false
 }
}

