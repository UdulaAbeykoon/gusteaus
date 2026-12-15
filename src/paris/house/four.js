import * as T from 'three'
import {random} from '../map.js'
import {fireplace} from './layout.js'
import {grid,tau,half,mesh} from './workshop.js'

const beige=[0xdec3a1,0xcfa98a,0xe1b994,0xeac398,0xd6b18f]
const russet=[0x73321c,0x622416,0x58241a,0x763020,0x843a20,0x59241a]
function voussoir(i){
 const step=Math.PI/23
 const a=step*i+.0015,b=step*(i+1)-.0015
 return mesh('voussoir'+i,()=>{
    const shape=new T.Shape()
    for(let j=0;j<=4;j++){
       const q=a+(b-a)*j/4
       shape[j?'lineTo':'moveTo'](1.173*Math.cos(q),.488*Math.sin(q))
    }
    for(let j=4;j>=0;j--){
       const q=a+(b-a)*j/4
       shape.lineTo(1.375*Math.cos(q),.712*Math.sin(q))
    }
    shape.closePath()
    const g=new T.ExtrudeGeometry(shape,{bevelThickness:.004,bevelSize:.002,bevelSegments:2,depth:i===11?.303:.221})
    return g
 })
}
function refractory(m,noise){
 const clay=new T.MeshStandardMaterial({metalness:.03,roughness:.871})
 clay.customProgramCacheKey=()=>'fire-brick'
 clay.onBeforeCompile=sh=>{
   sh.uniforms.soot={value:noise}
   sh.fragmentShader='uniform highp sampler3D soot;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 broad=texture(soot,place*vec3(.118,.146,.101)).rgb;
      vec3 grit=texture(soot,place*2.01).rgb;
      vec3 pore=texture(soot,place*10.63).rgb;
      float stain=smoothstep(1.261,2.37,place.y+.229*broad.r+.187*broad.g+.064*grit.b);
      float surface=.427+.463*grit.g+.419*pore.b+.613*broad.g;
      float edge=smoothstep(.24,.725,abs(wN.x)+abs(wN.z));
      outgoingLight*=mix(.421,.17,stain)*surface*mix(1.,.537,smoothstep(.69,.841,grit.g*.52+pore.r*.591));
      outgoingLight*=vec3(.711,.679,.473)*mix(.547,1.,edge);
      #include <opaque_fragment>`)
 }
 return m.light(clay)
}
export function ovenStone(k,noise){
 const wall=refractory(k.m,noise)
 const {z,d,sill}=fireplace
 const {put,edge,box,m,arc,drum,bar,orb}=k
 const rng=random(5329)
 edge(0xffdcb4,7.072,4.94/2,z,.908,4.94,d,m.marble)
 for(const s of [-1,1]){
    edge(0xe8cfaf,6.594,1.221,z+s*1.479,.467,2.483,.59,m.marble)
    for(let j=0;j<8;j++){
       const y=.81+j*.227
       if(j<4)edge(beige[(j+3)%5],6.327,y,z+s*1.406,.216,.224,.478,m.marble)
       else edge(beige[(j+1)%5],6.362,y,z+s*1.562,.149,.224,.238,m.marble)
    }
    for(let j=0;j<3;j++)edge(0x9b6a53,6.281,1.521+j*.037,z+s*1.387,.202,.033,.482,m.marble)
 }
 // Refractory brick. Alternate clipped courses and make the soot
 // progressively heavier towards the throat above the ironwork.
 edge(0x1f1210,6.557,1.434,z,.235,1.329,2.437,wall)
 for(let j=0;j<13;j++){
    const y=.943+.106*j
    for(let i=0;i<11;i++){
       const l=Math.max(-1.166,(i-5.5)*.244+(j%2)*.122)
       const r=Math.min(1.166,(i-4.5)*.244+(j%2)*.122)
       if(r-l<.024)continue
       const tint=new T.Color(russet[Math.floor(rng()*6)]).multiplyScalar(.527+.186*rng()-.036*j)
       edge(tint,6.454,y,z+(l+r)*.5,.088,.099,r-l-.005,wall)
    }
    for(const s of [-1,1])for(let j=0;j<2;j++)
       edge(russet[(rng()*6)|0],6.222+.121*j,y,z+s*1.186,.117,.102,.091,wall)
 }
 for(let i=0;i<23;i++)put(voussoir(i),i===11?0xecca9b:beige[(7*i+3)%5],6.398,1.582,z,1,1,1,m.marble,[0,-half,0])
 arc(6.222,1.582,z,1.157,.471,.026,0x513226,m.coal,true)
 arc(6.174,1.582,z,1.372,.723,.032,0xbe7e49,m.marble,true)
 edge(0x292127,6.462,.401,z,.621,.801,d-.276,m.coal)
 edge(0x271a18,6.378,.781,z,.726,.11,d-.362,m.coal)
 const front=sill.x-sill.w*.5
 const limestone=0xe1bea0
 edge(limestone,sill.x,sill.top-.045,z,sill.w,.09,d-.046,m.marble)
 edge(0x85503a,front+.039,.754,z,.082,.054,d-.074,m.marble)
 bar(0xc5935c,[front,.809,z-1.765],[front,.809,z+1.765],.0068,m.gold)
 for(let s of [-1,1])for(const j of [0,1]){
    const Z=z+s*(j?1.533:.514)
    edge(limestone,6.037,.373,Z,.364,.746,.232,m.marble)
    edge(0xb89877,6.014,.691,Z,.435,.083,.328,m.marble)
    edge(0x8b6453,6.001,.079,Z,.407,.147,.311,m.marble)
    edge(0x432727,6.088,.079,z+s*.992,.424,.104,.637,m.cherry)
 }
 // Split ash billets in the three recessed cubbies under the mantel.
 for(let j=-1;j<=1;j++){
    for(let i=0;i<4;i++)for(let a=0;a<5;a++){
       const r=.061+.013*rng(),Z=z+j*1.015+(a-2)*.147+(i%2?.011:-.008)
       const X=5.913+rng()*.117,Y=.192+.129*i+.014*rng()
       const rx=(rng()-.5)*.104,ry=(rng()-.5)*.138
       const aim=new T.Vector3(1,rx,ry).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),aim)
       const offset=t=>[X+aim.x*t,Y+aim.y*t,Z+aim.z*t]
       put('pipe',0x764122,...offset(.192),r,.385,r*.941,m.cherry,q)
       put('pipe',i%2?0xf1b577:0xc58559,...offset(0),r*.853,.002,r*.78,m.wood,q)
       put('pipe',0x976340,...offset(-.0012),r*.644,.002,r*.564,m.wood,q)
    }
    edge(0x6c442f,6.043,.096,z+j*1.015,.389,.093,.756,m.cherry)
    bar(0x362219,[5.893,.229,z+j*1.015-.447],[5.893,.229,z+j*1.015+.447],.011,m.coal)
 }
 for(const y of [2.396,2.461])edge(0xc9966b,6.658,y,z,1.078,.049,d+.038,m.marble)
 edge(0xf5d3a2,6.744,2.541,z,1.198,.169,d+.166,m.marble)
 for(let j=-11;j<=11;j++){
    const Z=z+j*.153
    edge(0xad866a,6.246,2.365,Z,.174,.151,.084,m.marble)
    orb(0xc3a268,6.155,2.366,Z,.007,.009,.009,m.gold)
 }
}

function logMaterial(m,noise){
 const mat=new T.MeshStandardMaterial({metalness:.071,roughness:.846,vertexColors:true})
 mat.customProgramCacheKey=()=>'heartwood'
 mat.onBeforeCompile=sh=>{
   sh.uniforms.grain={value:noise}
   sh.fragmentShader='uniform highp sampler3D grain;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 bark=texture(grain,place*vec3(3.64,4.116,.857)).rgb;
     vec3 grain2=texture(grain,place*vec3(6.532,8.471,2.787)).rgb;
     vec3 charcoal=texture(grain,place*vec3(.421,.574,.636)+bark.g*.009).rgb;
     float core=clamp(vColor.g*.84+.437*charcoal.b-.081,0.,1.);
     float line=abs(charcoal.r-.484+bark.b*.069);
     float split=(1.-smoothstep(.003,.052,line))*.926;
     float hot=smoothstep(.301,.937,core+.387*(bark.x-.473)+.251*(grain2.z-.518)+split*.361);
     float glow=.698+.141*sin(27.*place.z+4.84*serviceTime)+.116*cos(place.y*51.+7.9*serviceTime);
     vec3 fuel=mix(vec3(2.736,.152,.007),vec3(7.981,1.271,.037),smoothstep(.41,.934,hot));
     vec3 ash=vec3(.092,.067,.057)*smoothstep(.365,.902,charcoal.r*.564+grain2.r*.44);
     outgoingLight=outgoingLight*vec3(.159,.124,.109)*bark.b+ash+glow*hot*fuel;
     #include <opaque_fragment>`)
 }
 return m.light(mat)
}
function charred(){
 return mesh('heartwood',()=>{
    const rng=random(7891),g=grid(24,67,(u,v)=>{
       const a=tau*u
       const r=.86+.09*Math.cos(5*a+1.27*v)+.038*Math.sin(9*a+12*v)+.046*rng()
       return [r*Math.cos(a),r*Math.sin(a)+v*v*.321,v-.5]
    })
    const color=[]
    for(let j=0;j<=67;j++)for(let i=0;i<=24;i++){
       const u=i%24,a=u*tau/24
       const joint=Math.sin(a*8+.4*Math.sin(j*.258))
       const end=Math.cos(j*.849+1.7*Math.sin(a*3))
       const coal=joint>.72||end>.875||rng()>.947
       const h=(coal?.156+.732*rng():.04*rng())*(.61+.24*Math.sin(j*.172)+.27*Math.cos(a*3))
       color.push(.474,h,.128)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    return g
 })
}
export function embers(k,noise){
 const {m,put,bar,box,lump,drum,orb}=k
 const {z}=fireplace
 const wood=logMaterial(m,noise),rng=random(461742)
 box(0x180f0c,6.177,.889,z,.42,.041,2.136,m.coal)
 for(let j=0;j<261;j++){
    const u=rng(),w=rng(),Z=z+(rng()-.5)*2.106,R=.012+.022*rng()
    const hot=rng()<.311&&u>.061
    lump(hot?0xcd4308:rng()<.37?0x653332:0x1f1111,5.996+u*.306,.91+w*.033,Z,R,.86*R,.81*R,hot?m.fire:m.coal,[w,3*u,rng()])
 }
 const log=charred()
 for(let j=0;j<4;j++){
    for(let i=0;i<2;i++){
       const z0=z+(j-1.5)*.5
       put(log,0xffffff,6.059+.104*i,.972+.067*i,z0,.065,.051,.481,wood,[.15*Math.sin(j*4.7+i),.103*Math.sin(j*1.641+i),-.891+j*1.78])
    }
 }
 // Scalloped cast-iron cheek plates, guard rails and rivets.
 for(let j=-6;j<=6;j++){
    const Z=z+j*.168,x=5.961
    bar(0x402e2c,[x,.855,Z],[x+.019,1.073,Z],.0125,m.coal)
    drum(0x312429,x+.019,1.076,Z,.015,.029,m.coal)
    orb(0x422529,x+.019,1.091,Z,.014,.012,.014,m.coal)
    bar(0x30211d,[x,.921,Z],[6.411,.921,Z],.0153,m.coal)
    for(const y of [.931,1.043])orb(0x99552b,x-.018,y,Z,.005,.006,.006,m.gold)
 }
 for(const y of [.931,1.043])bar(0x281b17,[5.957,y,z-1.044],[5.957,y,z+1.044],.015,m.coal)
}
