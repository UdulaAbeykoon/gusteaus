import {BufferGeometry,Float32BufferAttribute,Color,Vector2,ShapeUtils} from 'three'

// Each cut clips a common profile, in millimetres. The skirt curves
// back under the cap to expose the gills. A flat elliptical decal on
// the cut face would lose that undercut and the cross section of the stem.
export const planes=[-36,-18,-8,8,18,36]
export const portions=planes.length-1
export const centre=i=>(planes[i]+planes[i+1])*.0005
export const halfHeight=.025
const ivory=0xf3e1c6
const profile=[
 [0,0,0xc99e71],[6.6,.01,0xe4c393],[10.41,.076,0xdfbf91],[11.91,.748,0xd4af7d],
 [12.52,2.387,0xeedac1],[12.31,5.39,ivory],[11.68,8.64,ivory],[10.88,12.7,0xf3dfbe],
 [10.42,15.33,0xd7b686],[11.633,16.73,0xf4dfbb],[13.93,16.22,0xcfb48d],
 [14.23,16.49,0xf3dfc1],[12.96,17.96,0xe8ceaa],[11.72,18.82,0xd4b393],[11.86,20.01,0x7b4327],
 [13.11,21.02,0x5b3428],[15.06,21.44,0x4f2a1f],[20.41,21.08,0x532716],
 [26.92,19.88,0x62331c],[30.62,18.16,0x813e28],[31.61,17.81,0xc88757],
 [32.82,17.95,0xe6be95],[34.16,18.85,0xe0b78d],[35.18,20.09,0xdb9761],
 [35.8,21.64,0xbe753f],[36,24.41,0xb3713f],[35.69,27.08,0xad6936],[34.704,30.164,0xb36834],
 [33.48,33.047,0xaf6433],[31.707,36.129,0xb86d33],[28.981,39.349,0xb86e3b],
 [25.817,42.187,0xba6f39],[21.707,44.821,0xba733f],[16.964,47.082,0xbe7946],
 [11.608,48.613,0xc48149],[6.54,49.616,0xc8854f],[2.776,49.947,0xcf925c],[0,50,0xcf925c]
].map(([r,y,c])=>[r,y,...new Color(c).toArray()])
const sections=[...new Set(planes.map(Math.abs))]
const shapes=new Map()
const {min,max,abs,sqrt,cos,sin,acos}=Math
export function agaric(i=0,end=portions){
 const key=i*10+end
 if(shapes.has(key))return shapes.get(key)
 const lo=planes[i],hi=planes[end],mid=(lo+hi)*.5
 const limit=max(0,lo,-hi)
 const p=[],uv=[],dye=[],index=[],zone=[],normal=[]
 const caps=new Color(0xf8e9d3).toArray()
 const add=(x,y,z,nx,ny,nz,paint,part)=>{
    const id=p.length/3,d=1/(Math.hypot(nx,ny,nz)||1)
    p.push(.001*(x-mid),.001*y-halfHeight,.001*z)
    normal.push(nx*d,ny*d,nz*d)
    dye.push(...paint);uv.push(x,y)
    zone.push(part)
    return id
 }
 const path=[]
 // Insert rings at the exact cutting planes so the planar tissue and
 // the skin share coincident vertices, including on the two end pieces.
 for(let j=0;j<profile.length;j++){
    const a=profile[j-1],b=profile[j]
    if(a){
       const ts=sections.map(x=>(x-a[0])/(b[0]-a[0])).filter(t=>t>0&&t<1).sort((u,v)=>u-v)
       for(const t of ts){
          const q=a.map((v,k)=>v+(b[k]-v)*t)
          if(q[0]>=limit-.0001)path.push(q)
       }
    }
    if(b[0]>=limit)path.push(b)
 }
 for(const sign of [-1,1]){
    const n=end-i>2?43:18
    for(let j=0;j<path.length;j++){
       const [r,y,...c]=path[j]
       const a=path[max(0,j-1)],b=path[min(j+1,path.length-1)]
       const start=acos(max(-1,min(1,lo/max(r,1e-7))))
       const stop=acos(max(-1,min(1,hi/max(r,1e-7))))
       for(let k=0;k<=n;k++){
          const t=k/n,angle=start+(stop-start)*t
          const x=r*cos(angle),z=sign*r*sin(angle)
          const dr=b[0]-a[0],dy=b[1]-a[1]
          const id=add(x,y,z,dy*cos(angle),-dr,sign*dy*sin(angle),c,-1)
          if(k&&j){
             const A=id-n-2,B=A+1,C=id,D=id-1
             if(sign>0)index.push(A,B,D,D,B,C)
             else index.push(A,D,B,D,C,B)
          }
       }
    }
    const x=sign>0?hi:lo
    if(abs(x)>=36)continue
    const edge=path.filter(([r])=>r>=abs(x)-1e-6).map(([r,y])=>new Vector2(y,sqrt(max(0,r*r-x*x))))
    const contour=[...edge,...edge.slice(1,-1).reverse().map(a=>new Vector2(a.x,-a.y))]
    const faces=ShapeUtils.triangulateShape(contour,[])
    const ids=contour.map(q=>add(x,q.x,q.y,sign,0,0,caps,-2))
    for(const [a,b,c] of faces)index.push(ids[a],ids[sign>0?b:c],ids[sign>0?c:b])
 }
 const g=new BufferGeometry()
 for(const [name,array,n] of [['position',p,3],['normal',normal,3],['uv',uv,2],['color',dye,3],['pith',zone,1]])
    g.setAttribute(name,new Float32BufferAttribute(array,n))
 g.setIndex(index);g.computeBoundingSphere();g.computeBoundingBox()
 shapes.set(key,g)
 return g
}


// Local coordinates in the profile frame keep the brown cap, radial
// gills and damp flesh aligned on both sides of every cut.
// Aperiodic skin mottling and tiny pores. Sampling in cut coordinates
// keeps each fleck attached as the pieces fall onto the board.
export const mottling=`
float buttonHash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.10831,.10112,.10938));
 q+=dot(q,q.yzx+31.49);
 return fract((q.x+q.y)*q.z);
}
float buttonNoise(vec2 p){
 vec2 i=floor(p),d=fract(p);
 d=d*d*(3.-2.*d);
 return mix(mix(buttonHash(i),buttonHash(i+vec2(1.,0.)),d.x),
    mix(buttonHash(i+vec2(0.,1.)),buttonHash(i+1.),d.x),d.y);
}
`
export const buttonSkin=`
 if(freshPith<-.5){
    vec3 b=vec3(marketUV,1000.*producePoint.z);
    float h=b.y,r=length(b.xz);
    float arc=atan(b.z,b.x+.00001);
    float stripe=sin(88.*arc+.19*r)+.577*cos(167.*arc+.081*r);
    float clear=1.-smoothstep(.6,1.97,length(fwidth(b)));
    vec2 skin=b.xz+vec2(.351,.624)*h,cut=b.yz+vec2(.377,.055)*b.x;
    vec2 region=freshPith<-1.5?cut:skin;
    float lightPatch=buttonNoise(region*.123+.016*sin(1.2*region.yx))-.5;
    float swirl=buttonNoise(region*.483+lightPatch*2.17)-.5;
    float grain=(buttonNoise(region*2.174+swirl*.689)-.5)*2.;
    float fibre=buttonNoise(vec2(arc*20.+.043*h+swirl*.461,h*.114)*1.276)-.5;
    float lid=smoothstep(18.26,24.92,h);
    float fin=smoothstep(12.6,16.1,r)*(1.-smoothstep(17.44,22.39,h));
    float shine;
    if(freshPith< -1.5){
       float papery=25.817-.0173*(r-15.)*(r-15.)+.313*sin(3.37*r);
       float cap=smoothstep(32.7,35.2,r)*smoothstep(18.31,23.,h);
       float line=length(vec2(r,1.47*(h-23.41)));
       cap=max(cap,smoothstep(34.421,37.38,line)*smoothstep(26.,32.,h));
       float veil=smoothstep(11.,13.21,r)*(1.-smoothstep(papery-1.1,papery+.319,h));
       float tissue=.132*lightPatch+.051*fibre+.127*buttonNoise(vec2(r*1.32+.013*h+swirl*.083,h*.117))-.06;
       vec3 cream=vec3(.738,.697,.626)*(1.+(.11*grain+.119*fibre)*clear+.078*swirl+tissue);
       cream=mix(cream,vec3(.258,.098,.03),cap);
       vec3 frill=vec3(.101,.034,.012)*(1.+.633*sin(5.*r-.641*h+3.*lightPatch+.313*grain)*clear+.19*swirl);
       diffuseColor.rgb*=mix(cream,frill,veil);
       shine=.554+.067*swirl;
    }else{
       float peel=buttonNoise(1.91*region.yx+lightPatch);
       float dents=smoothstep(.721,.893,peel)*(.78+.58*swirl);
       float coat=.901+.228*lightPatch+.214*swirl+clear*(.076*grain-.374*dents);
       diffuseColor.rgb*=mix(1.+(.201*fibre+.051*grain)*clear,coat,lid);
       diffuseColor.g*=.97+.126*lightPatch;
       diffuseColor.b*=.958+.201*swirl;
       diffuseColor.rgb*=1.+.319*stripe*fin*clear;
       shine=.593-.181*lid+.124*swirl+.151*dents;
    }
    seed=shine;
    inside=0.;
    pore=clear*(.389*grain+.653*fin*stripe+.174*swirl);
 }
`

