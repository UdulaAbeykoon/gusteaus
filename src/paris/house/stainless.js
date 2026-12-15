import * as T from 'three'
import {random} from '../map.js'
import {benchZones,resolution} from './shadowLayout.js'
const fmt=k=>k.toFixed(7)
const rect=(a,b)=>'vec2('+fmt(a)+','+fmt(b)+')'
function strip({x,z,h,w,d,viewport:[u,v,W,H]}){
 const sx=W/resolution[0],sy=H/resolution[1]
 // Sample with explicit gradients so the join between panels doesn't
 // blur during camera pans or show the neighbouring strip in the mip tail.
 return `
   if(abs(P.y-${fmt(h)})<.00125){
     vec2 q=(P.xz-${rect(x,z)})*${rect(1/w,1/d)}+.5;
     if(all(greaterThanEqual(q,vec2(0.)))&&all(lessThanEqual(q,vec2(1.)))){
        vec2 center=${rect(u/resolution[0],v/resolution[1])}+clamp(q,${rect(2/W,2/H)},${rect(1-2/W,1-2/H)})*${rect(sx,sy)};
        vec2 rate=${rect(sx/w,sy/d)};
        return textureGrad(benchAtlas,center,gx*rate,gy*rate);
     }
   }`
}
export const counterLight=(timber=false)=>`
 uniform sampler2D benchAtlas;
 vec4 transmissionAt(vec3 P){
   vec2 gx=clamp(dFdx(P.xz),vec2(-.017),vec2(.017));
   vec2 gy=clamp(dFdy(P.xz),vec2(-.017),vec2(.017));
   ${benchZones.slice(timber?3:0,timber?undefined:3).map(strip).join('\n')}
   return vec4(1.);
 }
`
export const shadeBench=`
 vec4 transmissionHere=transmissionAt(place);
 vec3 penumbra=mix(vec3(.102),transmissionHere.rgb,.898);
 penumbra*=.593+.407*transmissionHere.a;
 outgoingLight*=mix(vec3(1.),penumbra,smoothstep(.678,.984,wN.y));
 #include <opaque_fragment>`


// A directional finish with occasional arced scoring from pans and wiping.
// Integrate the strokes once, then let mip filtering resolve the sub-pixel
// grooves in wide shots. X/Z slopes, local roughness and wear are independent.
export function rolledSteel(){
 const W=1024,H=1024,N=W*H,rng=random(3785)
 const rgba=new Uint8Array(4*N)
 const grain=new Float32Array(N),scrape=new Float32Array(N),buff=new Float32Array(N)
 const index=(x,z)=>(x&1023)+((z&1023)<<10)
 for(let j=0;j<H;j++){
    let g=.25*(rng()-.5)
    const row=.26*(rng()-.5),h=j<<10
    for(let i=-64;i<W;i++){
       g=.93*g+.127*(rng()-.5)
       const k=h+(i&1023)
       const t=g+row+.191*(rng()-.5)
       grain[k]=i<0||i<W-64?t:t*((W-i)/64)+grain[k]*(1-(W-i)/64)
    }
 }
 const mark=(layer,n,baseLength,angle,bend,amount)=>{
   for(let j=0;j<n;j++){
     const A=(rng()-.5)*angle,len=baseLength*(.091+.909*rng()**2)
     const r=bend*(rng()-.5),v=(.17+.83*rng()**2)*amount
     const c=Math.cos(A),s=Math.sin(A),x=rng()*W,z=rng()*H
     for(let i=0;i<len;i+=.737){
       const t=i/len,a=r*t*(1-t)*len
       const u=x+i*c-a*s,h=z+i*s+a*c,p=Math.floor(u),q=Math.floor(h),tx=u-p,tz=h-q
       const k=v*(4*t*(1-t))
       layer[index(p,q)]+=(1-tx)*(1-tz)*k
       layer[index(p+1,q)]+=tx*(1-tz)*k
       layer[index(p,q+1)]+=(1-tx)*tz*k
       layer[index(p+1,q+1)]+=tx*tz*k
     }
   }
 }
 mark(grain,6383,416,.021,.009,.268)
 mark(scrape,3379,61,4.582,.522,.467)
 mark(scrape,1307,174,2.95,.378,.49)
 mark(scrape,109,382,2.346,.643,.635)
 for(let i=0;i<12;i++){
   const ox=W*rng(),oy=H*rng(),r=51+rng()*104,phase=rng()*6,a=1.04+rng()*3
   for(let j=0;j<78;j++){
      const b=r+26*(rng()-.5),q=.123*rng(),offset=phase+.491*rng()
      for(let u=0;u<a;u+=.0093){
         const t=u/a,f=offset+u
         const x=ox+Math.cos(f)*b,z=oy+2*Math.sin(f)*b
         buff[index(Math.floor(x),Math.floor(z))]+=q*t*(1-t)*4
      }
   }
 }
 const byte=x=>Math.max(0,Math.min(255,Math.round(x*255)))
 for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){
    const l=index(i-1,j),r=index(i+1,j),d=index(i,j-1),u=index(i,j+1)
    rgba[4*k]=byte(.5+.24*(grain[r]-grain[l])+.83*(scrape[r]-scrape[l]))
    rgba[4*k+1]=byte(.5+.59*(grain[u]-grain[d])+.87*(scrape[u]-scrape[d]))
    rgba[4*k+2]=byte(.42+grain[k]-.163*scrape[k]+.313*buff[k])
    rgba[4*k+3]=byte(scrape[k]+.448*buff[k])
 }
 const texture=new T.DataTexture(rgba,W,H)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.anisotropy=8
 texture.needsUpdate=true
 return texture
}
export const polish=`
 uniform sampler2D brushing;
 vec4 brushedSteel(vec2 P){
   vec2 uv=P*vec2(1.237,2.474);
   vec4 tex=texture2D(brushing,uv);
   vec4 second=texture2D(brushing,vec2(P.x-.028*P.y,P.y+.0053*P.x)*vec2(.828,1.734));
   vec4 k=.769*tex+.231*second;
   k.rgb-=vec3(.5,.5,.414);
   k.a-=.034;
   return k;
 }
`
export const steelNormal=`
   // Continue the mill grain around the folded return. Unroll the
   // cross-section in the same units as the straight portion of sheet.
   float section=1.-smoothstep(.0054,.0059,abs(place.z+5.753));
   float lip=clamp(.9395-place.y,0.,.057);
   vec4 inox=brushedSteel(vec2(place.x,place.z+lip*section));
   float top=smoothstep(.781,.99,wN.y);
   float usePolish=top*(1.-smoothstep(1.47,6.9,length(vViewPosition)));
   vec2 tiny=vec2(sin(14.32*place.x-7.4*place.z)*.0019,cos(8.134*place.x+25.441*place.z)*.0037);
   wN=normalize(wN+usePolish*vec3(.057*inox.x+tiny.x,0.,.129*inox.y+tiny.y));
   vec3 fold=normalize(vec3(0.,-wN.z,wN.y)+vec3(.000001,0.,0.));
   float facing=section*(1.-top);
   float streak=sin(51.811*place.x+7.39*lip)+.714*cos(14.719*place.x-9.77*lip);
   wN=normalize(wN+facing*(vec3(.133*inox.x+.018*streak,0.,0.)+fold*(.241*inox.y+.027*streak-.129*sin(111.*lip))));
   normal=mat3(viewMatrix)*wN;
   float smudges=sin(59.718*place.z+sin(place.x*17.)*.88)*sin(place.x*13.66+place.z*3.77);
   float spec=.286+.014*smudges+.018*sin(19.754*place.x+place.z*2.48)+.183*inox.z+.216*inox.a;
   roughnessFactor=mix(roughnessFactor,clamp(spec,.153,.574),top);
   roughnessFactor=mix(roughnessFactor,clamp(.292+.23*inox.z+.27*inox.a+.035*streak,.169,.54),facing);
   diffuseColor.rgb*=1.+facing*(.28*inox.z+.31*inox.a+.054*streak+.08-.326*smoothstep(.035,.057,lip));
   diffuseColor.rgb*=1.+(.102*inox.z+.187*inox.a+.014*smudges)*top;
`

