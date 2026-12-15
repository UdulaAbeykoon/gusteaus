import {flowShader,hairDepth,comb} from './sway.js'
import * as T from 'three'
import {cheeks} from './performance.js'
import {coiffure,accessories,whiskerShape} from './coiffure.js'
import {Surface,piece,seed,pigment,tint,wash,abs,min,max,sqrt,pow,sq,PI,TAU,sin,cos,gaussian as g,mix,ease,clamp,V,through,profile} from './atelier.js'

// The combed fibres give two broad reflections. The warm lobe runs
// slightly ahead of the pale glint as the groom turns under a lamp.
export function tress(m,motion=null,fine=false){
 const bob=motion?.bob
 const hair=new T.MeshStandardMaterial({roughness:motion?.714:.637,vertexColors:true})
 hair.customProgramCacheKey=()=>'groom-v4'+(motion?bob?'-bob':'-auburn':'')+(fine?'-silk':'')
 hair.onBeforeCompile=s=>{
   if(motion)flowShader(s,motion)
   s.vertexShader='varying vec2 vFlow;varying vec3 vLock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFlow=uv;vLock=position;')
   s.fragmentShader='varying vec2 vFlow;varying vec3 vLock;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec2 flow=vFlow;
       float wave=284.9*flow.x+2.41*sin(3.86*flow.y+flow.x);
       float comb=cos(wave)*.213+.164*cos(wave*.781+1.411*cos(flow.y*3.81))+cos(wave*1.651)*.117;
       float strand=1.+comb*(1.-smoothstep(1.58,6.36,fwidth(wave)));
       float gloss=cos(56.815*flow.x+3.82*sin(4.27*flow.y));
       diffuseColor.rgb*=strand*(1.+.176*gloss*(1.-smoothstep(.86,4.1,fwidth(flow.x)*56.815)));
       ${motion?bob?`
       // Soft parting, with the short baby hairs dark at the temples.
       float root=1.-smoothstep(0.,.37,vFlow.y);
       diffuseColor.rgb*=vec3(1.037,.947,1.067)*(1.-.169*root);
       `:`
       // Keep the warm copper edge of a curl even at half resolution.
       float under=1.-smoothstep(117.,189.,vLock.y);
       float groove=31.416*flow.x+.81*sin(7.31*flow.y);
       float width=1.-smoothstep(1.43,4.71,fwidth(groove));
       float crown=smoothstep(198.,225.,vLock.y);
       float value=.936+.28*width*cos(groove)+.137*width*cos(groove*1.36+flow.y);
       float lustre=1.-smoothstep(1.612,6.173,fwidth(2.*groove));
       value+=lustre*.201*cos(3.*groove+3.*sin(flow.y*5.2));
       diffuseColor.rgb*=vec3(1.207,.984,.943)*value*(1.-.311*under)*(1.-.214*crown);
       strand*=value;
       `:''}
   `).replace('#include <opaque_fragment>',`
       vec3 line=dFdx(vViewPosition)*dFdy(vFlow.x)-dFdy(vViewPosition)*dFdx(vFlow.x);
       line*=inversesqrt(max(1.e-25,dot(line,line)));
       vec3 gazeH=normalize(vViewPosition);
       vec3 keyH=normalize(mat3(viewMatrix)*vec3(-.672,.868,.314)+vec3(-.193,.638,.49));
       vec3 bisector=normalize(gazeH+keyH);
       float facing=clamp(dot(bisector,normal),0.,1.);
       float angle=dot(line,bisector);
       float azimuth=.39+.61*max(.0,dot(normal,keyH));
       float offset=.061*gloss;
       float r1=angle-.064+offset*.36,r2=angle+.199+offset*.71;
       float reflection=exp2(-69.*r1*r1)*(.26+.74*facing)*azimuth;
       float scatter=exp2(-23.6*r2*r2)*(.36+.64*azimuth);
       float edge=pow(1.-max(0.,dot(normal,gazeH)),3.);
       float rim=clamp(dot(normal,normalize(vec3(.76,.63,-.68))),0.,1.);
       float shoulder=1.-smoothstep(1.4,6.2,length(fwidth(vLock)));
       vec3 satin=vec3(.091,.066,.064)*reflection;
       satin+=vec3(.044,.016,.006)*scatter*(.683+.317*facing);
       satin+=edge*rim*vec3(.097,.051,.04)*(.38+.62*scatter);
       outgoingLight+=satin*strand*(.418+.582*shoulder)*${motion?bob?'0.672':'.573':'.493'};
       ${fine?`diffuseColor.a*=.621+.223*rim;`:''}
       #include <opaque_fragment>`)
 }
 return m.light(hair,'actor')
}

function hairdresser(surface,a,fuzz){
 const low=pigment(a.hairBase),high=pigment(a.hairLight)
 const curl=!a.diner&&a.hair==='auburn',bob=!a.diner&&a.hair==='bob'
 const rnd=seed(96217),spool=seed(53311)
 const hue=(v,ao=1)=>tint(wash(low,high,v),ao)
 // Sweep a small flat group of strands around the main shape without
 // cylinders intersecting the scalp at their tips.
 function lock(knots,value=.46,axis=[0,0,1],loose=0,N=10,H=14){
   knots=knots.map(p=>p.length===4?[...p,p[3]]:p)
   if(curl){
      // Thread the little curls at the brow up into the fringe.
      // Move the centreline with its width to soften both ends.
      knots=knots.map(([x,y,z,w,h],i)=>{
         const u=i/(knots.length-1),a=abs(x)
         const weight=ease(62,89,z)*(1-ease(38,67,a))*ease(.039,.527,u)
         const margin=182.61-7.936*g((x+4.3)/10)-.124*a
         const low=weight*max(0,margin-y+.521*w)
         return [x+low*.239,y+low,z+2.46*weight,w,h*.84]
      })
   }
   const light=.622+.286*rnd(),phase=TAU*rnd(),start=rnd()*20
   const jet=clamp(value)
   surface.stroke(knots,(s,t)=>{
     const flare=curl?.758+.231*cos(phase+TAU*s*3+sin(6*t))+.126*sin(3.42*t+TAU*5*s):.872+.128*cos(phase+TAU*s*3+sin(6*t))
     const edge=.51+.49*ease(0,.29,t)
     return hue(jet,edge*(.704+.296*sin(t*PI))*flare)
   },N,H,axis,start)
   if(loose>0&&fuzz){
      // Fine filaments break the graphic outer edges of each lock.
      // Use a ribbon per strand, not a separate mesh or draw call.
      const strands=loose>=4?87:loose>1?48:19
      const count=Math.round(strands*fuzz.detail*(curl?loose>=3?.86:.413:bob?.731:1))
      const sections=curl?loose>3?36:loose>=3?26:17:bob?23:loose>3?19:13,ring=[]
      let normal=V(...axis)
      for(let i=0;i<=sections;i++){
         const u=i/sections
         const path=V(...through(knots,u+.003)).sub(V(...through(knots,u-.003))).normalize()
         const across=V().crossVectors(normal,path).normalize()
         normal=V().crossVectors(path,across)
         ring.push([through(knots,u),across,normal])
      }
      for(let j=0;j<count;j++){
         const theta=TAU*spool(),frequency=spool()*1.66+.652,ramp=spool()*1.66-.83
         const halo=spool()**3.113*(curl?5.341:bob?2.748:3)+.267,weight=spool()*.543+.619
         const width=.123+(curl?.369:.274)*spool(),offset=spool()*18
         const dye=hue(clamp(jet*weight+spool()**4*.551),.56+spool()**2*1.102)
         for(let i=0;i<=sections;i++){
           const t=i/sections,[v,A,B]=ring[i]
           const a=theta+ramp*t+(curl?.325:.173)*cos(6.28*frequency*t+offset)
           const r=max(0,sin(PI*t)),R=halo*pow(r,.661)
           const finish=1-ease(.741,1,t)
           const tips=(curl?1.14:1.06)*finish
           const x=cos(a)*(v[3]+R+tips),y=sin(a)*((v[4]??v[3])+R+tips)
           const k=width*pow(r,.604)
           const point=V(...v).addScaledVector(A,x).addScaledVector(B,y)
           if(i>0&&i<sections){
             const drift=2.217*(1-finish)*ramp*sin(t*PI)
             point.addScaledVector(V(...ring[i+1][0]).sub(V(...ring[i-1][0])).normalize(),drift)
           }
           const w=V().addScaledVector(A,-sin(a)+.392).addScaledVector(B,cos(a)+.136).multiplyScalar(k)
           const c=tint(dye,.73+.27*r)
           const n=fuzz.p.length/3
           fuzz.p.push(point.x-w.x,point.y-w.y,point.z-w.z,point.x+w.x,point.y+w.y,point.z+w.z)
           fuzz.c.push(...c,...c)
           fuzz.uv.push(offset,t,offset+.002,t)
           if(i)fuzz.idx.push(n-2,n-1,n,n-1,n+1,n)
         }
      }
   }
   for(let i=0;i<Math.min(loose,1);i++){
      const phase=rnd()*TAU,tilt=(rnd()-.499)*.92
      const path=[]
      let outer=V(...axis)
      for(let n=0;n<9;n++){
        const t=n/8,p=through(knots,t)
        const line=V(...through(knots,t+.001)).sub(V(...through(knots,t-.001))).normalize()
        const across=V().crossVectors(outer,line).normalize()
        outer=V().crossVectors(line,across)
        const angle=phase+tilt*TAU*t
        const q=V(...p).addScaledVector(outer,sin(angle)*((p[4]??p[3])+.28+sin(PI*t)*.962))
                        .addScaledVector(across,cos(angle)*(p[3]+.363))
        path.push([...q.toArray(),.09+.356*sin(t*PI)])
      }
      surface.stroke(path,hue(jet*(.743+rnd()*.481),light+.439),4,11,axis,2*rnd())
   }
 }
 return {hue,low,high,lock,rnd}
}
function crown(surface,actor,f,value,edge,thickness=4){
 const {skull,height}=f
 surface.patch(86,24,(s,t)=>{
   const a=TAU*s
   const y=mix(edge(a),height,1-sq(1-t)),b=skull(y)
   const depth=cos(a)>0?b[1]-b[3]:b[3]-b[2]
   const puff=thickness*min(1,t*18,(1-t)*8)
   const x=(b[0]+puff)*sin(a),z=b[3]+(depth+puff)*cos(a)
   return [x,y+puff*.642,z,tint(value,.732+.221*sin(t*PI)),s*9,t]
 },false,true)
}

function curls(surface,f,a,h){
 const {rnd,lock,hue}=h
 const hairline=angle=>112+78*ease(.091,.925,cos(angle))-34*ease(.11,1,-cos(angle))
 crown(surface,a,f,hue(.079,.726),hairline,12)
 // Flattened curls where the toque presses against the crown. These
 // part around a small whorl at the back of the head as the band lifts.
 // Darker short roots lie below the lower seam of the hat and
 // support the open curls at the temples.
 surface.patch(103,19,(s,v)=>{
    const a=TAU*s,t=v*PI
    const wave=1.681*sin(11*a+4.11*v)+1.316*sin(18*a-8.73*v)
    const r=63.4+17.84*sin(t)+wave
    const u=r*sin(a),z=1.106*r*cos(a)
    return [u,184+43*v+.071*z+.077*u,z,hue(.108,.567+.222*sin(t)),s*11.1,v]
 },false,true)
 const crimp=seed(95681)
 for(let i=0;i<41;i++){
   const a=TAU*i/41,phase=crimp()*TAU
   const pos=i%2===0?0:22
   const knots=[]
   const width=6.1+crimp()*3.18
   for(let k=0;k<=9;k++){
      const u=k/9
      const angle=a+.941*(1-u)+.22*sin(phase+u*6.29)
      const r=mix(pos,68.1,u)+4.13*sin(u*9.73+phase)
      const h=252.61-(.0022+.00000095*r*r)*r*r+2.94*sin(phase+u*9.1)
      const y=h-17*(1-ease(0,.21,u))-17*ease(.76,1,u)
      const pinch=ease(.003,.192,u)*(1-ease(.789,1.01,u))
      knots.push([r*sin(angle)-4.16*(1-u),y,r*cos(angle)-7.59*(1-u),.09+width*pinch,.12+width*.628*pinch])
   }
   lock(knots,.061+crimp()*.422,[0,1,0],0,7,13)
 }
 // The fringe and nape form overlapping spirals. Their roots follow the
 // skull while the tips escape the tight band around the cap.
 for(let row=0;row<4;row++){
   const count=[34,34,31,29][row]
   for(let i=0;i<count;i++){
     const u=(i+(row&1)*.5+rnd()*.231)*TAU/count
     const front=ease(.051,.892,cos(u))
     const height=hairline(u)+row*(32-23*front)+7*rnd()-3
     const offset=cos(u)<0?-.067:.028
     const width=5.98+rnd()*6.69,thick=width*(.631+rnd()*.38)
     const spin=(rnd()>.5?1:-1)*(.722+.413*rnd())*TAU
     const phase=rnd()*TAU
     const root=clamp(height+40+26*rnd(),0,235)
     const knots=[]
     for(let j=0;j<=8;j++){
        const t=j/8,arc=phase+t*spin
        const angle=u+.171*sin(arc)+(.127+offset)*(t-.5)
        const y=mix(root,height,t)+(3+7*t)*cos(arc)
        const v=clamp(y,77,217),b=f.skull(v)
        const r=(cos(angle)>0?b[1]-b[3]:b[3]-b[2])
        const d=mix(-14,6.7+6*row/2+(.5+front)*2+6.91*sin(arc+.91),ease(0,.296,t))-11*ease(215,239,y)
        const taper=(1-ease(.582,1,t))*ease(0,.238,t)
        const x=(b[0]+d)*sin(angle)
        const z=b[3]+(r+d)*cos(angle)
        const size=(.673+.392*sin(t*PI)+.101*sin(arc*1.8))*taper
        knots.push([x,y,z,.083+width*size,.093+thick*size])
     }
     lock(comb(knots,19),.046+rnd()**1.34*.396,[sin(u),0,cos(u)],front>.3?3:1,9,23)
   }
 }
 // The topmost curls spring out sideways from below the binding. Give
 // them shorter radii at the forehead and overlap the roots in back.
 const edgeRnd=seed(496822)
 for(let i=0;i<39;i++){
    const a=TAU*(i+.41*edgeRnd())/39
    const w=edgeRnd(),front=ease(.126,.95,cos(a))
    const height=193+17.63*edgeRnd(),lean=front*.053+(edgeRnd()-.5)*.166
    const twist=(edgeRnd()>.32?1:-1)*(3.89+2.54*w)
    const phase=edgeRnd()*TAU,angle=(edgeRnd()-.51)*.442
    const r=6.981+3.714*edgeRnd()
    const knots=[]
    for(let j=0;j<=13;j++){
       const t=j/13,s=sin(t*PI),l=twist*t+phase
       const u=a+lean+.132*cos(l)+angle*t+.048*sin(l*1.912)
       const y=height+14.9*s+7.14*sin(l)-13*t+.071*cos(a)*74
       const R=72+(19.1+4.79*cos(l))*s+1.75*w
       const f=.064+r*(1+.141*sin(l*2))*ease(0,.213,t)*(1-ease(.583,1,t))
       knots.push([R*sin(u),y,R*cos(u)*(1.11+.065*front),f,f*.775])
    }
    lock(comb(knots,18),.051+.314*edgeRnd(),[sin(a),.238,cos(a)],1,9,21)
 }
 // Coils along the hairline are wound round tilted axes. The last
 // third of a lock turns back into its neighbour. Shorter flyaways share
 // its roots, then separate in phase and gauge towards the free end.
 const wind=seed(81722)
 const tendrils=[
   [-77,150,39,8,.61,-1],[-69,168,61,11,.4,-1],
   [-51,172,84,9,.78,1],[-36,184,96,11,.21,-1],
   [-23,179,104,8,2.372,-1],[-6,166,109,11.2,1.61,1],
   [12,179,105,10,2.42,1],[28,181,101,13,.93,1],
   [45,184,91,11,1.487,1],[57,179,79,10,.334,-1],
   [70,162,59,11,1.314,-1],[78,152,37,8,3.16,-1]
 ]
 for(const [x,y,z,R,phase,sign] of tendrils){
    const centre=Math.sign(x),bend=(wind()-.444)*22
    const slope=x/102,front=sqrt(1-slope*slope)
    const curl=sign*TAU*(1.014+.363*wind())
    const height=223+wind()*7-y
    for(let j=0;j<3;j++){
       const points=[]
       const spiral=phase+.167*(wind()-.5)+j*.54*sign
       const width=j===0?7.3:j===1?3.617:1.782
       const radius=R*(1+.182*j)
       for(let k=0;k<=15;k++){
          const t=k/15,l=spiral+curl*(t-.728)
          const end=ease(.683,1,t)
          const taper=ease(0,.281,t)*(1-ease(.671,.994,t))
          const wave=radius*(1-.251*t)*sin(l)
          const u=wave+bend*(1-t)+1.883*sin(3*l)*t+sign*end*(11.44+2.945*j)
          const v=3.77*j+radius*cos(l)*.563-21*(1-ease(0,.381,t))-(5.42+3.819*j)*end
          const H=height*(1-t)+radius*cos(l)*.923+3.441*sin(1.81*l)+(15.116-j*3.741)*end
          const W=width*(1+.23*sin(l-1.81))*taper
          points.push([x+front*u+slope*v-centre*(1-t)*12.36,y+H,z+front*v-slope*u,.078+W,.072+W*.799])
       }
       lock(comb(points,29),.046+wind()**1.48*.442,[slope,0,front],j===0?5:1,10,34)
    }
 }

}

export function portraitHair(root,m,a,f,d=1,motion=null){
 const locks=new Surface(d),fuzz=new Surface(d),kit=hairdresser(locks,a,fuzz)
 if(a.diner){
    coiffure(locks,f,a,kit,crown)
    accessories(root,m,a,f,d)
 }
 else if(a.hair==='auburn')curls(locks,f,a,kit)
 else if(a.hair==='bob')bob(locks,f,a,kit)
 else if(a.square)crewCut(locks,f,kit)
 else cropped(locks,f,a,kit)
 if(locks.p.length){
   const shape=piece(root,'Chevelure',locks,tress(m,motion))
   if(motion)hairDepth(shape,motion)
 }
 if(fuzz.p.length){
   const yarn=tress(m,motion,!!motion)
   yarn.side=T.DoubleSide
   if(motion){
      yarn.transparent=true;yarn.depthWrite=false
      yarn.forceSinglePass=true
   }
   const fibres=piece(root,'Mèches',fuzz,yarn)
   fibres.castShadow=false
 }
 if(a.square&&!a.diner||a.diner&&a.moustache){
    const chin=new Surface(d)
    if(a.diner)whiskerShape(a,f,hairdresser(chin,a))
    else cropped(chin,f,a,hairdresser(chin,a))
    return piece(root,'Favoris',chin,tress(m),[cheeks(chin,a,1,0,0),cheeks(chin,a,0,1,0),cheeks(chin,a,0,0,1)])
 }
}

// Bob cut on a slant. Each side starts on a curved part, sweeps over
// the temples, then falls almost vertically and tucks under the jaw.
function bob(surface,f,a,h){
 const {hue,rnd,lock}=h
 crown(surface,a,f,hue(.086),angle=>74+111*ease(.398,.982,cos(angle)),5)
 // Close the part with the short hair that lies flat on the scalp.
 const base=[]
 for(let i=0;i<=25;i++){
    const u=i/25
    base.push([-22+25*u+4.72*sin(PI*u)+sin(11.1*u),191+47*sin(PI*u),87-169*u,7.39,4.68])
 }
 surface.stroke(base,hue(.021,.518),13,57,[0,1,0])
 // Low side part. The first loops are buried in the scalp, so the
 // strands curve out of the roots without open ends along the part.
 for(const s of [-1,1]){
   function track(u){
     // A common part for the long sweep and the short temple layers.
     // The leading edge rolls back as it travels over the forehead.
     const angle=mix(.919,PI+.145,u),r=sin(angle),z=cos(angle)
     const part=sin(PI*u),centre=-22+25*u+4.72*part+sin(11.1*u)
     const height=1.7+44*u+4*sin(angle*3)+s*7*(1-u)
     const top=190.5+47*part,front=89-170*u
     const push=13.2*ease(.6,1,u)
     const arch=1-ease(0,.312,u),wave=1.29*sin(21*u+.63*s)
     const waveR=1.18*cos(12*u+1.03*s)
     return [
      [centre-.76*s,top-2.6,front-3.1*z,.08,.08],
      [centre+3.47*s,top+6.24+wave,front+5.46*z,6.21,3.14],
      [centre+26*s*r,196+47*part-push+wave,89-130*u+z*17,10.36,7],
      [s*73*r-3,181+29*part-push+wave,105*z+13+20*arch,17,10],
      [s*109*r-1,152+6*part,119*z+7+7*arch+waveR,22,12],
      [s*112*r,105,118*z+8+waveR,19,11],
      [s*105*r,67,106*z+16+waveR,17,8],
      [s*91*r,height+14,98*z+19+waveR,14,7],
      [s*82*r,height-3,95*z+25+waveR,3,.84]
     ]
   }
   // A few locks have a separate whorl where they spring out of the
   // part. Their roots stagger and cross the shadow of the parting.
   const root=seed(38726+s)
   for(let j=0;j<48;j++){
      const u=(j+root())/51,[a,b,c,d]=track(u)
      const skew=.7+root()*2.87
      const stir=1.1+root()**2*3.07
      const v=.053+root()**2*.263
      const p=[[a[0]-s*skew,a[1]+1,a[2]-1,.026],
         [b[0]-s*skew,b[1]+stir,b[2]+skew,v],
         [b[0]+s*5.1,b[1]+1.3*stir+1,b[2]+2.7,v],
         [c[0]-s*2,c[1]+stir+1,c[2]+1.2,v*.783],
         [d[0],d[1]+stir,d[2],.011]]
      surface.stroke(p,hue(.067+root()*.317,.689+root()*.687),4,13,[0,1,0],u*33)
   }
   const guides=Array.from({length:65},(_,k)=>comb(track(k/64)))
   surface.patch(112,51,(u,t)=>{
      const f=u*64,k=min(63,Math.floor(f))
      const p=through(guides[k],t),q=through(guides[k+1],t)
      const point=V(...p).lerp(V(...q),f-k)
      // A continuous undercoat hides the bases of the individual
      // swept sections. A shallow ripple follows the same comb lines.
      const up=V(point.x,(point.y-116)*1.117,point.z).normalize()
      const wave=sin(94*u+sin(17*u)+3.11*t)+.48*sin(159*u-.754+t*2)
      const mass=ease(-.006,.073,t)*(1-ease(.137,.513,t))
      point.addScaledVector(up,(5.271+wave*.363)*mass)
      const light=mix(.249,.777,ease(.007,.167,t))+.049*wave
      return [point.x,point.y,point.z,hue(.156,light),u*4.5,t]
   },s>0)
   for(let j=0;j<33;j++){
     const u=(j+.196*rnd())/32,line=comb(track(u))
     const r=.854+rnd()*.261,an=PI*u+.931*(1-u)
     const shift=rnd()*18-4
     for(let i=0;i<line.length;i++){
        const t=i/(line.length-1)
        const broad=sin(PI*t)
        line[i][0]+=s*broad*(1.86*sin(j*.633+5.27*t)+1.1)
        line[i][1]+=t*t*shift+broad*1.37*sin(j*1.28+4.83*t)
        line[i][2]+=broad*(1.49*sin(6.71*t-j*.753)+2*cos(j*.17))
        line[i][3]*=.544*r;line[i][4]*=(.283+.284*ease(.016,.245,t))*r
     }
     lock(line,.107+.261*rnd(),[s*.258*sin(an),.872,cos(an)],j%4?1:2,12,47)
   }
   // Follow the same guide over the scalp, releasing these shorter
   // strands at eye level so the ends sweep along the cheek.
   for(let i=0;i<12;i++){
      const b=i/11,u=b*.25,tip=1+27*b+s*6.72+9*rnd()
      const path=track(u)
      const fringe=[
        [s*74,140,85,10,6],
        [s*81,102,76,12,8],
        [s*82,68,75,12,7],
        [s*76,33,82,8,5],
        [s*62,tip,89,.036,.02]]
      for(let k=4;k<9;k++){
         path[k]=path[k].map((v,j)=>mix(v,fringe[k-4][j],.956*(1-ease(.003,1,b))))
      }
      const guide=comb(path,32)
      for(let k=0;k<guide.length;k++){
         const p=guide[k],t=k/32,w=ease(.087,.419,t),q=sin(b*11.2+t*7.41)
         p[0]+=s*w*(2.16*q+2.91)
         p[1]+=1.27*w*q+2.11*t*t*sin(b*17.1)
         p[2]+=w*(2.17+1.78*sin(b*21.31+3.18*t))
         p[3]*=.471;p[4]*=.212+w*.423
      }
      lock(guide,.081+.269*rnd(),[s*.19,.831,.517],i===0?6:2,12,46)
   }
   const parting=seed(715+s)
   for(let j=0;j<6;j++){
      const k=j/5,r=parting()
      const lip=[
        [-22-s*2,185+21*k,88-22*k,.03,.04],
        [-22+s*7,188+15*k,94-19*k,6,3],
        [-17+s*26,185+17*k,98-14*k,7,5],
        [s*53-7,169+12*k,94-10*k,7,5],
        [s*70-3,142+13*k,85-6*k,6,4],
        [s*78,108+19*k,76-11*k,4,3],
        [s*80+4*r,62+32*k,78-16*k,.04,.035]]
      lock(comb(lip,21),.059+.17*r,[0,.456,1],1,9,23)
   }
   for(let j=0;j<17;j++){
      const y=parting()*3.71,stretch=parting()*5.32
      const strand=[
        [-22-s*1.8,187+y,92+parting()*3,.04],
        [s*14-19,184.81+y,97+stretch,.219],
        [s*41-9,175.8+y,97+stretch,.226],
        [s*58-5,161+2.1*y,92+stretch,.187],
        [s*72,133+7.3*y,85+stretch,.108],
        [s*77,98+11*y,81,.021]]
      surface.stroke(strand,hue(.073+parting()*.197,.647+parting()*.449),4,19,[0,0,1],11*j)
   }
   lock([[-22,189,89,.04],[s*17-13,186,97,1.76],[s*54-5,167,98,2.57],
      [s*71-2,136,88,1.83],[s*76-1,103,83,1.31],[s*72,74,81,.02]],.321,[0,0,1],3,8,23)
   lock([[s*61,174,75,.02],[s*84,136,79,2.59],[s*96,100,76,2.61],
      [s*93,53,70,2.2],[s*86,29,86,1.76],[s*75,s*9+3,86,.012]],.283,[0,0,1],2,7,26)
 }
}

// Sweep the short blond crop up from the hairline, fanning back from
// the temples. The shell and the fine guard hairs share one direction
// field, including the transition from the quiff to the sideburns.
function crewCut(surface,f,h){
 const {hue,rnd,lock}=h
 function edge(a){
   const c=cos(a)
   return 92+21*ease(-.31,.252,c)+102*ease(.131,.477,c)
      +35*ease(.377,.804,c)+1.51*sin(4*a)+1.48*cos(6*a+.7)
      -6.71*g((c-.211)/.094)+8.2*g((c+.121)/.258)
 }
 function flow(a,t,err=0,offset=0){
   const start=edge(a)+err,front=ease(.16,.956,cos(a))
   const air=sin(.5*PI*t),w=ease(.015,.903,t)
   // Rotate further under each successive loop. A gentler turn over
   // the temple prevents the strands doubling back at the sideburns.
   const angle=a+(.633*sin(a)+.189*cos(a-.13))*w
   const y=mix(start,f.height,air)
   const b=f.skull(y)
   const rise=ease(142,266,y),side=cos(angle)
   const fade=ease(0,.066,t)
   const depth=side>0?b[1]-b[3]:b[3]-b[2]
   const length=2.83+3.01*rise+2.112*front
   const root=(length+offset)*fade-2.1*(1-fade)
   const r=root*(1-sq(air)*.687)*min(1,(1-t)*11)
   const x=(b[0]+r)*sin(angle)+2.8*air*air
   const z=b[3]+(depth+r)*side-1.8*air
   return [x,y+(6.623+4*rise+1.723*front+offset)*rise*fade,z]
 }
 surface.patch(209,42,(s,t)=>{
    const a=TAU*s,v=flow(a,t,.897,1.55+.428*sin(97*a+4*t)+.262*sin(42*a+7*t))
    const color=hue(.516+.091*cos(52*a+t*9),.637+.282*ease(0,.23,t))
    return [...v,color,s*12.4,t]
 },false,true)
 for(let j=0;j<138;j++){
    const angle=TAU*(j+.29*rnd())/138
    const wide=1.37+1.017*rnd(),length=.36+rnd()*.589
    const ee=-1.07*rnd()+.914,drift=.025*rnd()
    const pts=[]
    for(let i=0;i<=12;i++){
       const u=i/12,t=length*u
       const v=flow(angle+drift*sin(4*t),t,ee*(1-ease(0,.516,t)),2.546)
       const size=pow(sin(PI*u),.529)
       pts.push([...v,.023+wide*size,.078+wide*.478*size])
    }
    lock(pts,.232+.493*rnd(),[sin(angle),.17,cos(angle)],j%2?1:0,6,18)
 }
}

function cropped(surface,f,a,h){
 const {hue,rnd,lock}=h
 if(a.square){
   // The blonde crop turns under the chin. Use a contour coordinate
   // instead of a fixed x, since each ring of the chin tapers twice.
   const taper=u=>ease(.513,.932,abs(u))
   const cut=(u,t,z=0)=>{
     const side=taper(u)
     const v=abs(u)
     const peak=12.437+3.81*v+28.92*side-7.57*ease(.92,1,v)
     const root=3.106+.96*v
     const y=mix(peak,root,t)
     const width=f.skull(y)[0]
     const x=width*sin(1.31*u)*(.947+.023*sin(2.797*t)+.014*v*t)
     const front=f.z(x,y)
     const offset=sin(t*PI)
     // Round the hair over the bottom edge, extending a few millimetres
     // below it in the middle. Taper the two corners up the sideburn.
     return [x,y-sq(t)*(3.97+.438*cos(17.91*u)),front+z+offset*1.74+1.155*t-.485*(1-t)]
   }
   surface.patch(86,16,(u,v)=>{
      const s=2*u-1
      const [x,y,z]=cut(s,1-v,.231*sin(191*u)*sin(PI*v))
      const w=1-.134*v+.163*cos(u*311)
      return [x,y,z,hue(.593,w),u*2.207,v]
   })
   for(let j=0;j<103;j++){
      const u=2*(j+.511*rnd())/103-1,v=abs(u)
      const row=[],drift=(rnd()-.5)*.029,side=taper(u)
      const w=.379+.447*rnd()+.344*v
      for(let i=0;i<=9;i++){
         const t=i/9,q=clamp(u+drift*sin(2.812*t),-1,1)
         const [x,y,z]=cut(q,t,.065+.286*sin(PI*t))
         const size=.029+w*pow(max(0,sin(PI*t)),.566)
         row.push([x,y+.632-1.263*t,z,size,size*.477])
      }
      const [x,y,z]=cut(u,1)
      row.push([x+drift*43,y-1.296-2.34*rnd(),z-1.452-.816*rnd(),.037])
      lock(row,.572+.34*rnd(),[u*.545,.011,1],0,5,13)
   }
 }else{
   crown(surface,a,f,hue(.417),angle=>61+106*ease(-.327,.677,cos(angle)),1)
   for(const side of [-1,1])for(let i=0;i<10;i++){
      const u=i/9
      lock([[side*81,166,-54+89*u,2],[side*85,133,-47+75*u,4],
            [side*87,112,-38+62*u,5],[side*72,77,-48+53*u,.12]],.17+rnd()*.32,[side,0,0],0)
   }
 }
}

