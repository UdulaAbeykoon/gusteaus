import * as T from 'three'
import {random} from './map.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const C=hex=>new T.Color(hex)
const tau=2*Math.PI
function patch(){
 const pos=[],uv=[],rgb=[],index=[],weights=[]
 function sheet(w,h,fn){
    const base=pos.length/3
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
       const u=i/w,v=j/h
       const [p,color,flex=1]=fn(u,v)
       p.toArray(pos,pos.length)
       color.toArray(rgb,rgb.length)
       uv.push(u,v);weights.push(flex)
       if(!i||!j)continue
       const k=base+j*(w+1)+i
       index.push(k-w-2,k-1,k-w-1,k-w-1,k-1,k)
    }
 }
 function finish(){
   const g=new T.BufferGeometry()
   for(const [name,array,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3],['growth',weights,1]])g.setAttribute(name,new T.Float32BufferAttribute(array,n))
   g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere()
   g.boundingSphere.radius*=1.127
   g.userData.plant='close'
   return g
 }
 return {sheet,finish}
}

// Almost round leaf with a basal notch, a darker horseshoe and radiating
// veins. The crenellations remain geometry at a grazing angle.
function leaf(){
 const g=patch()
 g.sheet(38,4,(u,v)=>{
   const a=(u-.5)*5.893
   const r=(v*.997+.003)*(.474+.083*Math.cos(a)+.039*Math.cos(a*7)+.016*Math.cos(a*19+.261)+.037*Math.sin(a*1.7))
   const dx=r*Math.sin(a),dz=r*Math.cos(a)
   const y=.082+.049*Math.sin(r*5.)+.038*Math.cos(a*7)*r-.641*r*r-.051*dx
   const vein=.74+.26*Math.pow(.5+.5*Math.cos(a*7),2)
   const band=v===.75?.69:1
   const color=C(0xb5cd65).lerp(C(0xfcfdef),v*.81).multiplyScalar((.74+.316*v)*vein*band)
   return [V(dx,y,dz+.32),color,.28+v*.72]
 })
 return g.finish()
}
// Each head is a small umbel of individual five-petalled flowers.
// Florets face outwards, on slender stalks from one common point.
function umbel(){
 const g=patch(),rng=random(31628)
 const up=V(0,1,0)
 for(let i=0;i<14;i++){
    const a=i*2.4+.166*rng(),f=Math.sqrt(i/14)
    const axis=V(Math.sin(a)*f,.831-.59*f*f,Math.cos(a)*f).normalize()
    const rot=new T.Quaternion().setFromUnitVectors(up,axis)
    const r=.297+rng()*.092
    const at=axis.clone().multiplyScalar(.723+.101*rng())
    at.y*=.713
    g.sheet(4,1,(s,t)=>{
       const o=V(.017*Math.cos(s*tau),0,.017*Math.sin(s*tau)).applyQuaternion(rot)
       return [o.addScaledVector(at,t),C(0x44351c),t*.71]
    })
    for(let j=0;j<5;j++){
       const theta=tau*(j/5+.037*rng())+a
       const length=r*(j<2?1.065:.938)*(.921+rng()*.211)
       g.sheet(3,3,(u,v)=>{
          const t=2*u-1
          const width=(.014+.695*Math.sin(Math.PI*v*.816)**.64)*v**.132+.015
          const x=t*width,z=v*(1.-.164*t*t)-.032*Math.abs(x)
          const y=(.463-.064*j)*v+.32*x*x-.237*v**3+.044*t
          const pos=V((Math.cos(theta)*x+Math.sin(theta)*z)*length,y*length,
             (Math.cos(theta)*z-Math.sin(theta)*x)*length).applyQuaternion(rot).add(at)
          const sheen=.749+.241*v+.121*t+.084*Math.cos(j*2.+theta)
          const color=C(0x922e51).lerp(C(0xfffaf0),Math.min(1,1.612*v)).multiplyScalar(sheen)
          return [pos,color,.71+.29*v]
       })
    }
    g.sheet(6,2,(u,v)=>{
      const R=([.056,.039,.003])[2*v]
      const pos=V(Math.sin(u*tau)*R,.066*v,Math.cos(u*tau)*R).applyQuaternion(rot).add(at)
      return [pos,C(0xffdd67),.73]
    })
 }
 return g.finish()
}

const leafColors=[0x58a145,0x477d25,0x88ad39,0x45952b,0x5c9833,0x417325]
const petalColors=[0xff132d,0xffeace,0xffebe2,0xe91635,0xb20f18,0xfc3341]
let flora
function garden(){
 const wind={value:0}
 const tissue=flower=>{
    const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:flower?.534:.661})
    m.customProgramCacheKey=()=>flower?'Florets':'Pelargonium'
    m.onBeforeCompile=sh=>{
       sh.uniforms.wind=wind
       sh.vertexShader='attribute float growth;uniform float wind;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       vec3 p=instanceMatrix[3].xyz;
       float gust=sin(3.82*p.x+1.479*p.z+1.884*wind)+.38*sin(p.z*9.837+wind*3.143+7.19*p.y);
       transformed.x+=growth*.041*gust;
       transformed.y+=growth*.017*sin(wind*2.15+7.14*p.z+3.*p.x);
       `)
       sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
         float edgeLight=1.-abs(dot(normalize(vViewPosition),normal));
         vec3 daylight=diffuseColor.rgb*vec3(.816,.859,.712);
         outgoingLight+=daylight*(${flower?'.229':'.108'}+.27*pow(edgeLight,3.));
         #include <opaque_fragment>`)
    }
    return m
 }
 const stem=new T.MeshStandardMaterial({roughness:.763})
 const flower=umbel(),blade=leaf(),petal=tissue(true),green=tissue(false)
 function bush(k,rng,x,y,z,r,s,count,heads,red,f=0){
    const {bar,put}=k
    for(let i=0;i<count;i++){
       const a=i*2.4+.413*rng(),d=Math.sqrt((i+1)/count),spread=d*r
       const u=Math.sin(a),v=Math.cos(a)
       const base=.834+(.126*rng())
       const pos=V(x+u*spread*base,y+s*(.008+.109*(1.-.876*d)+.057*rng()),z+v*spread*(f?.606:base))
       const size=(.086+.073*rng())*s
       const rot=new T.Euler(-.961+.862*d+.692*(rng()-.5),a+.703*(rng()-.5),1.329*(rng()-.5),'YXZ')
       put(blade,leafColors[i%leafColors.length],...pos.toArray(),size,size,size,green,rot)
       if(i%3===0){
          const heart=V(0,.077,.324).multiplyScalar(size).applyEuler(rot).add(pos)
          bar(0x568134,[x+spread*u*.536,y-.008,z+spread*v*.337],heart.toArray(),.0028*s,stem)
       }
    }
    for(let i=0;i<heads;i++){
       const a=i*2.39996+.419*rng(),d=Math.sqrt((i+.41)/heads)
       const h=.244-.091*d+.052*rng()+((!f&&heads>10)?(.048*Math.sin(i*5.31)+.019):0),u=Math.sin(a),v=Math.cos(a)
       const pos=[x+r*u*d*1.015,y+s*h,z+r*v*d*(f?.637:1.019)]
       const start=[x+r*.281*u*d,y-.016,z+r*.326*v*d]
       bar(0x658436,start,pos,.0036*s,stem)
       const dir=V(u*d*1.17,.963-.442*d+.473*rng(),f*.522+v*d*1.27).normalize()
       const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir)
       const pale=red?i%3===1:i%3!==0
       const size=s*(.042+.027*rng())
       const tint=petalColors[pale?1+i%2:[0,3,4,5][i%4]]
       put(flower,tint,...pos,size,size,size,petal,q)
    }
 }
 return {bush,wind}
}
export function geranium(...args){
 flora??=garden()
 flora.bush(...args)
}
export function petalWind(clock){if(flora)flora.wind.value=clock}

