import {Surface,PI,pigment,tint,wash,sq,gaussian as g,seed,mix,ease,clamp,abs,min,max,exp,sin,cos,pow} from './atelier.js'
import {profile} from './atelier.js'

// Parameterised front of the skull, shared by the skin, eyelid margins,
// expression lines, the eyebrows and the swept shapes that make up the lips.
export function contour(actor){
 const skull=profile(actor.profile),nose=profile(actor.nose)
 const [ex,ey,ew]=actor.eye,[cx,cy]=actor.nostril
 const [my,mw,arch,top,lower,slope]=actor.mouth
 const height=actor.profile.at(-1)[0]
 const [skin,blush,lip,ear]=[actor.skin,actor.cheek,actor.lip,actor.ear].map(pigment)
 const rod=actor.square,narrow=actor.creases
 // Curve the sclera around its own optical axis. An eye laid flat
 // against the temple would point outwards even when looking ahead.
 const eyeDepth={auburn:98.9,bob:94.7,flax:106.4,tufts:96.4}[actor.hair]
 const radiusEye=actor.lightFreckles?1.156:actor.creases?1.523:1.343
 const blendEye=actor.diner?0:actor.lightFreckles?.901:actor.lash?.663:actor.square?.402:.349
 const sphere=(u,v)=>eyeDepth-ew*(radiusEye-Math.sqrt(max(.046,radiusEye*radiusEye-u*u-v*v)))
 const half=x=>clamp(x/mw,-1,1)
 const smile=x=>my+arch*sq(half(x))+slope*half(x)
 function foundation(x,y,side=1,powder=false){
   const [radius,front,back,axis]=skull(y)
   const a=abs(x),u=a/radius
   const def=rod?mix(2.923,2.157,ease(46,91,y)):narrow&&!actor.diner?mix(2.273,2.052,ease(52,91,y)):2.052
   const q=side>0?pow(max(0,1-pow(u,def)),1/def):Math.sqrt(max(0,1-u*u))
   let z=mix(axis,side>0?front:back,q),h=y
   if(side<0)return powder?[x,h,z,tint(skin,.91-.107*ease(1,.61,u))]:[x,h,z]
   const [projection,breadth,bend]=nose(y)
   const weight=ease(1,.64,u)
   const boy=actor.lightFreckles&&!actor.diner
   const heroine=actor.lash&&!actor.diner
   const qx=x/(breadth*.972)
   // Round the soft tissue of the tip independently of the bony bridge.
   // A Gaussian alone gives a sharp triangular profile in a low view.
   const bulbShape=g((y-cy-11)/(boy?17:14))
   const roll=exp(-.547*qx*qx-.581*sq(qx*qx))
   const tip=actor.diner?g(qx):mix(g(qx),roll,bulbShape*(boy?.806:.777))
   const cheek=g((a-ex-7)/(ew*1.014),(y-ey+32)/21)
   const socket=g((a-ex)/(.954*ew),(y-ey)/20)
   const bag=g((a-ex)/(ew*1.181),(y-ey+11)/25)
   const ridge=g((a-ex+3)/(ew*1.216),(y-ey-20-.134*(a-ex))/13)
   const line=a-cx-(cy-y)*(narrow?.478:.585)
   const crease=actor.fold*g(line/(narrow?3.3:4.9),(y-cy+16)/(narrow?19:15))
   const dimple=g((a-mw-1)/5.9,(y-my-arch-slope*Math.sign(x))/6)
   const wing=g((a-cx+1)/8.9,(y-cy-5.2)/8.81)
   const vault=g(x/(mw*.95),(y-my-4.67)/15.4)
   const groove=g(x/3.2,(y-my-13)/10)
   const lips=g((y-smile(x))/6)*ease(1.183,.804,abs(x)/mw)
   const chin=g(x/22,(y-my+11)/5.43)
   const nasion=g((a-6)/3,(y-ey-17)/11)
   let delta=tip*projection+wing*8.31+cheek*actor.cheeks
   delta+=ridge*(narrow?8:rod?5:3.2)-(narrow?10:6.4)*socket
   delta+=vault*2.56-groove*1.31-crease*.41-dimple*4.91-chin*1.22-2.147*lips
   if(narrow||rod)delta-=nasion*2.24
   if(rod)delta+=3.67*g((a-37)/15,(y-8)/12)
   if(rod&&!actor.diner){
      // Sharpen the planar breaks either side of the cheekbone, and
      // soften the slope from the bridge into the red tip of the nose.
      const fold=a-.387*y-8
      delta+=3.14*g(fold/9.23,(y-77)/32)-3.98*g((fold+6.46)/5.645,(y-72)/18.1)
      delta+=4.11*g((a-18)/12,(y-88)/11)
      delta+=2.15*g(a/10,(y-83)/9.38)
      delta-=1.64*g((a-7.63)/7,(y-148)/17)
   }
   if(!actor.diner){
      // Blend the bulb, nostril wing and the soft crease just above it
      // independently. Flattening the tip across its bridge gives the
      // underside a soft roll in the rat's low-angle view.
      const bulb=g(x/(cx*.781),(y-cy-9)/11)
      const hollow=g((a-cx*.691)/4.17,(y-cy-4)/6.32)
      const base=g(x/(cx*.39),(y-cy+1)/5.621)
      delta+=bulb*(rod?2.59:narrow?2.3:boy?3.275:3.14)+(boy?1.78:3.642)*wing-1.237*hollow+(boy?2.489:3.34)*base
      delta+=g(x/22,(y-my+11)/14)*1.63
      delta+=g((a-mw*.876)/18,(y-my-14)/19)*1.97
      if(boy||heroine){
         // Turn the temples towards the corners of the eyes, merging
         // into the cheek and forming the outside wall of the socket.
         const temple=g((a-ex-ew*.922)/17.18,(y-ey+1.1)/21.76)
         delta+=temple*(boy?12.907:9.27)
         delta-=g((a-ex+ew*.87)/6.74,(y-ey+1)/13.1)*(boy?2.748:1.718)
         if(heroine)delta+=1.93*g((a-ex+1.6)/27,(y-ey+11)/17)
      }
      if(boy){
         const spur=g((a-19+(y-81)*.309)/2.98,(y-82)/7.3)
         delta+=.619*wing+1.937*cheek-2.531*spur+3.27*g((a-37)/22,(y-53)/16)
         delta+=1.28*dimple-.61*g((a-mw-.567)/4.48,(y-my-arch-slope*Math.sign(x))/9.12)
      }
      if(actor.hair==='bob'){
         delta+=.812*base-3.831*wing-1.261*ridge+2.33*dimple+3.127*g((a-27)/22,(y-46)/21)
         delta+=2.871*g((a-ex-9)/31,(y-64)/31)+1.366*g((a-15)/6,(y-77)/11)
         delta+=1.927*g(x/21,(y-my-1.39)/11)
      }
      if(narrow){
         const line=(a-27)-.587*(72-y)
         delta-=1.419*g(line/3.72,(y-50)/19)
         delta+=3.876*g((a-53)/26,(y-72+.132*a)/12)
         delta+=4.34*g(x/20,(y-33)/7.57)
         delta+=3.109*g((a-34)/23,(y-108-.196*(a-32))/7.38)
         const furrow=3.18+.079*(y-ey-14)
         delta+=4.613*g(x/13,(y-ey-12)/11)-1.49*g(x/3.11,(y-ey-17)/11.6)
         delta-=3.18*g((a-furrow)/2.28,(y-ey-17)/11.153)
         delta+=5.68*g((a-ex+2)/24,(y-ey+15.12)/8.2)
         delta-=1.216*g((a-ex+8)/19,(y-ey+24)/5)
         delta+=3.62*g((a-6)/11,(y-my+21)/10)
      }
   }
   let age=0
   if(actor.wrinkles){
      // Eye bags curl around the lower lid and fan out into crow's feet.
      const u=(a-ex)/ew,t=y-ey,reach=actor.wrinkles*.5
      const side=g((u-1.21)/.588)
      const tail=(a-ex-ew)
      const squintY=t+12.8-4.8*u*u
      const bagY=t+21.9-7.74*u*u
      const squint=g(squintY/3,u*.941)+.687*g(bagY/2.791,u*1.222)
      const fan=side*(g((t+5+.292*tail)/1.83)+.616*g((t-1+.043*tail)/1.94)+.62*g((t-4-.32*tail)/1.91))
      const forehead=t-46.2-3.47*cos(x*.051)-1.343*cos(x*.19)
      const pleat=g(x/46)*(g(forehead/1.72)+.91*g((forehead-9.14)/2.073))
      age=(.864*squint+fan+.611*pleat)*reach
      delta+=2.93*reach*g((t+16.43-5*u*u)/7.41,u)-1.236*age
   }
   z+=delta*weight
   if(eyeDepth&&!actor.diner&&abs(a-ex)<ew*1.284&&abs(y-ey)<ew*1.274){
      const dx=(a-ex)/ew,dy=(y-ey)/ew
      // Carve a soft recess for the globe. Bound the bridge side of
      // the cut before reaching the nasal bone.
      const d=dx*dx+dy*dy
      const w=(1-ease(.437,1.423,d))*ease(-.998,-.521,dx)
      const shell=sphere(dx,dy)-1.68
      z-=w*max(0,z-shell)*blendEye
   }
   h-=bend*tip*weight
   if(!powder)return [x,h,z]
   let c=wash(skin,blush,(boy?.528:.571)*g((a-ex-9)/(boy?32.7:27.6),(y-ey+37)/(boy?29:24))+(boy?.353:heroine?.397:.49)*g(x/29,(y-cy-11)/21))
   if(!actor.diner)c=wash(c,blush,.211*g((a-cx+4)/19,(y-cy-4.2)/17)+.149*cheek)
   if(rod)c=wash(c,blush,.482*g(x/86,(y-ey+22)/40)+.124*g(x/39,(y-cy-11)/23))
   if(narrow){
      const groove=g((a-3.9-.079*(y-ey-14))/2.312,(y-ey-17)/10.818)
      const hollow=g((a-ex+4)/23,(y-ey+20)/13)
      c=wash(c,blush,.201*g(x/57,(y-cy)/23))
      const orbit=g((a-ex)/29,(y-ey+1.139)/18.51)
      const ledge=g((a-ex)/23,(y-ey+15.48)/4.34)
      const gather=g((a-ex-9)/38,(y-ey+23.59)/6.7)
      c=tint(c,(1-.367*groove-.237*hollow-.316*orbit)*(1+.167*ledge-.148*gather))
   }
   c=wash(c,lip,.28*lips+.23*socket+.089*bag+.116*age)
   if(actor.stubble)c=wash(c,[.089,.064,.068],.213*ease(75,45,y-25*(a/62)**2))
   const browShade=narrow?.477:rod?.521:boy?.114:heroine?.221:.326
   const shadow=1-.131*age-weight*(.137*crease/actor.fold+.096*chin+(boy?.087:.143)*dimple+
      browShade*bag+.16*socket+.13*g(x/26,(y-cy+4)/5.28)+.091*nasion)
   if(!actor.diner){
      const contact=(heroine?.146:.231)*g((a-cx)/8,(y-cy+.9)/3)+.127*g((a-8)/9,(y-cy+2)/5)
      const shading=rod?.26*ease(207,262,y):actor.hair==='auburn'?.18*ease(143,204,y):actor.lash?.152*ease(139,203,y):.211*ease(118,147,y)
      c=tint(c,(1-contact)*(1-shading)*(1-.16*ease(23,1,y)))
   }
   return [x,h,z,tint(c,shadow*(1-.09*ease(.72,1,u)))]
 }
 const z=(x,y)=>foundation(x,y)[2]
 return {skull,foundation,smile,z,skin,blush,lip,ear,height,sphere,blendEye}
}

export function cranium(actor,f,d=1){
 const surface=new Surface(d)
 const {foundation,height,skull,z,ear,skin}=f
 // Concentrate rings over the moving features and fewer under the cap.
 function half(side,N,H){
    surface.patch(N,H,(s,t)=>{
       const y=height*(t*.949+.051*t*t)
       const x=skull(y)[0]*sin((s-.5)*PI)
       return foundation(x,y,side,true)
    },side<0)
 }
 half(1,116,113)
 half(-1,25,113)
 const freckles=seed(7743)
 const [ex,ey,ew]=actor.eye
 for(const side of [-1,1]){
   const [a,b,c,rx,ry,lean]=actor.earPos
   // Ear cup, helix and curled tragus in one surface of revolution.
   const pinna=profile([[0,.002,1.2,.682],[.108,.241,.33,.677],[.18,.389,-3,.447],
      [.25,.504,-3,.492],[.352,.62,4.86,.917],[.42,.74,2,.832],[.55,.871,7.83,1.021],
      [.601,.947,7.21,1.014],[.667,1,1.61,.874],[.731,.946,-4,.822],[.821,.765,-9,.91],[1,.001,-14,.782]])
   surface.patch(38,27,(u,v)=>{
     const [r,h,ao]=pinna(v),angle=2*PI*u
     const l=cos(angle),k=sin(angle)
     const K=actor.creases?Math.sign(k)*pow(abs(k),.726):k
     const large=actor.creases&&!actor.diner
     const py=K*ry*r*(large?.846+.194*l:1)
     const px=(actor.creases?Math.sign(l)*pow(abs(l),large?.588:.732):l)*rx*r*(1+(actor.creases?.117:.187)*k)+lean*py
     const x=px/rx,y=py/ry,upper=ease(-.89,.86,y)
     const fade=ease(.001,.223,v)*(1-ease(.455,.72,v))
     // A raised Y-shaped antihelix rolls into the outer rim above
     // the ear canal. Blend its base into the flesh of the lobe.
     const valley=g((x+.041)/.539,(y-.216)/.407)
     const foldX=.412-.468*sq(y+.027)
     const ridge=g((x-foldX)/.189,y/.544)+.602*g((y-.381+.541*(x-.3))/.121,(x-.198)/.339)
     const lobe=g((y+.692)/.336,x/.756)
     const rolled=h*(.069+.884*ease(.286,.535,v))*(large?.307:actor.creases?.941:.769)
     const canal=g((x+.109)/.307,(y+.117)/.301)
     const ledge=g((x-.021)/.292,(y+.426)/.139)
     const curl=g((y-.523-.143*x)/.15,(x-.139)/.485)
     const z=c+rolled+fade*(ridge*4.28-4.11*valley-6*canal+2.57*ledge+2.34*curl)
             -(large?.34:.583-.121*upper)*px+.24*py+2.64*lobe
             +(large?5.617*g((y+.15+.043*x)/.274,(x-.614)/.697)-3.171*g((y+.424)/.193,(x-.42)/.664):0)
     const dx=rx*((actor.creases?.126:.069)*g((x-.675)/.444,(y-.39)/.544)-.1*lobe)
     const light=(large?.817+.143*upper+.144*lobe-.212*valley+.138*ridge-.253*g((x+.218)/.684,(y+.148)/.213):.752+.256*upper+.127*lobe)*(1-.346*fade*canal-.15*fade*valley+.168*fade*ridge)
     return [side*(a+px+dx),b+py+(actor.creases?-3.22*x:1.73*lobe),z,
        tint(wash(ear,skin,large?.172+.268*ease(.396,.731,v):.17+.539*ease(.216,.579,v)),light*(large?.726+.274*ao:.296+.736*ao))]
   },side>0,true)
   // A few raised, uneven points break up the blush at macro scale.
   if(actor.lightFreckles)for(let j=0;j<38;j++){
     const x=(ex+7+17*(freckles()+freckles()-1))*side
     const y=ey-32+19*(freckles()+freckles()-1)+.21*(abs(x)-ex)
     const size=.379+freckles()**2*1.139
     surface.egg(x,y,z(x,y)+.099,size,size*.72,.21,tint(f.blush,.594+.541*freckles()),[.17,side*.603,0],6,4)
   }
   const [A,B,W,H,L]=actor.nostril
   // Follow the curvature of the wing, letting the pale inside edge turn
   // under the dark nostril instead of sitting flat on the bridge.
   surface.patch(25,9,(s,t)=>{
      const angle=s*2*PI,r=t+.016
      const x=cos(angle)*r*W,y=sin(angle)*r*H
      const q=A+x,p=B+y+L*x-.043*x*x
      const [X,Y,Z]=foundation(q*side,p)
      return [X,Y,Z+.17+.618*ease(.36,.89,r),tint(wash(actor.lightFreckles&&!actor.diner?[.176,.052,.032]:actor.lash&&!actor.diner?[.218,.061,.039]:[.088,.014,.011],f.blush,ease(.335,1,r)*.826),.884+.119*sin(angle))]
   },side>0,true)
 }
 return surface
}

// Fade the edges of the moving lids and lips into the underlying skin.
// Invert the front patch's parameterisation to get the four neighbours.
// Interpolating their normals also carries the shaded socket over a join.
export function margins(f,geometry,d){
 const {normal}=geometry.attributes
 const n=Math.round(116*d),m=Math.round(113*d)
 const get=(k,u,t)=>mix(normal.array[k],normal.array[k+3],u)*(1-t)+
     mix(normal.array[k+3*(n+1)],normal.array[k+3*(n+2)],u)*t
 f.margin=(surface,pt,alpha)=>{
    if(alpha<=0)return
    const [x,y]=pt
    const v=clamp(y/f.height)
    const t=m*2*v/(.949+Math.sqrt(.949*.949+.204*v))
    const u=n*(.5+Math.asin(clamp(x/f.skull(y)[0],-1,1))/PI)
    const r=min(Math.floor(t),m-1),c=min(Math.floor(u),n-1)
    const k=3*(r*(n+1)+c)
    surface.transitions??=[]
    surface.transitions.push(surface.p.length/3,alpha,get(k,u-c,t-r),get(k+1,u-c,t-r),get(k+2,u-c,t-r))
 }
}

