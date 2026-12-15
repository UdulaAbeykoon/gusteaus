import * as T from 'three'
import {ridgeHaze} from './relief.js'
import {butte} from './hill.js'
const {x,z,terrace}=butte
const tau=Math.PI*2
const section=(f,n=16)=>{
 const v=[]
 for(let i=0;i<=n;i++)v.push(f(Math.PI*i/n))
 return v
}
const profile=(shape,bevel=0)=>{
 const g=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:bevel>0,bevelSegments:2,bevelSize:bevel,bevelThickness:bevel})
 return g.translate(0,0,-.5)
}
const arc=(r,t)=>section(a=>new T.Vector2(r*Math.cos(a),t*Math.sin(a)),28)
export function archivolt(r){
 const outer=arc(1,1)
 const path=new T.Shape([...outer,...arc(r,r).reverse()])
 return profile(path,.0027)
}
export function kits(){
 const spandrel=new T.Shape([...arc(1,1),new T.Vector2(-1,1.24),new T.Vector2(1,1.24)])
 return {
   gable:profile(new T.Shape([[-1,0],[0,1],[1,0]].map(v=>new T.Vector2(...v))),.004),
   shaft:new T.CylinderGeometry(1,1,1,36),
   round:new T.CylinderGeometry(1,1,1,64),
   baluster:new T.LatheGeometry([[0,0],[.96,0],[.96,.086],[.61,.159],[.54,.214],
      [.68,.311],[.664,.391],[.391,.677],[.352,.749],[.577,.811],[.659,.847],[.648,.937],[.971,.939],[.971,1],[0,1]].map(p=>new T.Vector2(...p)),12),
   reveal:profile(spandrel),lunette:profile(new T.Shape(arc(1,1))),
   quarter:archivolt(.818),crown:archivolt(.913),flourish:archivolt(.973),
   oculus:new T.TorusGeometry(1,.056,8,48),
   roll:new T.TorusGeometry(1,.022,6,48)
 }
}
export function alabaster(uniforms){
 // Courses of pale limestone with darkened beds, alternating bond and
 // fine grain. The warmth at the foot of each tower comes from uplighters.
 const m=new T.MeshStandardMaterial({roughness:.736})
 m.customProgramCacheKey=()=>'pierres-v3'
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms)
   s.vertexShader='varying vec3 posStone;\n'+s.vertexShader.replace('#include <project_vertex>',`
     vec4 masonry=vec4(transformed,1.);
     #ifdef USE_INSTANCING
       masonry=instanceMatrix*masonry;
     #endif
     posStone=(modelMatrix*masonry).xyz;
     #include <project_vertex>
   `)
   s.fragmentShader=`uniform float nuit;
     varying vec3 posStone;
     float blockHash(vec2 p){
       vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1117,.0853));
       q+=dot(q,q.yzx+33.31);
       return fract((q.x+q.y)*q.z);
     }
     float alabasterNoise(vec2 p){
       vec2 i=floor(p),t=fract(p); t=t*t*(3.-2.*t);
       return mix(mix(blockHash(i),blockHash(i+vec2(1.,0.)),t.x),
          mix(blockHash(i+vec2(0.,1.)),blockHash(i+1.),t.x),t.y);
     }
     `+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 w=posStone-vec3(${x}.,${terrace},${z}.);
       vec3 face=abs(normalize(cross(dFdx(w),dFdy(w))));
       vec2 st=face.y>.72?w.xz:vec2(face.z>face.x?w.x:w.z,w.y);
       vec2 id=st/vec2(1.144,.486);
       id.x+=mod(floor(id.y),2.)*.5;
       vec2 gap=abs(fract(id+.5)-.5);
       vec2 wt=vec2(.0036,.0074);
       vec2 line=1.-smoothstep(wt,wt+fwidth(st)*vec2(1.16,2.24),gap);
       vec2 aa=1.-smoothstep(vec2(.01),vec2(.214),fwidth(st));
       float joint=max(line.x*aa.x,line.y*aa.y);
       float stain=alabasterNoise(st*vec2(.81,.196));
       float crumb=alabasterNoise(st*13.62)*.617+alabasterNoise(st*41.29)*.383;
       float tone=.817+.138*blockHash(floor(id))+.135*stain+.149*(crumb-.5)*aa.x;
       float water=alabasterNoise(st*vec2(7.751,.591));
       vec3 dry=mix(vec3(.797,.781,.799),vec3(1.),smoothstep(.278,.666,stain*.593+.407*water));
       diffuseColor.rgb*=mix(vec3(.932),tone*dry*(1.-.433*joint),1.-smoothstep(62.,147.,length(posStone-cameraPosition)));
   `).replace('#include <opaque_fragment>',`
       float alt=w.y;
       float pool=.5+.5*cos(w.x*1.411+w.z*.499+3.922+2.73*sin(w.z*.717));
       pool=pow(max(0.,pool),1.621);
       float wall=1.-.7*face.y;
       float edge=smoothstep(-.3,2.6,alt);
       float fill=.424+.416*pool+.56*exp(-abs(alt-35.)*.054);
       fill*=.729+.271*cos(alt*.19);
       fill+=smoothstep(35.,62.,alt)*.723;
       vec3 flood=vec3(1.624,.928,.457)*mix(.077,.739,nuit);
       float bounce=.146+.632*wall+.157*face.y;
       float steps=exp(-.092*abs(abs(w.x)-13.57))*(.081+.19*exp(-.172*abs(mod(w.z,8.84)-4.42)));
       outgoingLight+=diffuseColor.rgb*flood*(fill*edge*bounce+steps*(1.-edge));
       float distant=smoothstep(194.,788.,length(posStone-cameraPosition));
       // Roof wash falls off towards the square. Keep the illuminated
       // ribs legible when the campanile subtends only a few pixels.
       float domeWeight=smoothstep(3.,48.,alt);
       float ribs=.56+.44*abs(sin(w.x*.513+w.z*.472));
       float lantern=exp(-abs(alt-40.)*.109);
       vec3 glow=vec3(1.374,.769,.452)*(lantern*.546+domeWeight*.494)*ribs;
       vec2 side=normalize(w.xz+vec2(.001));
       float shaped=.22+.81*max(0.,dot(side,vec2(-.791,.612)));
       float wash=mix(1.,shaped,smoothstep(16.,37.,alt));
       vec3 farStone=outgoingLight*(.101+domeWeight*(.152+.264*ribs))*wash;
       // A warm upper drum and a much cooler east face keep each
       // tower separate against the skyline at rooftop distances.
       vec3 facing=normalize((vec4(normal,0.)*viewMatrix).xyz);
       float key=clamp(.252+.964*dot(facing,normalize(vec3(-.71,.17,.921))),.111,1.19);
       float drumLight=.312+.71*pow(max(0.,.5+.5*cos(w.x*1.386+w.z*.848)),2.);
       float campanile=smoothstep(7.2,11.65,w.x)*(1.-smoothstep(-28.9,-24.01,w.z));
       float bellWash=mix(1.,.166+.341*lantern,campanile);
       float edgeLight=(1.-smoothstep(.1,1.98,abs(alt-46.5)))+.65*(1.-smoothstep(.26,1.596,abs(alt-32.56)));
       farStone=(farStone*(.47+.896*key)+glow*(.139+.473*key)*drumLight)*bellWash;
       farStone+=vec3(1.9,1.107,.761)*edgeLight*ribs*bellWash*.517;
       outgoingLight=mix(outgoingLight,farStone,distant*nuit);
       #include <opaque_fragment>
    `)
 }
 ridgeHaze(m)
 return m
}
export function votive(uniforms){
 const m=new T.MeshStandardMaterial({roughness:.216,metalness:.186,emissive:0xffc069,emissiveIntensity:1.82})
 m.customProgramCacheKey=()=>'vitrail'
 m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms)
    s.fragmentShader='uniform float nuit;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
       totalEmissiveRadiance*=mix(vec3(.061),1.317*diffuseColor.rgb,nuit);
    `)
 }
 ridgeHaze(m)
 return m
}
export const stone=0xf5e4d3,pearl=0xfff3e4,ivory=0xffdeb9,ochre=0xd6aa78,slate=0x635655,smoke=0x504343,
    recess=0x302429,deep=0x210f10,amber=0xffc477,aqua=0x375f55,green=0x52766b
export const rosette=[0xf9ceb4,0xa73923,0x645392,0xc49c38,0xa6d9f5,0x943a14,0x274f8a]
export function decorator(k,cal,glow,g){
 const {put,box,tube,bar}=k
 const column=(x,y,z,r,h,mat=cal,color=stone,a=0)=>{
   put(g.shaft,color,x,y+h*.495,z,r*.793,h*.982,r*.793,mat)
   for(const [w,t,c] of [[1.261,.094,ivory],[1.175,.217,stone],[1.09,.496,pearl],[.947,.697,ivory],[.914,1.019,pearl]]){
     for(const side of [-1,1]){
       const H=side<0?y+t*r:y+h-t*r
       const rad=r*w
       if(w>1.23)box(c,x,H,z,rad*2.05,.22*r,rad*2.05,mat,[0,a,0])
       else tube(c,x,H,z,rad,r*.235,mat)
     }
   }
 }
 // A splayed round-headed opening. Local depth increases towards the street.
 function lancet(x,y,z,w,h,a=0,lit=amber,slim=1){
    const u=Math.cos(a),v=Math.sin(a)
    const at=(p,t,d)=>[x+u*p+v*d,y+t,z-v*p+u*d]
    const B=(c,p,t,d,W,H,D,m=cal)=>box(c,...at(p,t,d),W,H,D,m,[0,a,0])
    const Arch=(geometry,c,t,d,W,H,D,m=cal)=>put(geometry,c,...at(0,t,d),W,H,D,m,[0,a,0])
    const r=w*.5,t=h-r
    B(recess,0,t*.5,.018,w,t,.092)
    Arch(g.lunette,recess,t,.021,r,r,.093)
    const m=lit?glow:cal,tint=lit||deep
    B(tint,0,t*.516,.073,w*.731,t*.925,.028,m)
    Arch(g.lunette,tint,t*.971,.073,r*.735,r*.731,.028,m)
    Arch(g.quarter,pearl,t,.122,r*1.183,r*1.183,.298)
    for(const side of [-1,1])B(pearl,side*r*1.072,t*.5,.135,r*.219,t,.266)
    B(ochre,0,0,.148,w*1.347,r*.19,.411)
    if(!slim)return
    B(smoke,0,t*.562,.101,r*.058,t*1.09,.053)
    for(let j=1;j<=slim;j++)B(recess,0,t*j/(slim+1),.107,w*.766,r*.052,.057)
    for(const s of [-1,1]){
       B(stone,s*r*1.116,t-.011,.219,r*.308,r*.2,.281)
       B(ivory,s*r*1.104,t-.18*r,.184,r*.242,r*.165,.227)
    }
    Arch(g.flourish,ochre,t,.278,r*1.239,r*1.239,.113)
 }
 return {column,lancet}
}
