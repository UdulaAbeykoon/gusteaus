import * as T from 'three'
import {ease,mix} from '../../run.js'
import {foldSleeves,chinUp} from './disapproval.js'
import {chiveHand} from '../cuisine/chives.js'
import {manchon} from './grip.js'
import {maple,trivet,warmer,chives} from './mise.js'
import {base,chefs} from './layout.js'
import {random} from '../map.js'
import {half,tau,lathe} from './workshop.js'
const y=warmer.h+maple.h,station=chefs.commis
const {x:X,z:Z,angle:cut}=chives

function mapleMaterial(m){
 const mat=new T.MeshStandardMaterial({roughness:.474,map:m.wood.map,normalMap:m.wood.normalMap,normalScale:new T.Vector2(.165,.165)})
 mat.customProgramCacheKey=()=>'planche-4'
 mat.onBeforeCompile=s=>{
   // Preserve the actual length of the grain on every stave and on
   // the rolled edges. The oil concentrates around the knife position.
   s.vertexShader='varying vec3 vBlock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec4 blockLocal=vec4(position,1.);
      #ifdef USE_INSTANCING
         blockLocal=instanceMatrix*blockLocal;
      #endif
      vBlock=blockLocal.xyz;
   `)
   s.fragmentShader='varying vec3 vBlock;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      bool large=vBlock.x> -4.518;
      vec2 local=vBlock.zx-(large?vec2(-6.057,-4.062):vec2(-5.898,-4.729));
      vec2 side=(large?vec2(.2605,.444):vec2(.109,.1945))-abs(local);
      float edge=smoothstep(.001,.019,min(side.x,side.y));
      float width=large?.098:.072;
      float t=(local.x+.153)/width;
      float index=floor(t);
      float randomBoard=fract(148.32*sin(index*2.306+.349));
      vec2 grain=vec2(local.x*.614,local.y*.753)+vec2(.69,.34)+randomBoard*vec2(.133,.51);
      vec2 rate=local*vec2(.614,.753);
      vec3 timber=textureGrad(map,grain,dFdx(rate),dFdy(rate)).rgb;
      // Minute depressions at the glue lines and the darker edge of the
      // original billet, interrupted by two cross-grain breadboard ends.
      float joint=abs(fract(t+.5)-.5)*width,stepSize=fwidth(local.x);
      float soft=1.-smoothstep(0.,.0094+stepSize,joint);
      float join=1.-smoothstep(.0003,.0022+stepSize,joint);
      float endStave=1.-smoothstep(.022,.036,abs(side.y-.026));
      float seam=(.247*soft+.307*join)*(1.-.912*endStave);
      float arch=sin(1.77*grain.y+5.87*randomBoard);
      vec2 slow=vec2(local.x*1.316+.129*arch,local.y*.73)+.415;
      vec3 honey=texture2D(map,slow,2.27).rgb;
      vec2 center=local-vec2(.121,.118);
      float oil=exp(-33.*dot(center,center))*(.714+1.828*honey.g);
      vec3 colour=vec3(1.211,.765,.56)*(.215+.852*timber+1.288*honey);
      colour*=.872+.195*randomBoard+.064*arch;
      diffuseColor.rgb*=colour*(1.-seam)*(.869+.131*edge);
      diffuseColor.rgb*=1.-vec3(.152,.247,.302)*oil;
      // Fine scoring follows the grain. Fade the subpixel marks rather
      // than turning them into black lines in a long view.
      vec2 panel=local;
      float wear=exp(-dot(panel,panel)*19.);
      for(int i=0;i<4;i++){
        float a=.29*float(i)-.36;
        vec2 p=vec2(cos(a)*panel.x+sin(a)*panel.y,-sin(a)*panel.x+cos(a)*panel.y);
        float s=(p.y+float(i)*.14)*164.;
        float hash=fract(sin(floor(s)*75.792)*2451.);
        float w=fwidth(s);
        float cut=1.-smoothstep(.011,.039+w,abs(fract(s)-.094-.728*hash));
        float len=1.-smoothstep(.013,.086,abs(p.x-.146*(hash-.5)));
        diffuseColor.rgb*=1.-.262*len*wear*cut*(1.-smoothstep(.018,.31,w));
      }
   `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(.552-.218*oil+.051*seam-.017*arch+.063*timber.g,.302,.691);`)
 }
 return m.light(mat,'cutting')
}
function carrotDisc(m){
 const g=lathe([[0,-.5],[.63,-.5],[.963,-.5],[.99,-.477],[1,-.406],[.997,.273],[.978,.463],[.951,.489],[.924,.5],[.647,.5],[0,.5]],40).clone()
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(x,z)
    const r=1+.022*Math.sin(5*a)+.011*Math.cos(9*a+.319)+.019*Math.cos(a*3-.684)+.017*y
    p.setXYZ(i,x*r,y+.037*x,z*r*.974)
 }
 g.computeVertexNormals()
 const mat=new T.MeshStandardMaterial({roughness:.358})
 mat.customProgramCacheKey=()=>'carotte'
 mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vCarotte;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vCarotte=position;`)
    s.fragmentShader='varying vec3 vCarotte;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    vec2 p=vCarotte.xz+vec2(.057,-.014);
    float a=atan(p.x,p.y);
    float r=length(p)*(.992+.046*sin(a*6.)+.073*cos(a*3.)+.024*cos(a*15.));
    float pith=1.-smoothstep(.361,.446,r);
    float ring=1.-smoothstep(.418,.545,r);
    float vein=cos(a*43.+6.*r)*.071+cos(a*21.-3.*r)*.085;
    vec3 pulp=vec3(1.132,.943,.826)*(1.+vein*ring);
    pulp+=vec3(.15,.697,.102)*(ring-.512*pith);
    pulp+=vec3(.041,.179,.031)*sin(r*39.+r*sin(a*13.));
    diffuseColor.rgb*=mix(vec3(.812,.813,.55),pulp,smoothstep(.452,.49,abs(vCarotte.y-.037*vCarotte.x)));
    `)
 }
 return [g,m.light(mat)]
}
export function butcherBlock(k){
 const {box,put,drum,edge,shade,orb,bar,ring,lump,m}=k
 const {x,z,w,d,h}=maple,rng=random(6998)
 const wood=mapleMaterial(m)
 // A low side board holds the pan and wedge to the right of the working
 // aisle. Its end grain is visible at eye height from the steel surface.
 edge(0x99532f,trivet.x,warmer.h+.005,trivet.z,trivet.w-.017,.009,trivet.d-.013,m.wood)
 edge(0xffc696,trivet.x,warmer.h+.019,trivet.z,trivet.d,.026,trivet.w,wood,[0,half,0])
 for(const s of [-1,1])edge(0x965129,trivet.x+.177*s,warmer.h+.019,trivet.z,.0027,.0262,trivet.d*.974,m.wood)
 shade(x,warmer.h,z,w*1.437,d*1.571,true)
 edge(0xb26933,x,warmer.h+.005,z,w-.029,.009,d-.025,m.wood)
 edge(0xffdeaf,x,y-.012,z,d,.024,w,wood,[0,half,0])
 for(const s of [-1,1]){
    edge(0xefbc8b,x+s*(w*.5-.026),y-.0119,z,.026,.0241,d*.986,wood)
    edge(0x8a5229,x+s*(w*.5-.048),y-.0119,z,.0032,.0242,d*.961,m.wood)
    for(let i=-1;i<=1;i++)drum(0xf3b374,x+s*(w*.5-.026),y+.00023,z+i*.193,.0057,.00043,m.wood)
 }
 // A small bunch of chives under the palm, with a pile of curled cut ends.
 const green=[0x4a7422,0x3b6724,0x6a7f1a,0x578f3a,0x24551e,0x6a912a]
 shade(X-.077,y,Z,.409,.186)
 for(let i=0;i<38;i++){
   const s=rng(),a=2.4*i,r=Math.sqrt(s)*.023
   const z0=Z+Math.cos(a)*r
   const Y=y+.022+Math.sin(a)*r*.836
   bar(green[i%6],[X-.203+.025*rng(),Y,z0+.097+(rng()-.5)*.017],[X-.009,Y,z0],.0026,m.silk)
 }
 for(let i=0;i<374;i++){
    const a=2.4*i,r=.058*Math.sqrt(rng())**1.447
    const u=X+.077+Math.sin(a)*r,v=Z-.056+Math.cos(a)*r*.874
    const dy=Math.max(.001,.047-r*.627)*rng()+.002
    const R=.0021+.0016*rng(),H=.004+.005*rng(),turn=[1.347*rng(),2.83*a,1.518*rng()]
    const vertical=Math.abs(new T.Vector3(0,1,0).applyEuler(new T.Euler(...turn)).y)
    const bottom=H*vertical*.5+R*Math.sqrt(1-vertical*vertical)
    drum(green[i%6],u,y+Math.max(dy,bottom-.000027),v,R,H,m.silk,turn)
 }
 shade(X+.077,y,Z-.056,.188,.146)
 for(let j=0;j<124;j++){
    const a=j*2.4,r=.042+.114*rng()
    const u=(j%2?-4.241:-3.837)+.684*r*Math.sin(a),v=(j%2?-6.198:-6.135)+r*Math.cos(a)
    const h=.00052+.00089*rng()
    if(j%3===2)lump([0x724937,0xe4ce9c,0x93623e,0xcb6334,0x608a32][j%5],u,y+h*.541,v,h*.921,h*.824,h*1.473,m.silk,[rng()*2,a,0])
 }
 const [disc,carrot]=carrotDisc(m)
 const position=disc.attributes.position
 let before=null
 for(let j=0;j<8;j++){
    const v=-6.244+.009*Math.sin(.712*j)+rng()*.003
    const r=.0181-.00038*j,h=.008+.004*rng(),a=half-.147-j*.188+(.026-rng()*.052)
    const q=new T.Quaternion().setFromEuler(new T.Euler(.038,.113+rng()*.143,a,'YZX'))
    const points=[]
    let bottom=Infinity
    for(let k=0;k<position.count;k++){
       const p=new T.Vector3().fromBufferAttribute(position,k)
       p.set(p.x*r,p.y*h,p.z*r).applyQuaternion(q)
       bottom=Math.min(bottom,p.y);points.push(p)
    }
    // Set the lowest point on the wood. Advance each leaning round to
    // the supporting plane of the previous cut, along their common axis.
    const axis=new T.Vector3(0,-1,0).applyQuaternion(q)
    for(const p of points){p.y-=bottom;p.z+=v}
    let u=-3.886
    if(before){
       u=Infinity
       for(const dir of [axis,before.axis,new T.Vector3(1,0,0)]){
          let high=-Infinity,low=Infinity
          for(const p of before.points)high=Math.max(high,p.dot(dir))
          for(const p of points)low=Math.min(low,p.dot(dir))
          u=Math.min(u,(high+.00018-low)/dir.x)
       }
    }
    for(const p of points)p.x+=u
    before={points,axis}
    put(disc,0xfb8022,u,y-bottom-.000008,v,r,h,r,carrot,q)
    shade(u,y,v,.052,.049)
 }
 // End-on brass inspection disc and a narrow, lowered hanging ring.
 ring(0xc38742,x+w*.5+.012,y-h*.517,z,.019,.019,m.gold,[half,0,0],2)
}

export function herbTool(k){
 const {box,edge,drum,put,m}=k
 const contour=[[.096,.001],[.079,.021],[.04,.038],[-.082,.05],[-.089,.006],[-.029,.002]]
 const silhouette=new T.Shape(contour.map(q=>new T.Vector2(...q)))
 const blade=new T.ExtrudeGeometry(silhouette,{depth:.0019,bevelEnabled:true,bevelSize:.0009,bevelThickness:.00042,bevelSegments:2})
 blade.translate(0,0,-.00095)
 put(blade,0xad958e,0,0,0,1,1,1,m.inox,[0,-half,0])
 edge(0xa69885,0,.041,-.092,.021,.026,.021,m.inox)
 edge(0x6c3e23,0,.042,-.154,.026,.029,.114,m.cherry,[.051,0,0])
 box(0xc2ada3,0,.057,-.154,.0033,.0009,.112,m.inox)
 for(let i=0;i<3;i++)drum(0xd1b58a,0,.043,-.122-i*.035,.0038,.0265,m.gold,[0,0,half])
}
const V=(x,y,z)=>new T.Vector3(x,y,z)
const sat=t=>Math.max(0,Math.min(1,t))
export function herbMotion(parent,actor,tool,t,{hold=0,look=0,turn=0,nod=0,elbow=0}={},bunch,censure){
 if(censure)hold=Math.max(hold,censure.calm)
 const response=bunch?.motion
 if(response)hold=Math.max(hold,response.peep)
 const {x,z}=station
 parent.rotation.y=0
 const time=t+1.482
 const active=sat((Math.cos(time*1.631)+.974)*3)
 const beat=14.49*time+.411*Math.sin(5.732*time)
 const h=.5+.5*Math.sin(beat),u=.5+.5*Math.cos(beat)
 const sway=.028*Math.sin(time*1.631)+.009*Math.sin(beat)
 const glance=1-active
 const liftOff=ease(0,.659,hold),clear=ease(.343,.99,hold)
 const stop=1-liftOff
 let body=mix(.209+h*.019,.117+.009*Math.sin(2.159*t),clear)
 let yaw=mix(.047+.372*glance+.034*Math.cos(1.343*t),turn*.794,look)
 let pitch=mix(.342-.227*glance,nod*.821-.078,look)
 if(response){
    const {peep,lean,shock,lurch,shake,chew,bracing}=response
    body+=.087*peep+.119*lean-.098*shock+.114*lurch
    yaw=mix(yaw,.48+.082*lean+.104*shake+.11*chew,peep)
    pitch=mix(pitch,.359+.069*lean-.309*shock+.052*lurch-.122*bracing,peep)
 }
 const cross=censure&&chinUp(censure,body,yaw,pitch,turn,look,nod)
 actor.lean(cross?.body??body,.057+sway*stop+.103*look*turn+(cross?.twist||0),.016-.014*u*stop+(cross?.roll||0),
   cross?.pitch??pitch,cross?.yaw??yaw,.036+.01*Math.cos(beat*.5)-.088*look+(cross?.cant||0))
 // Keep the forward tip fixed as the heel rises. Solve contact anchors
 // in counter space and rotate the entire station back towards the wall.
 const settle=Math.max(censure?.set||0,response?ease(.194,.607,bunch.age)*(1-ease(.023,.388,bunch.release)):0)
 const angle=mix((.019+.044*h*h)*active+.048*glance,-.062-.065*clear+.008*Math.sin(time*3.469),liftOff)
 const slide=(.01*(u-.5)+.021*glance)*stop+.169*clear-.048*liftOff*(1-clear)
 const lift=.00041+(.093*h*h+.026*glance)*stop+liftOff*(.134+.048*clear+.005*Math.sin(t*3.47))
 tool.rotation.set(mix(angle,.029,settle),mix(cut+sway*stop+.251*clear,-.437,settle),mix(.021+.119*clear,-.04,settle),'YXZ')
 const toe=V(0,0,.086).applyQuaternion(tool.quaternion)
 tool.position.set(x-X-.003*Math.sin(time)*stop-.044*clear,y+lift-toe.y,z-Z+.161-slide-toe.z)
 // While distracted, rest the utensil on the clear corner of the block.
 if(settle)tool.position.lerp(V(x+3.69,y+.00066-toe.y,z+5.982),settle)
 const heel=V(0,.042,-.151).applyQuaternion(tool.quaternion).add(tool.position).add(V(x,base,z))
 const left=V(2*x-X+.103+.012*sway+.008*clear,y+.037+.005*h+.003*glance+base+.045*ease(.331,.882,hold)+.042*clear,2*z-Z-.016-.017*glance*stop-.058*clear)
 const forward=manchon.along.clone().applyQuaternion(tool.quaternion)
 const palm=manchon.normal.clone().applyQuaternion(tool.quaternion)
 const rightElbow=censure&&foldSleeves(censure,-1,heel,forward,palm)
 actor.right.shape(censure?.lower>.082?'relaxed':'grip')
 actor.right.reach(heel,forward,palm,.141,rightElbow)
 const fingers=V(-.442,-.34,1),normal=V(0,-1,-.111)
 if(response){
    const {contact,along,normal:inward}=chiveHand(response)
    const a=response.approach
    left.lerp(contact,a)
    fingers.lerp(along,a);normal.lerp(inward,a)
 }
 const free=Math.max(response?.recoil||0,elbow*(1-(response?.approach||0)))
 if(free){
    left.x+=.069*free;left.y+=.231*free;left.z-=.048*free
    fingers.lerp(V(-.573,.037,1),free)
    normal.lerp(V(-.251,-1,.196),free)
 }
 const leftElbow=censure&&foldSleeves(censure,1,left,fingers,normal)
 actor.left.reach(left,fingers,normal,.137,leftElbow)
 parent.rotation.y=Math.PI
}
