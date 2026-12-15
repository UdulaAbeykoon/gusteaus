import * as T from 'three'
import {random} from '../map.js'
import {warmer} from './mise.js'

// Flour is concentrated in two small fans where a hand swept the worktop.
// Fine grains are integrated once into a mipmapped coverage mask. The coarser
// crumbs still cast a tiny shadow at the rat's eye level.
export function flour(k){
 const {m,group,lump}=k
 const W=1024,H=512,width=.48,depth=.24,x=-5.101,z=-5.895
 const rng=random(8301),rgba=new Uint8Array(W*H*4),weight=new Float32Array(W*H)
 const gauss=()=>rng()+rng()+rng()+rng()-2
 const dense=(u,v,r,gain)=>{
   for(let j=Math.max(0,Math.ceil(v-r));j<=Math.min(H-1,v+r);j++){
     for(let i=Math.max(0,Math.ceil(u-r));i<=Math.min(W-1,u+r);i++){
       const t=1.-((j-v)**2+(i-u)**2)/(r*r)
       if(t>0)weight[j*W+i]+=t*t*gain
     }
   }
 }
 for(const [u,v,dx,dy,c,n] of [[842,116,123,56,.227,33],[742,156,84,28,.653,15],
                            [406,301,153,44,.786,38],[563,289,77,56,.329,17],
                            [597,364,181,19,-.126,9],[934,357,43,64,-.511,8]]){
   for(let j=0;j<n;j++){
     const p=gauss()*dx,q=gauss()*dy
     const U=u+p*Math.cos(c)+q*Math.sin(c),V=v+q*Math.cos(c)-p*Math.sin(c)
     const r=11+21*rng(),g=.36+.67*rng()
     dense(U,V,r*2.4,g*.146)
     for(let i=0;i<54;i++){
       const px=U+gauss()*r*1.96,pz=V+gauss()*r
       dense(px,pz,1.+9*rng()**3,g*(.266+rng()*.793))
     }
     for(let i=0;i<176;i++)dense(U+gauss()*r*3,V+gauss()*r*2.43,.741+1.27*rng(),1.242)
     for(let i=0;i<3;i++){
       const t=U+r*gauss()*3,h=V+r*gauss()*2.33
       if(t<25||h<19||t>W-26||h>H-33)continue
       const X=x+width*(t/W-.5),Z=z-depth*(h/H-.5)
       const s=.00025+.00081*rng()**1.84
       lump([0xe9d5ae,0xf9efd8,0xfff4eb][i],X,warmer.h+.00068+s*.212,Z,s*1.24,s*.839,s,m.flat,[.74*rng(),rng()*6,.49*rng()])
     }
   }
 }
 for(let i=0;i<W*H;i++){
   const u=i%W,v=i>>10
   // Two finger-width streaks wind through the scattered flour.
   const j=Math.sin(u*.007)*21+.18*u+102
   const swipe=(1-.88*Math.exp(-(((v-j)/14)**2)))*(1-.61*Math.exp(-(((v-j-44)/15)**2)))
   const fade=Math.min(1,Math.min(u,v,W-u-1,H-v-1)/29)
   const alpha=swipe*fade*(1-Math.exp(-weight[i]*(.294+1.33*rng())))
   const hue=212+42*rng()
   rgba[4*i]=hue;rgba[4*i+1]=hue*.967;rgba[4*i+2]=hue*.884;rgba[4*i+3]=254*alpha
 }
 const map=new T.DataTexture(rgba,W,H)
 map.needsUpdate=true;map.generateMipmaps=true;map.anisotropy=8
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 const dust=m.light(new T.MeshStandardMaterial({map,roughness:.961,transparent:true,alphaTest:.012,depthWrite:false}))
 const veil=new T.Mesh(new T.PlaneGeometry(width,depth),dust)
 veil.name='Farine';veil.position.set(x,warmer.h+.00104,z);veil.rotation.x=-Math.PI*.5
 veil.layers.set(1);veil.receiveShadow=true;veil.renderOrder=2
 group.add(veil)
}
