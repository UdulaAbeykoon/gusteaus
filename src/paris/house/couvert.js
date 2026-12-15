import * as T from 'three'
import {grid,lathe,mesh,tau,sweep} from './workshop.js'

// Each place setting has its own fold, turned stem, foot and rim. The cloth is
// pinched just above the brass ferrule, then opens along twelve creases.
function pleat(u,t){
 const a=(u-.5)*2.437,k=t*t*(3-2*t)
 const fold=Math.asin(Math.cos(tau*u*11.5))*2/Math.PI
 const r=.0198+.0922*t+.0035*Math.sin(11*a+.824)*t**3
 const amp=.0036+.0094*k
 return [Math.sin(a)*r*(.446+.554*k),
    .032+r*Math.cos(a)-.012*(1-k)-.006*Math.abs(Math.sin(a))*t,
    fold*amp-.022*t*t+.0056*Math.sin(1.43*a)*k]
}
const veil=mesh('nappe',()=>grid(92,9,pleat))
const picot=mesh('fold-piping',()=>sweep(Array.from({length:116},(_,i)=>pleat(i/115,.958)),.00092,118,5))
const gather=lathe([[0,.011],[.025,.009],[.037,.014],[.031,.022],[.014,.032],[.013,.045],[0,.05]],19)
const cuff=lathe([[.014,.022],[.025,.023],[.024,.026],[.021,.027],[.018,.036],[.02,.037],[.02,.04],[.014,.04]],18)
const cup=lathe([[0,0],[.643,0],[.911,.009],[.967,.014],[.943,.018],[.702,.022],[.307,.035],[.145,.051],[.086,.093],[.059,.207],[.062,.414],[.104,.469],[.181,.491],[.583,.549],[.826,.603],[.954,.657],[1,.728],[.981,.804],[.908,.914],[.85,.989],[.841,1],[.814,1],[.818,.982],[.941,.798],[.964,.721],[.912,.657],[.799,.609],[.567,.561],[.152,.511],[0,.506]],23)
const claret=lathe([[0,.519],[.184,.519],[.553,.563],[.79,.616],[.906,.661],[.948,.707],[.945,.729],[.891,.717],[0,.716]],28)
const collar=lathe([[.842,.981],[.848,.986],[.845,.992],[.829,.992]],28)
const leaf=mesh('flower',()=>grid(9,6,(u,t)=>{
   const phi=(u-.5)*1.73,r=.004+.016*t
   return [Math.sin(phi)*r,.029*t-.011*(u-.5)**2+.0023*Math.sin(3*phi)*t-.017,
       Math.cos(phi)*r-.004*t+.004*t**4]
}))
const shade=mesh('pleated-shade',()=>grid(144,5,(u,v)=>{
   const a=u*tau,crease=.833+.167*Math.pow(Math.abs(Math.sin(a*18)),.71)
   const r=(.122-.046*v)*(.58+.42*crease)
   return [r*Math.cos(a),.161*v-.003*(1-v)*Math.cos(a*36),r*Math.sin(a)]
}))
// Refraction is sampled from the room's filtered HDR cube. The resolved
// background remains visible through the glass, without a second scene draw.
export function crystal(m){
 const g=new T.MeshStandardMaterial({color:0xbdaf98,metalness:.185,roughness:.094,transparent:true,
   depthWrite:false,opacity:.164,envMapIntensity:1.121,side:T.DoubleSide})
 g.forceSinglePass=true
 g.customProgramCacheKey=()=>'cut-glass'
 g.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 eye=normalize(vViewPosition);
     float cosine=abs(dot(eye,normal));
     float fres=.043+.953*pow(1.-cosine,3.47);
     vec3 mirror=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
     vec3 other=inverseTransformDirection(refract(-eye,normal,.678),viewMatrix);
     vec3 surface=vec3(.81,.65,.493);
     vec3 transmission=vec3(.46,.31,.235);
     #ifdef ENVMAP_TYPE_CUBE_UV
       surface=textureCubeUV(envMap,mirror,.089).rgb;
       transmission=textureCubeUV(envMap,other,.18).rgb;
     #endif
     float strip=pow(max(0.,cos(mirror.x*12.07+mirror.z*5.27)),28.)*(1.-abs(mirror.y));
     outgoingLight=outgoingLight*.23+surface*(.423+1.167*fres)+transmission*.41;
     outgoingLight+=vec3(.71,.498,.29)*(.14+2.612*strip)*(.44+fres);
     diffuseColor.a=clamp(.109+.19*fres+.189*strip+.358*(1.-cosine),.113,.757);
     #include <opaque_fragment>`)
 }
 return m.light(g)
}
export function couvert(k){
 const {put,ring,orb,oval,shade:contact,m}=k
 const glass=crystal(m)
 const weave=new T.MeshStandardMaterial({color:0xffebda,side:T.DoubleSide,roughness:.894,
    bumpMap:m.linen.bumpMap,bumpScale:.00041})
 const paper=new T.MeshStandardMaterial({color:0xe7a289,emissive:0xff915b,emissiveIntensity:.81,roughness:.77,side:T.DoubleSide})
 paper.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 tex;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntex=uv;')
   s.fragmentShader='varying vec2 tex;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     float r=abs(2.*tex.y-1.);
     float pleat=.785+.206*cos(tex.x*6.28318*36.);
     totalEmissiveRadiance*=pleat*(.36+1.049*(1.-r*r));
     totalEmissiveRadiance+=vec3(.482,.227,.12)*pleat*pow(1.-r*r,5.);
     diffuseColor.rgb*=vec3(.93,.518,.664)*pleat;
     totalEmissiveRadiance*=1.-.68*smoothstep(.014,.022,abs(r-.914))*(1.-smoothstep(.026,.051,abs(r-.914)));
   `)
 }
 m.light(paper);m.light(weave)
 const cherry=m.light(new T.MeshStandardMaterial({color:0x801225,emissive:0x5a0713,emissiveIntensity:.314,metalness:.093,roughness:.173}))
 const floret=m.light(new T.MeshStandardMaterial({color:0xfad7c3,roughness:.758,side:T.DoubleSide}))
 return {
  lamp(x,y,z){put(shade,0xffffff,x,y,z,1,1,1,paper)},
  rose(x,y,z,j){
    const tint=[0xf0273b,0x961627,0xf9a089,0xa71836,0xffedd9][j%5]
    oval(tint,x,y,z,.009,.013,.009,floret)
    for(let t=0;t<10;t++){
      const a=2.39996*t+j*5.158,u=t/10,r=.69+u*.867
      put(leaf,tint,x,y-.004*u,z,r,1.109+.188*u,r,floret,[-.24*u,a,0,'YXZ'])
    }
  },
  linen([x,y,z],angle){
    const pose=[.017,angle-.027,0,'YXZ']
    put(gather,0xffebde,x,y,z,1,1,1,m.linen,pose)
    put(cuff,0xd99b4f,x,y,z,1,1,1,m.gold,pose)
    put(veil,0xfff4e6,x,y,z,1,1,1,weave,pose)
    put(picot,0xe9c38a,x,y,z,1,1,1,m.silk,pose)
    contact(x,y+.008,z,.155,.135,false,0x49241d)
  },
  stem([x,y,z],h,r,wine){
    put(cup,0xffffff,x,y,z,r,h,r,glass)
    put(collar,0xf4d5a8,x,y,z,r,h,r,m.jewel)
    ring(0xe1cdb2,x,y+.0027,z,.932*r,.932*r,m.jewel,undefined,0)
    contact(x,y,z,.117,.112,false,0xd0a179)
    if(wine)put(claret,0xffffff,x,y,z,r,h,r,cherry)
  }
 }
}
