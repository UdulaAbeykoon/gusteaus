import * as T from 'three'
import {maxTraces} from './residue.js'
import {clamp,ease} from '../../run.js'
const {cos,sin,max,min,pow,abs,hypot}=Math
// Separate four-finger and five-toe pads. Speckles at the edges follow
// the footprint and stay attached to the surface on a camera orbit.
function track(fore){
 const w=112,h=160,data=new Uint8Array(w*h*4)
 let seed=8721
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 for(let i=0;i<h;i++)for(let j=0;j<w;j++){
    const X=(j+.5)/w*2-1,Z=(i+.5)/h*2-1
    const k=(i*w+j)*4
    let ink=0
    function pad(x,z,a,b,r=0,d=1){
       const p=X-x,q=Z-z
       const u=(p*cos(r)-q*sin(r))/a,v=(p*sin(r)+q*cos(r))/b
       const range=pow(abs(u)**2.41+abs(v)**2.41,.415)
       ink=max(ink,d*(1-ease(.709,1.046,range))+.29*d*(1-ease(.901,1.28,range)))
    }
    pad(0,-.279,.48,fore?.268:.316,0,.771)
    pad(.281,-.132,.283,.23,-.632,.91)
    pad(-.271,-.124,.286,.216,.631,.94)
    if(!fore)pad(.043,-.681,.312,.174,.066,.726)
    const n=fore?4:5
    for(let m=0;m<n;m++){
       const u=(2*m+1-n)/(n-1),a=.88*u
       const x=.664*u,z=.538-.267*abs(u)**1.962
       pad(x,z,fore?.185:.158,.186-.051*abs(u),a)
       pad(x+sin(a)*.148,z+cos(a)*.218,.044,.068,a,.704)
    }
    const speckle=.916+.084*sin(X*67+sin(Z*78)+4*X)+.08*sin(Z*44-X*39)
    const alpha=(ink*.96+.114*rand()*rand()*max(0,1-hypot(X,Z)))*speckle*(.633+.386*rand())
    data[k]=data[k+1]=data[k+2]=255
    data[k+3]=255*clamp(alpha)
 }
 const tex=new T.DataTexture(data,w,h,T.RGBAFormat)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true;tex.anisotropy=4
 return tex
}
const liquids={
 flour:[0xfff9eb,.963,.841],wine:[0x740d25,.968,.224],stock:[0xc65c15,.793,.237],
 cream:[0xffe6bd,.949,.321],sauce:[0xc03918,.973,.264],
 oil:[0x86501e,.557,.169],water:[0x6b5e55,.472,.114]
}
export function tracksOnLinen(parent,m){
 const stain=new T.Group()
 stain.name='Petites empreintes'
 const spot=new T.Object3D(),tint=new T.Color()
 const layers=[true,false].map(fore=>{
    const plane=new T.PlaneGeometry().rotateX(-Math.PI*.5)
    const deposit=new T.InstancedBufferAttribute(new Float32Array(maxTraces*2),2)
    plane.setAttribute('deposit',deposit)
    const mat=new T.MeshStandardMaterial({map:track(fore),transparent:true,depthWrite:false,roughness:.931,
       polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
    mat.customProgramCacheKey=()=>'paw-powder'
    mat.onBeforeCompile=sh=>{
       sh.vertexShader='attribute vec2 deposit; varying vec2 trace;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrace=deposit;')
       sh.fragmentShader='varying vec2 trace;\n'+sh.fragmentShader
       .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=trace.y;')
       .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=trace.x;')
    }
    const mesh=new T.InstancedMesh(plane,m.light(mat),maxTraces)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=4
    stain.add(mesh)
    return {mesh,deposit}
 })
 parent.add(stain)
 return r=>{
    const {residue,elapsed}=r.interaction
    const traces=residue.traces
    stain.visible=traces.length>0&&(r.room==='kitchen'||r.room==='dining')
    if(!stain.visible)return
    for(const {mesh} of layers)mesh.count=0
    for(const stamp of traces){
       const {fore,x,y,z,a,side,alpha,kind,until,duration}=stamp
       const {mesh,deposit}=layers[fore?0:1]
       const [color,deep,rough]=liquids[kind]
       const i=mesh.count++
       const width=fore?.0287:.0353,length=fore?.0334:.0483
       const pressure=deep*alpha*ease(0,duration*.291,until-elapsed)
       spot.position.set(x,y,z)
       spot.rotation.y=-a
       spot.scale.set(width*(1+.04*side),1,length*(1+.17*alpha))
       spot.updateMatrix()
       mesh.setMatrixAt(i,spot.matrix)
       mesh.setColorAt(i,tint.setHex(color))
       deposit.setXY(i,pressure,rough)
    }
    for(const {mesh,deposit} of layers){
       mesh.visible=mesh.count>0
       if(mesh.visible)deposit.needsUpdate=mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
    }
 }
}
