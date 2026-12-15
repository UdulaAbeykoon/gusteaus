import * as T from 'three'
import {random} from './map.js'
import {kit,white} from './kit.js'
import {turn,coil,dark,reed} from './candelabra.js'
const tau=Math.PI*2
const V=(a,b,c)=>new T.Vector3(a,b,c),up=V(0,1,0)
const cross=(a,b)=>V().crossVectors(a,b).normalize()

// Build one tapered tube per fork from a common set of centreline
// samples. The winter silhouette and all pruning knots line up in each LOD.
function specimen(seed){
 const paths=[],rng=random(seed),seeds=[]
 const disk=(angle,r,y)=>V(Math.cos(angle)*r,y,Math.sin(angle)*r)
 const add=(P,R,level,exposure=.9)=>paths.push({P,R,level,exposure})
 const root=V(.043,-.1,.027),socket=V(.033,3.167,-.039)
 const left=rng()-.5,right=rng()-.5
 const point=t=>V(.076*Math.sin(t*5.34)+left*t*.051,3.177*t,.116*t**1.3+right*t*.049)
 add([root,point(.039),point(.089),point(.21),point(.43),point(.63),point(.784),point(.862),point(.974),socket],
    [.332,.263,.231,.198,.196,.176,.163,.183,.203,.18],0,.286)
 for(let i=0;i<7;i++){
    const a=i*2.4,r=.347+.133*rng()
    add([disk(a,.102,.321),disk(a,.181,.093),disk(a,r,-.041)],[.061,.073,.027],1,.318)
 }
 function twig(start,d,r,length,level){
    const hinge=cross(d,up)
    const q=rng()-.5,l=rng()-.5
    const a=start.clone().addScaledVector(d,length*.448).addScaledVector(hinge,length*q*.212)
    const b=a.clone().addScaledVector(d,length*.391).addScaledVector(up,length*.037)
    const c=b.clone().addScaledVector(d,length*.161).addScaledVector(hinge,length*l*.1782)
    add([start,a,b,c],[r,r*.862,r*.693,r*.567],level,.75+rng()*.25)
    if(level===5){
       if(rng()<.038)seeds.push(c)
       return
    }
    let branches=level<3?3:2
    for(let j=0;j<branches;j++){
       const side=j%2?1:-1
       const v=j===0?c:j===1?b:a
       const theta=side*(j===0?.287:.485+.659*rng())
       const dir=d.clone().applyAxisAngle(up,theta).addScaledVector(hinge,(rng()-.5)*.716)
       dir.y=Math.max(.169,dir.y*(j===0?1.17:.73)+.356*(rng()-.5))
       dir.normalize()
       twig(v,dir,r*(j===0?.664:.508),length*(j===0?.717:.59+rng()*.116),level+1)
    }
 }
 const count=5+Math.floor(rng()*2)
 for(let i=0;i<count;i++){
    const theta=tau*(i+rng()*.475)/count
    const q=disk(theta,.82+rng()*.372,.846+.611*rng())
    const elbow=socket.clone().add(q)
    const start=socket.clone().addScaledVector(up,-.452+rng()*.317)
    const a=start.clone().lerp(elbow,.35).addScaledVector(disk(theta,1,0),.096)
    const b=elbow.clone().addScaledVector(up,-.267)
    const top=elbow.clone().add(disk(theta+1.359*rng(),.153,.482))
    const knot=elbow.clone().lerp(top,.871)
    add([start,a,b,elbow,knot,top,top.clone().addScaledVector(up,.134)],
       [.133,.128,.109,.097,.133,.126,.049],1,.994)
    twig(a.clone().lerp(b,.37),disk(theta-.934,.777,.557).normalize(),.053,.822,3)
    const n=3+(rng()>.674?1:0)
    for(let j=0;j<n;j++){
       const t=theta+(j-1)*.85+rng()*.52-.267
       const d=disk(t,j===0?.323:.363+rng()*.718,.693+.337*rng()).normalize()
       const spur=top.clone().addScaledVector(d,.031)
       twig(spur,d,.043+.023*rng(),1.034+rng()*.786,2)
    }
 }
 return {paths,seeds}
}
function branchwork(seed,paths,level){
 const g=new T.BufferGeometry()
 const positions=[],colors=[],ids=[],r=random(seed)
 const wood=new T.Color(0x55423a),ash=new T.Color(0x807365),frost=new T.Color(0xe1eaff),tone=new T.Color()
 for(const {P,R,level:j,exposure} of paths){
    if(j>level)continue
    const count=level===5?[18,9,6,4,3,3][j]:level===3?[9,6,4,3][j]:[6,4,3][j]
    const stride=j<2?1:level===5?j>3?3:2:3
    const idsP=[0]
    for(let i=stride;i<P.length-1;i+=stride)idsP.push(i)
    idsP.push(P.length-1)
    let normal
    for(const i of idsP){
       const d=P[Math.min(i+1,P.length-1)].clone().sub(P[Math.max(0,i-1)]).normalize()
       if(!normal)normal=cross(d,Math.abs(d.y)>.984?V(0,0,1):up)
       normal.addScaledVector(d,-normal.dot(d)).normalize()
       const side=cross(d,normal)
       const index=positions.length/3
       for(let k=0;k<count;k++){
          const a=tau*k/count
          const dir=normal.clone().multiplyScalar(Math.cos(a)).addScaledVector(side,Math.sin(a))
          const snow=j>0&&dir.y>.39+.21*r()
          const R0=R[i]*(.898+.202*r())+(snow?Math.min(R[i]*.433,.027):0)
          const u=P[i].clone().addScaledVector(dir,R0)
          if(j===0&&i<5){
             const ripple=.0113*Math.sin(6*a+.51*u.y)+.0071*Math.cos(9*a-.71*u.y)
             u.addScaledVector(dir,ripple)
          }
          positions.push(u.x,u.y,u.z)
          if(snow)tone.copy(frost)
          else tone.copy(wood).lerp(ash,Math.max(0,.751-.247*j)*r())
          tone.multiplyScalar((.861+.307*r())*(snow?.943:.68+.32*exposure)*(.675+.325*Math.min(1,u.y*2.11)))
          colors.push(tone.r,tone.g,tone.b)
          if(i){
             const k0=index+k,k1=index+(k+1)%count
             ids.push(k0-count,k1-count,k0,k0,k1-count,k1)
          }
       }
    }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ids)
 g.computeVertexNormals()
 g.userData.plant=level===5?'planeClose':level===3?'planeMid':'planeFar'
 g.boundingSphere=new T.Sphere(V(0,4.646,0),5.441)
 return g
}

function cortex(scans){
 const mat=new T.MeshStandardMaterial({roughness:.876,metalness:.014,side:T.DoubleSide,vertexColors:true})
 mat.onBeforeCompile=sh=>{
    sh.uniforms.fleck={value:scans.pavers.roughnessMap}
    sh.vertexShader='varying vec3 trunk;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrunk=position;')
    sh.fragmentShader=`
      varying vec3 trunk;
      uniform sampler2D fleck;
      float seedAt(vec2 v){
         vec3 p=fract(vec3(v.xyx)*vec3(.118,.111,.151));
         p+=dot(p,p.yzx+31.058);
         return fract((p.x+p.y)*p.z);
      }
      float speckle(vec2 x){
         vec2 f=fract(x);f=f*f*(3.-2.*f);
         vec2 a=floor(x);
         return mix(mix(seedAt(a),seedAt(a+vec2(1.,0.)),f.x),
             mix(seedAt(a+vec2(0.,1.)),seedAt(a+1.),f.x),f.y);
      }
    `+sh.fragmentShader.replace('#include <normal_fragment_maps>',`
       #include <normal_fragment_maps>
       float detail=(1.-smoothstep(3.29,6.17,trunk.y))*(1.-smoothstep(13.,25.,length(vViewPosition)));
       if(detail>.001){
          vec2 p=vec2(2.34*trunk.x-1.773*trunk.z,trunk.y)+.131*trunk.zx;
          float seed=texture2D(fleck,p*vec2(.951,.644)).g;
          float var0=speckle(p*vec2(3.7,6.8))+.243*speckle(p*vec2(17.,32.));
          float spot=.577*var0+.271*speckle(p*vec2(12.7,18.31))+.222*seed;
          float rind=smoothstep(.563,.599,spot);
          float winter=smoothstep(.441,.456,spot);
          float h=.42*rind+.63*winter+.274*seed+smoothstep(.274,.288,var0)*.174;
          vec3 base=mix(vec3(.61,.582,.528),vec3(1.012,1.174,.864),winter);
          base=mix(base,vec3(1.63,1.479,1.187),rind)*(.603+.824*seed);
          float bark=detail*(1.-smoothstep(.315,.415,diffuseColor.g));
          diffuseColor.rgb*=mix(vec3(1.),base,bark);
          vec3 a=dFdx(vViewPosition),b=dFdy(vViewPosition);
          vec3 A=cross(b,normal),B=cross(normal,a);
          float area=dot(a,A);
          vec3 bump=(dFdx(h)*A+dFdy(h)*B)*sign(area)/max(abs(area),1.e-8);
          normal=normalize(normal+clamp(bump*.0023,vec3(-.517),vec3(.517))*bark);
       }
    `)
 }
 return mat
}
const mask=turn(34,[[.227,0],[.423,0],[.443,.016],[.445,.021],[.426,.037],[.238,.037],[.226,.024]])
export function platanes(scene,map,scans){
 const group=new T.Group()
 group.name='Platanes';scene.add(group)
 const k=kit(group,49),{put,range,bar,oval,sparkle}=k
 const branches=cortex(scans)
 const models=Array.from({length:5},(_,i)=>{
    const seed=64879+17*i,{paths,seeds}=specimen(seed)
    return {seeds,lods:[5,3,2].map(l=>branchwork(seed,paths,l))}
 })
 const casting=new T.MeshStandardMaterial({metalness:.654,roughness:.487})
 const snow=new T.MeshStandardMaterial({roughness:.843})
 const berries=new T.MeshStandardMaterial({roughness:.814})
 const bulbs=new T.MeshBasicMaterial({color:new T.Color(2.416,1.186,.443)})
 const randomize=random(176777)
 for(const [id,tree] of map.trees.trees.entries()){
    const {x,y,z,h,r,stretch,yaw,version,water}=tree
    const model=models[version]
    range(0)
    for(const g of model.lods)put(g,0xffffff,x,y,z,h,h,h*stretch,branches,[0,yaw,0])
    range(46)
    put(mask,dark,x,y-.023,z,1,1,1,casting)
    for(let j=0;j<2;j++){
       const radius=.261+.151*j
       put(coil,0x8d7961,x,y+.014,z,radius,radius,.217,casting,[Math.PI*.5,0,0])
    }
    for(let i=0;i<9;i++){
       const angle=i*tau/9,c=Math.cos(angle),d=Math.sin(angle)
       bar(0x0e1113,[x+.296*c,y+.012,z+.296*d],[x+.397*c,y+.012,z+.397*d],.007,casting)
    }
    const turn=Math.sin(yaw),forward=Math.cos(yaw)
    for(const seed of model.seeds){
       const X=x+h*(forward*seed.x+turn*seed.z*stretch)
       const Y=y+h*seed.y,Z=z+h*(forward*seed.z*stretch-turn*seed.x)
       bar(0x3b2726,[X,Y,Z],[X+.03,Y-.134,Z],.003,berries)
       oval(0x995e37,X+.03,Y-.154,Z,.023,.024,.023,berries)
    }
    for(let j=0;j<6;j++){
       const a=j*2.42,s=.126+.132*randomize()
       oval(white,x+.241*Math.sin(a),y+.021,z+.164*Math.cos(a),s,.041+.071*randomize(),s*.62,snow)
    }
    if(!water||id%6!==4)continue
    // A few strings spiral up the trunks, well clear of pedestrians.
    range(98)
    let previous
    for(let i=0;i<=52;i++){
       const a=i*.7821,u=.186+i/74
       const X=x+h*(.072*Math.sin(u*5.34)+.246*Math.cos(a))
       const Y=y+3.157*h*u,Z=z+h*stretch*(.078*u+.248*Math.sin(a))
       if(previous)bar(0x263831,previous,[X,Y,Z],.0056,casting)
       previous=[X,Y,Z]
       if(i%2===0)continue
       oval(0xffd99c,X,Y,Z,.026,.031,.026,bulbs)
       sparkle(X,Y,Z,.383,1.373,0xff913c)
    }
 }
 return k.close()
}
