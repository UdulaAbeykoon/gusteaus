import {BufferGeometry,Float32BufferAttribute,Color,MeshStandardMaterial,SphereGeometry} from 'three'

const {sin,cos,abs,pow,max,sign}=Math
const cache=new Map()
const W=(v,p)=>sign(v)*pow(abs(v),p)
const shape=(x,y,z,tint)=>[x,y,z,tint]
const wobble=(x,y,z)=>sin(24*x+sin(18*y))*sin(17*z+5*y)+.46*cos(31*z-12*y)*sin(41*x)
// Shapes in the animal's hand frame. +X faces out of the mouth. A single
// metre scale is supplied by the distance between the two cupped palms.
export function mouthful({shape:kind,color}){
 const key=kind+color
 if(cache.has(key))return cache.get(key)
 const positions=[],colors=[],index=[]
 const tint=new Color(color)
 function glob(hex,fn,n=23,d=16){
    const geo=new SphereGeometry(1,n,d),p=geo.attributes.position
    const first=positions.length/3
    const col=new Color(hex)
    for(let i=0;i<p.count;i++){
       const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
       const [x,y,z,shade=1]=fn(a,b,c)
       const contrast=shade*(.926+.114*b+.052*wobble(x,y,z))
       positions.push(x,y,z)
       colors.push(col.r*contrast,col.g*contrast,col.b*contrast)
    }
    for(const i of geo.index.array)index.push(first+i)
    geo.dispose()
 }
 function lump(hex,X,Y,Z,w,h,d){
    glob(hex,(x,y,z)=>shape(X+w*x,Y+h*y,Z+d*z),16,9)
 }
 if(kind==='crepe'){
    // Alternating crimped layers and glaze. Keep a wedge shape both
    // in the rat's paws and on the diner's spoon.
    for(let i=0;i<4;i++){
       glob([0xc26822,0xf4bb52,0xb45219,0xf3a43b][i],(x,y,z)=>{
          const a=W(x,.39),c=W(z,.491)
          const l=.68*a*(.94-.32*c)
          const fold=.148*(i-1.46)+.1*W(y,.492)
          return shape(l+.052*sin(6*c+i),fold+.074*sin(4.8*c+1.8*a)+.042*cos(6*a),.998*c,
             .93+.217*wobble(l,y,c)+.12*y)
       },29,19)
       if(i<3)lump(tint,-.087,.148*(i-.935),.037,.51,.061,.842)
    }
    for(let j=0;j<3;j++)lump(tint,-.011+.097*j,.291+.031*j,-.426+.317*j,.48,.068,.086)
    for(let j=0;j<7;j++)lump(j%2?0xffd781:color,.331*sin(13.5*j),.351+.074*sin(j),.611*cos(12*j),.092,.125,.068)
 }else if(kind==='flaky'){
    // Thin alternating sheets of egg-washed pastry separate at the tear.
    for(let i=-5;i<=5;i++){
       const w=1-.0091*i*i
       glob(i===5?0xb7460d:i===4?0xf09822:i%2?0xe9861d:0xffca64,(x,y,z)=>{
          const a=W(x,.681),c=W(z,.641)
          const ripple=sin(5*c+i*.224+2.3*a)*.117+sin(18*c-2*a)*.023
          return shape(.681*a*w+.044*cos(i),.101*y+i*.116+ripple,.94*c*w+.078*sin(i*.68),.882+.163*y)
       },28,12)
    }
 }else if(kind==='berry'){
    glob(0x7d0f18,(x,y,z)=>shape(.448*x,.591*y,.461*z))
    for(let j=0;j<62;j++){
       const b=j/31-.983,a=j*2.39996,r=.481*Math.sqrt(1-b*b)*(1-.23*b)
       const s=.141+.021*sin(j*1.877)
       lump([0xdb1920,0xbe0b22,0xfe2a2a][j%3],r*cos(a),.554*b,r*sin(a),s,s*1.175,s)
    }
 }else if(kind==='meringue'){
    for(let i=0;i<3;i++){
       const h=i===1?.268:.136
       glob([0xa74712,0xffbb14,0xffeddb][i],(x,y,z)=>shape(
          .642*W(x,.556),.382*i-.469+h*W(y,.406)+.061*z,.84*W(z,.576)))
    }
    for(let i=0;i<3;i++){
       const a=i*2.094
       glob(0xfffcdf,(x,y,z)=>{
          const r=.348-y*.133
          return shape(r*x+.287*cos(a)+.19*y*y,.36*y+.488,r*z+.474*sin(a),.95-.4*max(0,y)**6)
       })
    }
 }else if(kind==='souffle'||kind==='mousse'){
    const frosted=kind==='mousse'
    glob(frosted?0x60241b:0x672616,(x,y,z)=>{
       const g=wobble(x,y,z),r=1+.052*g
       return shape(.651*W(x,.547)*r,.648*W(y,.586)*r,.81*W(z,.623)*r,.967+.274*g)
    },43,28)
    glob(frosted?0xdb142a:0x8d3b1a,(x,y,z)=>{
       const crust=frosted?0:wobble(x,y,z)*.045
       return shape(.689*W(x,.667),.161*y+.546-.15*(x*x+z*z)+crust,.86*W(z,.731),.971+crust*4)
    },41,19)
    if(frosted){
       lump(0x940a18,.047,.821,.106,.334,.316,.336)
       for(let j=0;j<39;j++){
          const t=2*j/39-1,a=j*2.4,r=.328*Math.sqrt(1-t*t)
          lump(j%2?0xeb1a21:0xb20b18,.047+cos(a)*r,.821+.366*t,.106+sin(a)*r,.09,.094,.094)
       }
    }else for(let j=0;j<22;j++){
       const a=j*2.39996,r=.126*Math.sqrt(j)
       lump(0xffefdf,.856*r*cos(a),.707-.22*r*r,r*sin(a),.039,.022,.028)
    }
 }else if(kind==='scallop'){
    for(let i=0;i<=1;i++){
       glob(i?0xc1611c:0xffe6c9,(x,y,z)=>{
          const radius=.863+.072*y+.011*sin(28*z)*cos(32*x)
          const h=i?.174*y+.413:.532*W(y,.412)
          return shape(.884*radius*x,h,radius*z,.961+(i?.237*wobble(x,y,z):.078*cos(27*z)))
       },41,28)
    }
    for(let i=0;i<4;i++)lump(0xb74410,.069,.562,.29*i-.423,.382,.02,.027)
 }else if(kind==='bread'){
    glob(0xffdc93,(x,y,z)=>{
       const grain=wobble(x,y,z)
       const pores=1-.061*max(0,grain)
       return shape(.671*W(x,.76)*pores,.52*W(y,.71)*pores-.031,.957*W(z,.693)*pores,1.11-.341*max(0,grain))
    },45,33)
    glob(0xc2661d,(x,y,z)=>shape(.771*W(x,.649),.182*y+.491-.089*z*z+.027*wobble(x,y,z),.978*W(z,.628),1+.19*x))
 }else if(kind==='lemon'){
    for(let i=0;i<4;i++){
       glob([0xffe99c,0xfbd553,0xffe89c,0xffc636][i],(x,y,z)=>{
          const a=.59*(z+1)/2+(i-2)*.605,k=.649+.341*y
          return shape(.478*x,k*cos(a)-.551,k*sin(a),1.09+.16*cos(18*z+sin(y*2)))
       })
    }
    for(const rim of [0,1]){
       glob(rim?0xf6b40b:0xffedaf,(x,y,z)=>{
          const a=1.24*W(z,.796),k=.982+rim*.074+.084*W(y,.447)
          return shape(.419*W(x,.627),k*cos(a)-.551,k*sin(a),.971+.113*x)
       },33,19)
    }
 }else if(kind==='cheese'||kind==='butter'){
    const hard=kind==='cheese'
    glob(color,(x,y,z)=>{
       const d=W(z,.262)
       return shape(W(x,.367)*(.589+(hard?.173:0)*d),W(y,.287)*.477-.061*d,.884*d)
    },38,18)
    if(hard)for(let i=0;i<3;i++){
       const z=-.531+.42*i
       lump(0xbf7c2a,.584+.17*z,.167*cos(i*5.1),z,.031,.092,.111)
    }
 }else if(kind==='clove'){
    glob(color,(x,y,z)=>{
       const w=.617-.349*y
       return shape(w*x,.981*y,w*z+.274*y*y,1+.073*sin(z*21))
    })
 }else if(kind==='herb'){
    glob(0x80b333,(x,y,z)=>shape(.104*x+.263*y*y+.241*abs(z),1.216*y,(1-y*.221)*z*.697,.913+.19*cos(25*y+16*abs(z))))
    lump(0xb6c949,.138,-.231,0,.064,.93,.044)
 }else if(kind==='spice'){
    for(let i=0;i<17;i++){
       const r=.346*(1-i/26)
       lump(color,.241*sin(17*i),.151*sin(8*i),.42*cos(3.85*i),r,r,r)
    }
 }else if(kind==='jam'&&color===0xb41429){
    lump(0xe68b1c,0,-.381,0,.611,.277,.897)
    lump(0xffda72,.047,-.16,0,.639,.163,.836)
    for(let j=-1;j<=1;j++)lump([0xae1921,0xdc1818,0x6d0e41][j+1],-.133+.35*cos(6*j),.24-.076*j*j,j*.572,.36,.385,.341)
 }else{
    glob(tint,(x,y,z)=>{
       const wave=sin(6*x+3*z)*.061
       const wick=kind==='cream'?.491:.02
       return shape(.619*x,y*.466+wave+wick*pow(max(0,y),6),z*.783+y*y*wick)
    })
    if(kind==='broth')for(let i=0;i<3;i++){
       lump([0x54831c,0xee9521,0xc95918][i],.347*sin(1.1*i),.286+.049*sin(i),.339*cos(2.37*i),.18,.127,.24)
    }
 }
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(positions,3))
 g.setAttribute('color',new Float32BufferAttribute(colors,3))
 g.setIndex(index);g.computeVertexNormals()
 cache.set(key,g)
 return g
}
export function crumbSurface(m,wet){
 const material=new MeshStandardMaterial({vertexColors:true,roughness:wet?.196:.663})
 material.customProgramCacheKey=()=>'pinch-v1'
 material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 morselLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmorselLocal=position;')
    s.fragmentShader='varying vec3 morselLocal;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec3 p=morselLocal*10.81;
       float grain=sin(5.58*p.x+2.78*sin(p.y))*cos(2.617*p.z+2.78*p.y);
       diffuseColor.rgb*=1.+.23*grain*(1.-smoothstep(.37,1.48,length(fwidth(p))));`)
 }
 return m.light(material,'actor')
}

