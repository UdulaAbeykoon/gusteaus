import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grid} from './grid.js'

const pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const euler=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))

// Both the calyx and the fruit are traced on one meridian function. The stem
// sits down in the dimple. Broad shoulders flatten over the blossom end.
export function coeur(a,t){
 const q=cos(t),pole=Math.max(0,q),h=sin(t)
 const petals=cos(6*a+.32*sin(3*a)-.26*h)
 const r=h*(.989+.071*q+.021*cos(3*a+.332)+(.017+.053*pole**2)*petals+.008*sin(2*a+t))
 const y=.882*q-.238*pole**14+.048*Math.max(0,-q)**13
     +(.026*petals+.029*sin(3*a-.612))*h*pole**3+.017*h*sin(a+t)
 return V(r*cos(a),y,r*.991*sin(a))
}
export function citrus(a,t){
 const q=cos(t),pole=Math.abs(q)
 const n=sin(t)
 const rind=.98+.056*q+.018*cos(3*a-.243*q)+.012*cos(6*a+.216*t)
 const neck=.22*pole**19-.12*pole**8
 const r=n*rind*(1.-.64*pole**11+.68*pole**28)
 const u=q*(1.331+neck)+q**19*(q>0?.037:-.042)
 return V(u+.008*r*sin(3*a),r*.987*cos(a)+.031*sin(t*2),-r*sin(a))
}
function turn(shape,n=64,k=39){
 const geom=grid(n,k,(u,v)=>shape(u*tau,pi*v).toArray())
 // Pair the longitude seam, average the coincident pole normals.
 const a=geom.attributes.normal,b=V(),c=V()
 for(let j=0;j<=k;j++){
    const i=j*(n+1),end=i+n
    if(!j||j===k){
       b.set(0,0,0)
       for(let m=i;m<=end;m++)b.add(c.fromBufferAttribute(a,m))
       b.normalize()
       for(let m=i;m<=end;m++)a.setXYZ(m,b.x,b.y,b.z)
    }else{
       b.fromBufferAttribute(a,i).add(c.fromBufferAttribute(a,end)).normalize()
       a.setXYZ(i,b.x,b.y,b.z);a.setXYZ(end,b.x,b.y,b.z)
    }
 }
 return geom
}
export const coeurMesh=turn(coeur),citrusMesh=turn(citrus,48,48)
export function restHeight(geo,rotation){
 const up=V(0,1,0).applyQuaternion(rotation.clone().invert())
 const attr=geo.attributes.position,p=V()
 let bottom=1
 for(let j=0;j<attr.count;j++)bottom=Math.min(bottom,p.fromBufferAttribute(attr,j).dot(up))
 return -bottom-.0007
}
function vein(geo,color){
 const c=[]
 for(let i=0;i<geo.attributes.position.count;i++){
   const uv=geo.attributes.uv
   const pigment=color(uv.getX(i),uv.getY(i))
   c.push(pigment.r,pigment.g,pigment.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 return geo
}
const stem=new T.Color(0x85964a),shade=new T.Color(0x25361b),dry=new T.Color(0xa4a348)
const shell=[]
for(let j=0;j<6;j++){
 const bearing=(j+.069*sin(j*9.56))*tau/6
 const length=.785+.228*cos(j*9.37)
 const blade=grid(8,17,(u,v)=>{
    const s=u*2-1,w=(.161+.067*cos(j*2.31))*(.37+.711*sin(v*pi))*(1-v**4)
    const a=bearing+w*s+v*v*(.249*sin(j*7.156))+.034*sin(7.*v+j)
    const p=coeur(a,.021+v*length)
    p.y+=.006+.016*(1-Math.abs(s))+.056*(1-v)**4+
       (.018+.051*(1+sin(j*3.091)))*v**6+.022*v**2*(1+sin(j*7.42+u*3.1))
    return p.toArray()
 })
 vein(blade,(u,v)=>shade.clone().lerp(stem,.206+.417*v+.44*Math.exp(-Math.abs(u-.5)*18.))
      .multiplyScalar(.921+.118*cos(j*7.416)+.083*sin(31*v-6*Math.abs(u-.5))))
 shell.push(blade)
}
const stems=[V(0,.628,0),V(-.022,.775,.012),V(-.067,.899,.033),V(-.139,1.045,.021)]
const stalk=new T.CatmullRomCurve3(stems)
const stalkGeom=new T.TubeGeometry(stalk,11,.062,12,false)
for(let j=0;j<stalkGeom.attributes.position.count;j++){
 const attrs=stalkGeom.attributes,u=attrs.uv.getX(j),v=attrs.uv.getY(j)
 const p=V().fromBufferAttribute(attrs.position,j),c=stalk.getPointAt(u)
 p.sub(c).multiplyScalar((.71+1.51*(1-u)**4+.223*u**8)*(.977+.116*cos(v*tau*6))).add(c)
 attrs.position.setXYZ(j,p.x,p.y,p.z)
}
stalkGeom.computeVertexNormals()
shell.push(vein(stalkGeom,(u,v)=>shade.clone().lerp(dry,.434+.107*sin(tau*6*v)+.159*u)))
const calyx=mergeGeometries(shell)
const leafEnd=stems.at(-1)
const sphere=new T.SphereGeometry(1,10,7)
const between=(a,b,n)=>a.clone().lerp(b,n)
const on=(a,b,n,h,z=0)=>{
 const p=between(a,b,n);p.y+=h;p.z+=z;return p
}
function vine(k,material,points,radius){
 const spline=new T.CatmullRomCurve3(points,false,'centripetal')
 const shape=new T.TubeGeometry(spline,37,1,12,false)
 const p=shape.attributes.position,uv=shape.attributes.uv
 for(let j=0;j<p.count;j++){
    const s=uv.getX(j),t=uv.getY(j),C=spline.getPointAt(s)
    const r=radius*(1+.111*sin(t*tau*6))*(.839+.217*s+.294*Math.sin(s*8.43)**10)
    const P=V().fromBufferAttribute(p,j).sub(C).multiplyScalar(r).add(C)
    p.setXYZ(j,P.x,P.y,P.z)
 }
 shape.computeVertexNormals()
 const twig=vein(shape,(s,t)=>shade.clone().lerp(stem,.387+.133*cos(tau*6*t)+.074*sin(s*52.6)))
 k.put(twig,0xffffff,0,0,0,1,1,1,material)
}
// Blades are detached from the dry outer sleeve at the neck. A fluted
// meridian continues the seams between cloves into the papery stem.
function allium(a,t){
 const h=t/pi
 const lobe=sin(8*a+.343*sin(a*3.4)+h*.859)
 const clove=Math.pow(.5+.5*lobe,2.221)
 const body=Math.sin(t)**.819
 const lower=Math.max(0,-cos(t))
 const neck=Math.max(0,cos(t))**8
 const r=body*(.918+.151*(h-.5)-.159*clove+.02*sin(a*3+.67))+.132*neck+.016*sin(26*a+.9*h)*body
 const y=.638+.674*cos(t)+.532*neck+.053*body*lobe+.038*powTip(a)*neck+.082*lower**8
 return V(r*cos(a)-.179*neck,y,r*sin(a)+.058*neck)
}
const powTip=a=>sin(11*a)*.734+cos(7*a)*.581
const garlicShape=turn(allium,88,34)
const quart=turn((a,t)=>{
 const x=cos(t),c=sin(t),s=c*(.892-.477*x+.061*cos(3*a+.917))
 const r=.472*s
 return V(r*cos(a)-.082*x*x,x,.346*s*sin(a)+.294*x*x+.021*cos(a*2+.72)*c)
},45,27)
// Close the broken neck with an ochre cross section, leaving the outer
// ring frayed. The base touches the board through a pad of short roots.
function openRoot(k,skin,x,y,z,r){
 const q=euler(0,sin(55*x+111*z)*pi,0)
 const o=V(x,y+r*.033,z)
 const world=(u,t)=>allium(u,t).applyQuaternion(q).multiplyScalar(r).add(o)
 k.put(garlicShape,0xfff3de,o.x,o.y,o.z,r,r,r,skin,q)
 const p=V(-.179,1.832,.058).applyQuaternion(q).multiplyScalar(r).add(o)
 k.put(sphere,0xb37e4f,p.x,p.y,p.z,.132*r,.016*r,.131*r,k.m.silk,q)
 k.put(sphere,0xc09660,x,y+r*.091,z,r*.33,r*.091,r*.33,k.m.silk,q)
 for(let j=0;j<4;j++){
    const a=j*2.399+cos(33*z+x*49)
    const p=world(a,.63+.046*j),end=world(a,.057+.118*j)
    end.x+=r*.11*cos(a);end.z+=r*.11*sin(a)
    k.bar(0xf2cda1,p.toArray(),end.toArray(),r*.017,k.m.china)
 }
 k.shade(x,y,z,r*3.66)
}
function dew(k){
 const up=V(0,1,0)
 const material=new T.MeshStandardMaterial({roughness:.117,transparent:true,opacity:.47,depthWrite:false,envMapIntensity:1.21})
 material.customProgramCacheKey=()=>'bead'
 material.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 V=normalize(vViewPosition);
      float fresnel=pow(1.-max(0.,dot(V,normal)),2.);
      float glint=pow(max(0.,dot(normal,normalize(V+vec3(-.61,.77,.327)))),43.);
      float caustic=pow(max(0.,dot(normal,normalize(V-vec3(-.61,.77,.091)))),19.);
      outgoingLight=outgoingLight*.421+glint*vec3(3.483,3.024,2.576)+
        caustic*vec3(1.25,.841,.541)+fresnel*vec3(.403,.417,.482);
      diffuseColor.a=clamp(.37+.6*fresnel+.61*glint+.419*caustic,0.,1.);
      #include <opaque_fragment>
   `)
 }
 return (o,r,q)=>{
   let seed=Math.abs(Math.floor((o.x+o.z*2906.4)*1532.42))
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   const big=o.z>3&&o.x<1||o.z<-5.65
   const station=rand()*tau
   if(!big)return
   for(let j=0;j<47;j++){
      const a=station+(j<13?rand()*.88:rand()*tau),t=.591+rand()*1.419
      const p=coeur(a,t)
      const n=coeur(a+.0001,t).sub(p).cross(coeur(a,t+.0001).sub(p)).normalize().applyQuaternion(q)
      const rad=.00025+.00108*rand()**3
      p.applyQuaternion(q).multiplyScalar(r).add(o).addScaledVector(n,rad*.029)
      k.put(sphere,0xdc4030,p.x,p.y,p.z,rad,rad*(.49+.213*rand()),rad*(.91+.293*rand()),material,
        new T.Quaternion().setFromUnitVectors(up,n))
   }
 }
}
export function orchard(k,food,rng){
 const {put,shade:shadow,m}=k
 const green=m.light(new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.785,vertexColors:true}))
 const forks=[],moisture=dew(k),fruit=[]
 function reserve(x,y,z,r){
    if(Math.abs(y-.91)<.001)fruit.push([x,z,r])
 }
 function tomato(x,y,z,r,nested=false){
    reserve(x,y,z,r)
    const tint=[0xcd2213,0xf0391c,0xe63716,0xba2012][Math.floor(rng()*4)]
    const spin=rng()*tau
    const q=euler(.113*sin(spin*3.3),spin,.132*cos(2.713*spin))
    const o=V(x,y+r*restHeight(coeurMesh,q),z)
    const world=p=>p.clone().applyQuaternion(q).multiplyScalar(r).add(o)
    put(coeurMesh,tint,o.x,o.y,o.z,r,r,r,food.tomato,q)
    put(calyx,0xffffff,o.x,o.y,o.z,r,r,r,green,q)
    moisture(o,r,q)
    const end=world(leafEnd)
    put(sphere,0x8a8037,end.x,end.y,end.z,.059*r,.029*r,.058*r,m.silk,q)
    if(y>.909&&y<.911&&x>.27&&x<.41&&z>3.452&&z<3.63)forks.push(end)
    // Between tomatoes a flat contact shadow would slice the fruit below.
    if(!nested)shadow(x,y,z,r*4.17,r*4.17)
 }
 function lemon(x,y,z,r=.034){
    reserve(x,y,z,r*1.417)
    const phase=sin(196*x+77*z)
    const q=euler(-.033,.854+.52*phase,.053+.091*sin(17*x-29*z))
    const o=V(x,y+restHeight(citrusMesh,q)*r,z)
    const world=(u,t)=>citrus(u,t).applyQuaternion(q).multiplyScalar(r).add(o)
    put(citrusMesh,0xffc700,o.x,o.y,o.z,r,r,r,food.lemon,q)
    const p=world(0,pi)
    put(sphere,0x77501e,p.x,p.y,p.z,.061*r,.083*r,.078*r,m.wood,q)
    for(let j=0;j<5;j++){
       const a=j*tau/5,c=world(a,pi-.127)
       const rot=q.clone().multiply(euler(.011,a,.479))
       put(sphere,j%2?0x928234:0x6e6f30,c.x,c.y,c.z,.044*r,.113*r,.054*r,m.silk,rot)
    }
    shadow(x,y,z,r*4.87,r*4.19)
 }
 const connect=()=>{
    if(forks.length!==3)throw Error('The vine needs three stalks')
    const [a,b,c]=forks,hub=on(a,b,.616,.021,.013)
    const end=b.clone().add(V(.027,.009,-.014))
    vine(k,green,[a,on(a,hub,.179,.008),on(a,hub,.6,.004,.004),hub,on(hub,b,.731,.008,-.004),b,end],.00212)
    vine(k,green,[c,on(c,hub,.231,.011,.004),on(c,hub,.67,.006,-.007),hub],.00177)
    for(const p of [a,b,c,hub])put(sphere,0x596b2e,p.x,p.y,p.z,.00263,.00291,.00234,m.silk)
    put(sphere,0x968955,end.x,end.y,end.z,.0012,.00247,.0023,m.silk,[0,.531,0])
 }
 return {tomato,lemon,connect,fruit,clove(x,y,z,r){
    reserve(x,y,z,r)
    const q=euler(1.551,.51,-.226)
    k.put(quart,0xffedda,x,y+r*restHeight(quart,q),z,r,r,r,food.allium,q)
    k.shade(x,y,z,r*3.413)
 },garlic:(x,y,z,r=.029)=>{
    reserve(x,y,z,r)
    openRoot(k,food.allium,x,y,z,r)
 }}
}

// A peeled carrot is wider at its crown. Set it at the tangent of that
// taper. Each round and the remaining root share a concentric core.
const piece=(shape,N)=>{
 const g=new T.LatheGeometry(shape.map(([r,y])=>new T.Vector2(r,y)),N)
 const a=g.attributes.position
 for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
    const q=Math.atan2(z,x)
    const lobe=1+.026*sin(3*q+2*y)+.012*cos(7*q+5*y+.8)
    a.setXYZ(i,x*lobe,y,z*lobe)
 }
 g.computeVertexNormals()
 return g
}
const body=piece([[0,-.5],[.57,-.5],[.803,-.5],[.822,-.499],[.833,-.463],
   [.862,-.349],[.876,-.309],[.875,-.287],[.912,-.138],[.951,.037],
   [.959,.136],[.971,.186],[.979,.236],[1.003,.31],[1,.378],
   [.982,.418],[.942,.462],[.877,.483],[.71,.498],[.479,.487],[.272,.476],[0,.467]],43)
const leaflets=[],greens=new T.Color(0x4f7821),golden=new T.Color(0xb2b650)
for(let i=0;i<5;i++){
   const s=i%2?-1:1,base=V(.00072*i,.0008*sin(i*5.),-.004+.002*i)
   const bend=V(.036,.008+.012*sin(i*.9),.012*s)
   const tip=V(.077+.019*cos(i*4.91),.016+.018*cos(1.647*i)+.007*i,.033*sin(i*3.77))
   const sprig=new T.CatmullRomCurve3([base,bend,tip])
   const stem=new T.TubeGeometry(sprig,13,.0011+.00026*cos(6.4*i),6,false)
   leaflets.push(vein(stem,u=>greenColour(u,.5,.21)))
   for(let j=0;j<10;j++){
      const t=.334+j*.063,sign=(j%2?1:-1)
      const seed=sprig.getPoint(t)
      const reach=.019*(1.-.381*j/10)+.003*sin(j*7+i)
      const petal=grid(5,12,(u,v)=>{
          const side=(u-.5)*.0094*sin(v*pi)*(.773+.31*sin(v*4.43*pi))
          const f=V(.014*v+.013*v*v+side,.0067*sin(v*pi)-.007*v-(u-.5)**2*.006+.004*cos(i*17)*v,
                 sign*(v*reach-side))
          return f.add(seed).toArray()
      })
      leaflets.push(vein(petal,(u,v)=>greenColour(t,u,v)))
   }
}
function greenColour(t,u,v){
 return greens.clone().lerp(golden,(.764-.619*t)*(.161+.839*Math.exp(-Math.abs(u-.5)*24.)))
    .multiplyScalar(.537+t*.321+.363*v)
}
const carrotTop=mergeGeometries(leaflets)
export function racines(k,material){
 const greens=k.m.light(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.617}))
 const up=V(0,1,0),p=V()
 const fit=(shape,x,y,z,r,length,alpha,tilt,tint)=>{
    const q=euler(tilt,alpha,0),v=up.clone().applyQuaternion(q.clone().invert())
    const a=shape.attributes.position
    let b=1
    const size=V(r,length,r)
    for(let i=0;i<a.count;i++)b=Math.min(b,p.fromBufferAttribute(a,i).multiply(size).dot(v))
    const o=V(x,y-b-.000027,z)
    k.put(shape,tint,o.x,o.y,o.z,r,length,r,material,q)
    return o.add(V(0,.461*length,0).applyQuaternion(q))
 }
 function carrot(x,y,z,r,length,a,leaves=true){
    const P=fit(body,x,y,z,r,length,a,pi/2-Math.atan(.211*r/length),0xf86c13)
    if(leaves)k.put(carrotTop,0xffffff,P.x,P.y,P.z,1,1,1,greens,[0,a-pi/2,0])
    k.shade(x,y,z,r*3.24,length*1.86,false,0x3a0e06,a)
 }
 return carrot
}
