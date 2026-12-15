import * as T from 'three'
import {half,lathe,mesh,grid} from './workshop.js'
import {hue as h} from './palette.js'
import {hanging,rodHeight,bouillon,tagProp} from './mise.js'
import {sinkLamp,pendants} from './lights.js'

// The fine circular grooves scatter a light source across the radius
// while remaining sharp around the circumference. Integrate an elliptical
// slope distribution in the tangent frame of each spun base. The source
// aperture limits the width of the streak at grazing angles.
const turnedShader=`
 varying vec3 vPan;
 varying vec3 vAxis,vBrush;
 float copperReflection(vec3 N,vec3 T,vec3 V,vec3 L,float size,float smear){
    float d2=dot(L,L);
    float lamp=min(.13,size*inversesqrt(max(.01,d2)));
    L*=inversesqrt(max(.01,d2));
    vec3 H=normalize(L+V);
    float h=max(.001,dot(H,N));
    float ax=.044+smear+.333*lamp, ay=.756+smear+.444*lamp;
    float t=dot(T,H)/ax,b=dot(cross(N,T),H)/ay;
    float slope=(t*t+b*b)/max(.004,h*h);
    float lobe=1./(3.14159*ax*ay*pow(max(.001,h*h*(1.+slope)),2.));
    float visibility=smoothstep(-.19,.143,dot(N,L))*smoothstep(-.031,.09,dot(N,V));
    return min(9.,lobe)*visibility/(.529+.67*d2);
 }
` 
const key=([x,y,z])=>'vec3('+[x,y,z].map(x=>x.toFixed(4)).join(',')+')'
const panLights=`
  #include <lights_fragment_end>
  if(face>.001){
     vec3 axis=normalize(vAxis);
     vec3 V=normalize(cameraPosition-place-vec3(0.,16.14,0.));
     vec3 N=normalize(mix(wN,axis,.834*face));
     vec3 T=normalize(vBrush-N*dot(vBrush,N)+vec3(.000001));
     float smear=.008+.024*heat+.014*hot+.014*edge;
     float sink=copperReflection(N,T,V,${key(sinkLamp)}-place,.092,smear);
     float stove=copperReflection(N,T,V,${key(pendants[4])}-place,.231,smear);
     float windowLight=copperReflection(N,T,V,vec3(-5.76,1.81,-6.554)-place,.331,smear+.023);
     // The white wall and the low grille of the extractor are soft
     // rectangular emitters at grazing angles to the copper bottoms.
     vec3 over=vec3(-2.42,2.129,-5.236)-place;
     vec3 returnLight=vec3(-3.11,.93,-5.871)-place;
     float canopy=copperReflection(N,T,V,over,.089,smear+.011);
     float returnGlow=copperReflection(N,T,V,returnLight,.143,smear+.012);
     vec3 polished=mix(vec3(.841,.286,.238),vec3(.955,.428,.344),.24+.25*hot);
     vec3 lamps=vec3(1.,.865,.729)*(.377*sink+1.812*stove+.874*canopy+.176*returnGlow)+vec3(.471,.649,1.182)*.657*windowLight;
     float grain=clamp(1.+.247*marks-.167*heat+.014*turning,.56,1.32);
     float mantle=.684+.316*smoothstep(.017,.337,r);
     vec3 primary=normalize(over)+V;
     vec3 secondary=normalize(returnLight)+V;
     float fan=pow(max(0.,1.-abs(dot(normalize(primary),T))),7.34);
     float fan2=pow(max(0.,1.-abs(dot(normalize(secondary),T))),12.98);
     float band=.28*fan+.165*fan2;
     reflectedLight.directSpecular+=grain*face*mantle*polished*(.73*lamps+band);
  }
`


// Spun copper bottoms have a shallow bevel, a rolled lip and a distinctly
// different grain on the machined foot. Vary the radial polish in local
// coordinates so the brush marks turn with each individual pot.
function turned(m){
 const mat=m.copper.clone()
 mat.roughness=.239;mat.metalness=.872
 mat.bumpScale=.00069;mat.envMapIntensity=.974
 mat.customProgramCacheKey=()=>'spun'
 mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vPan,vAxis,vBrush;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       vPan=position;
       mat3 localToWorld=mat3(modelMatrix);
       #ifdef USE_INSTANCING
         localToWorld*=mat3(instanceMatrix);
       #endif
       vBrush=localToWorld*vec3(-position.z,0.,position.x);
       vAxis=localToWorld[1];`)
    s.fragmentShader=turnedShader+s.fragmentShader.replace('#include <lights_fragment_end>',panLights).replace('#include <map_fragment>',`
       vec2 p=vPan.xz;
       float r=length(p),edge=smoothstep(.78,.981,r);
       float angle=atan(p.x,p.y);
       float w=fwidth(r);
       float marks=(1.-smoothstep(.0021,.012,w))*(.567*sin(r*396.2)+.286*sin(r*491.)+.147*cos(r*614.));
       float hot=.43+.41*sin(7.14*r+2.26*vPan.y)+.123*cos(angle*3.1);
       float turning=cos(2.*angle+.687*sin(6.71*r));
       float heat=pow(max(.0,cos(.182+r*6.818)),3.)*hot;
       float face=smoothstep(.308,.48,vPan.y);
       vec3 fired=vec3(.807,.793,.804)-vec3(.193,.213,.151)*heat+vec3(.071,.093,.123)*edge;
       diffuseColor.rgb*=fired*(.903+.063*marks+.058*turning*face);
       diffuseColor.rgb*=.878+.092*cos(9.*vPan.y);
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       roughnessFactor=clamp(roughnessFactor+face*(.062+.022*marks)+.039*heat,.167,.352);`)
 }
 m.spinning=m.light(mat,'cuivre')
 return m.spinning
}

export function coppers(k){
 const {bar,ring,orb,put,edge,curve,drum,m}=k
 const bronze=turned(m),y=rodHeight,z=-6.334
 const brass=0xcd9152,shade=0x895630,iron=0x2e2325
 const shell=lathe([[.958,-.466],[.972,-.513],[.997,-.52],[1.012,-.504],[1.016,-.467],
        [.994,-.437],[.982,-.421],[.976,.273],[.969,.346],[.953,.397],[.927,.433],
        [.883,.466],[.824,.479],[.736,.482],[.663,.485],[.55,.489],[.51,.486],
        [.413,.492],[.267,.497],[.127,.499],[0,.5]],80)
 const inside=lathe([[0,.456],[.631,.439],[.831,.429],[.901,.383],[.934,.317],[.942,-.393],[.953,-.477],[.979,-.505]],56)
 const handle=mesh('Ile Saint-Louis',()=>grid(24,9,(s,v)=>{
    const a=2*Math.PI*s
    const flare=.766+1.657*(1-v)**5+.342*v**2
    return [Math.sin(a)*flare,v,.536*Math.cos(a)*Math.sqrt(flare)+.228*Math.sin(3.731*v)]
 }))
 bar(brass,[-4.236,y,z],[-2.128,y,z],.0133,m.gold)
 for(const x of [-4.001,-3.19,-2.264]){
    edge(0x583a2d,x,y,-6.481,.078,.117,.026,m.coal)
    bar(brass,[x,y,-6.491],[x,y,z+.023],.014,m.gold)
    for(const s of [-1,1])orb(0xedab64,x,y+.038*s,-6.463,.008,.008,.004,m.gold)
    orb(h.or,x,y,z,.023,.023,.023,m.gold)
 }
 for(const x of [-4.247,-2.117])orb(h.or,x,y,z,.026,.028,.028,m.gold)
 for(const [i,[x,H,Z,r,d,yaw,a]] of hanging.entries())k.assembly(tagProp('rack',x,H,Z),()=>{
    const q=new T.Quaternion().setFromEuler(new T.Euler(-.048,yaw,a,'YXZ'))
    const axis=q.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),half))
    const point=(u,v,w)=>new T.Vector3(u,v,w).applyQuaternion(q).add(new T.Vector3(x,H,Z))
    const tone=[0xa74935,0xb74437,0xa5402c,0xb64c36,0xb65637,0x953e32,0xbb593f][i]
    put(shell,tone,x,H,Z,r,d,r,bronze,axis)
    put(inside,0xbfb8a9,x,H,Z,r,d,r,m.inox,axis)
    for(const [rad,hue,u] of [[1.011,0xffbd83,-.501],[.984,0x9d5032,-.399],
         [.976,0xe38b56,.218],[.887,0xffb580,.459],[.663,0xbb6542,.481]]){
       ring(hue,...point(0,0,u*d).toArray(),r*rad,r*rad,m.lowCopper,q,0)
    }
    // Wrought iron grip. Both pivots and the S-shaped hook meet the rod.
    const at=point(0,r*.963,-d*.153)
    const cap=point(0,r+.027,-d*.087)
    const hook=new T.Vector3(x-a*.29,y-.059,z+.013)
    const start=hook.clone().add(new T.Vector3(0,-.023,0))
    const delta=start.clone().sub(cap)
    const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize())
    rot.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw))
    put(handle,iron,...cap.toArray(),.014,delta.length(),.014,m.coal,rot)
    bar(iron,at.toArray(),cap.toArray(),.015,m.coal)
    orb(iron,...at.toArray(),.033,.011,.028,m.coal,q)
    ring(iron,...hook.toArray(),.022,.029,m.coal,[0,yaw*.381,0],2)
    ring(shade,...hook.toArray(),.021,.026,m.gold,[0,yaw*.381,0],1)
    curve([[0,-.026,-.022],[0,.009,-.018],[0,.018,-.002],[0,.013,.015],[0,-.013,.019],
       [0,-.033,-.003],[0,-.053,-.009],[0,-.068,.008],[0,-.056,.027],[0,-.043,.023]],
       .0043,brass,hook.x,y,z,m.gold,1,undefined,25)
    for(const t of [-1,1]){
       orb(0xe7a15d,...point(.019*t,.995*r,-.167*d).toArray(),.0059,.0054,.0061,m.gold,q)
       orb(0xcd995c,...point(.019*t,.932*r,-.167*d).toArray(),.0065,.0067,.0065,m.gold,q)
    }
 })
}

// Riveted, tin-lined stockpot. The stepped underside rests on six
// enamelled supports above the blue flame, separate from the pot skin.
export function soupRange(k){
 const {bar,edge,put,shaped,drum,ring,orb,bowl,curve,sparkle,m}=k
 return (x,y,z,r,h)=>{
    const Y=y+bouillon.grate
    const iron=0x2b2732
    shaped([[0,0],[.126,0],[.135,.003],[.137,.013],[.135,.022],[.132,.025],[0,.025]],iron,x,y,z,1,1,m.enamel,null,56)
    drum(0x15141a,x,y+.028,z,.126,.012,m.coal)
    ring(0xb68549,x,y+.031,z,.116,.116,m.gold,undefined,1)
    ring(0xa47949,x,y+.017,z,.137,.137,m.gold,undefined,0)
    for(let i=0;i<6;i++){
       const a=1.04719755*i,X=x+.103*Math.sin(a),Z=z+.103*Math.cos(a)
       edge(0x19171a,X,Y-.0145,Z,.015,.029,.067,m.coal,[0,a,0])
    }
    const glaze=lathe([[0,0],[.835,0],[.897,.004],[.934,.008],[.962,.023],[.981,.044],[.986,.092],
       [.99,.188],[.992,.718],[.996,.947],[1,.974],[1.017,.981],[1.029,.985],[1.03,.992],[1.017,.999],[.995,1],[.976,.997]],72)
    put(glaze,0xc96043,x,Y,z,r,h,r,m.copper)
    shaped([[.976,.997],[.969,.989],[.974,.961],[.969,.061],[.897,.034],[0,.034]],0xceb39a,x,Y,z,r,h,m.inox,null,72)
    ring(0xffb28b,x,Y+h-.002,z,r*1.019,r*1.019,m.lowCopper,undefined,0)
    ring(0xbb6741,x,Y+h-.011,z,r,r,m.copper,undefined,0)
    for(const s of [-1,1]){
       curve([[.111*s,-.017,-.047],[.142*s,-.006,-.047],[.168*s,.015,-.043],[.178*s,.021,-.032],[.179*s,.021,.023],
          [.172*s,.018,.042],[.153*s,.008,.048],[.117*s,-.013,.047]],.0087,0x8a6949,x,Y+h-.075,z,m.gold,1,null,31)
       for(const a of [-1,1]){
          const X=x+s*r*.921,Z=z+a*.047
          orb(0x72442e,X,Y+h-.089,Z,.0083,.0253,.0142,m.gold,[0,-a*s*.351,0])
          for(const q of [-1,1])bar(0xe5a764,[X-.013*s,Y+h-.088+.014*q,Z],[X+.009*s,Y+h-.088+.014*q,Z],.0051,m.gold)
       }
    }
    // The liquid is simulated separately with the other open pans.
    sparkle(x,y+.044,z+.123,.34,.221,0x4b72ff)
 }
}

