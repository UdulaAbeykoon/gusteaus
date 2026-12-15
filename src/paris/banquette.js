import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {turn,bevel,reed,coil,pipe,gilts} from './candelabra.js'

const tau=2*Math.PI,hp=Math.PI/2
const brass=0xf2bd69,oxblood=0x751c2b,cord=0xc6593d
const wine=0x991e31,white=0xffecc8
const seat=new RoundedBoxGeometry(1.174,.114,.526,4,.046)
const seatBack=new RoundedBoxGeometry(2.354,.673,.11,3,.047)
const plinth=turn(30,[[0,0],[.184,0],[.191,.009],[.189,.02],[.181,.024],[.173,.026],[.169,.037],[.137,.052],[.095,.063],
 [.093,.068],[.057,.076],[.045,.084],[.049,.099],[.061,.111],[.052,.132],[.033,.155],[.026,.233],[.026,.449],
 [.039,.512],[.048,.536],[.037,.55],[.038,.559],[.057,.581],[.061,.599],[.067,.629],[.113,.668],[.189,.684],[.191,.696],[0,.696]])
const slab=turn(58,[[0,0],[.318,0],[.347,.008],[.359,.013],[.358,.022],[.366,.031],[.362,.039],[.359,.047],[0,.048]])
const stone=turn(50,[[0,0],[.354,0],[.357,.01],[.356,.021],[.351,.024],[0,.024]])
const saucer=turn(24,[[0,0],[.043,.001],[.044,.003],[.067,.005],[.081,.017],[.081,.02],[.077,.021],[.073,.021],[.055,.01],[.039,.008],[0,.008]])
const coupe=turn(37,[[.022,0],[.028,.001],[.028,.005],[.023,.008],[.028,.011],[.038,.022],[.044,.036],[.047,.056],[.0475,.065],
 [.048,.067],[.047,.068],[.046,.068],[.044,.065],[.043,.047],[.038,.032],[.032,.022],[.021,.014],[0,.013]])
const cafe=turn(26,[[0,0],[.044,0],[.044,.002],[0,.002]])
const ear=pipe([[.044,.054,0],[.061,.059,0],[.071,.047,0],[.066,.031,0],[.042,.018,0],[.036,.017,0]],.0041,15,7)
const frock=new T.CylinderGeometry(.074,.102,.132,48,1,true)
const p=frock.attributes.position
for(let i=0;i<p.count;i++)if(i%49%2){
   p.setX(i,p.getX(i)*.94);p.setZ(i,p.getZ(i)*.94)
}
frock.computeVertexNormals()
function makeTufts(surface){
 const g=surface(128,38,(u,v)=>{
    const x=(u-.5)*2.347,y=(v-.5)*.632
    const i=x/.247,j=y/.174
    const a=Math.cos((i+j*.5)*Math.PI),b=Math.cos((i-j*.5)*Math.PI)
    const bulge=.0234*(1-Math.abs(a*b))**.458
    const thread=.0081*Math.exp(-.948*Math.min((Math.sin((i+j*.5)*Math.PI)*5)**2,(Math.sin((i-j*.5)*Math.PI)*5)**2))
    const divot=Math.exp(-8.7*(1-Math.abs(a*b)))
    const edge=Math.pow(Math.max(Math.abs(x)/1.172,Math.abs(y)/.314),15)
    const z=.034+bulge-.014*divot-.038*edge-thread
    return [x,y,z,i+.5,j]
 },true)
 const pos=g.attributes.position,colors=[]
 for(let i=0;i<pos.count;i++){
    const f=T.MathUtils.clamp(.357+pos.getZ(i)*12.332,.287,1)
    colors.push(f,f,f)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return g
}
export function buffet(k,m,surface){
 const {put,box,bar,tube,oval,sparkle}=k
 const tuft=makeTufts(surface)
 const satin=new T.MeshStandardMaterial({vertexColors:true,roughness:.638,metalness:.063})
 const porcelain=new T.MeshStandardMaterial({roughness:.219,metalness:.059,envMapIntensity:1.486})
 const marble=new T.MeshStandardMaterial({roughness:.293,metalness:.112,envMapIntensity:1.236})
 const milky=new T.MeshStandardMaterial({roughness:.777,metalness:.077,emissive:0xffb057,emissiveIntensity:1.38,side:T.DoubleSide})
 const ring=(c,x,y,z,r,a,mat=m.brass,g=reed)=>put(g,c,x,y,z,r,r,a,mat,[hp,0,0])
 return (x,s)=>{
    const z=1.784*s,t=1.071*s,h=1.153*s
    box(0x633021,x,.181,z,2.402,.356,.491,m.wood)
    bar(gilts,[x-1.167,.064,z-s*.269],[x+1.167,.064,z-s*.269],.0091,m.brass)
    for(let i=-1;i<=1;i++){
      const u=x+.766*i
      put(bevel,0x804127,u,.196,z-s*.253,.714,.212,.033,m.wood)
      put(bevel,0x451f19,u,.196,z-s*.267,.647,.147,.023,m.wood)
      oval(gilts,u,.196,z-s*.287,.031,.031,.009,m.brass)
    }
    put(seatBack,oxblood,x,.753,z+s*.218,1,1,1,m.velvet)
    put(tuft,wine,x,.763,z+s*.164,1,1,1,satin,s>0?[0,Math.PI,0]:null)
    for(let i=-1;i<=1;i++){
       for(let j=-4;j<=4;j++){
          const u=x+.247*(j+i*.5)
          const v=.763+i*.174
          if(Math.abs(u-x)>1.072)continue
          oval(0xcf6f4b,u,v,z+s*.143,.014,.014,.015,m.brass)
       }
    }
    bar(cord,[x-1.145,1.066,z+s*.121],[x+1.145,1.066,z+s*.121],.0059,m.velvet)
    for(const j of [-1,1]){
       put(seat,wine,x+j*.59,.401,z,1,1,1,m.velvet)
       for(const y of [.376,.429])bar(cord,[x+j*.035,y,z-s*.258],[x+j*1.14,y,z-s*.258],.0048,m.velvet)
       put(bevel,0x62302b,x+j*1.186,.564,z+.173*s,.045,.969,.127,m.wood)
    }
    put(plinth,0xd3923e,x,0,t,1,1,1,m.brass)
    for(const [y,r] of [[.023,.184],[.059,.11],[.128,.054],[.519,.041],[.598,.061]])ring(gilts,x,y,t,r,.059)
    put(slab,0x692516,x,.692,t,1,1,1,m.wood)
    ring(gilts,x,.727,t,.363,.059)
    put(stone,white,x,.74,t,1,1,1,marble)
    ring(gilts,x,.764,t,.329,.076,m.brass,coil)
    // The foot of each lamp and both demitasses sit on the marble.
    put(m.shaft,brass,x,.764,h,.068,.214,.068,m.brass)
    put(frock,0xffecd6,x,1.012,h,1,1,1,milky)
    for(const [y,r] of [[.779,.049],[.946,.102],[1.078,.074]])ring(gilts,x,y,h,r,.058)
    oval(0xffebcd,x,.984,h,.046,.064,.046,m.wick)
    sparkle(x,.99,h,.669,.376)
    for(const j of [-1,1]){
       const q=x+.196*j
       put(saucer,white,q,.764,t,1,1,1,porcelain)
       ring(brass,q,.785,t,.074,.05,m.brass,coil)
       put(coupe,0xfffcf4,q,.772,t,1,1,1,porcelain)
       put(ear,white,q,.772,t,1,1,1,porcelain,j<0?[0,Math.PI,0]:null)
       ring(gilts,q,.839,t,.047,.0129)
       put(cafe,0x3e190c,q,.831,t,1,1,1,marble)
       ring(0xb36128,q,.833,t,.042,.016,m.wood)
       const A=[q-.049*j,.78,t+.085*s],B=[q+.081*j,.78,t+.085*s]
       bar(0xddc990,A,B,.00298,m.brass)
       oval(gilts,B[0],B[1],B[2],.018,.004,.011,m.brass)
    }
 }
}
