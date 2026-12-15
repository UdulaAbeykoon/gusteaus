import * as T from 'three'
import {pass,east,fireplace} from './layout.js'
import {random} from '../map.js'
import {grid,mesh,half,tau} from './workshop.js'

// A branch of short tapered needles, branching in three dimensions. A
// single instance covers about twelve centimetres of the garland's core.
export function pineSpray(){
 return mesh('Douglas fir',()=>{
   const rng=random(141417),positions=[],colors=[]
   const v=(x,y,z)=>new T.Vector3(x,y,z)
   const tri=(a,b,c,value)=>{
      for(const [p,weight] of [[a,.49],[b,.78],[c,1.12]]){
        positions.push(p.x,p.y,p.z)
        const shade=weight*value
        colors.push(.934*shade,shade,.716*shade)
      }
   }
   for(let j=0;j<11;j++){
      const u=tau*j/11+.152*rng(),len=.084+.054*rng()
      const pivot=v((rng()-.5)*.103,0,0)
      const dir=v((rng()-.5)*.866,Math.cos(u),Math.sin(u)).normalize()
      const tangent=v(0,Math.sin(u),-Math.cos(u))
      const other=dir.clone().cross(tangent).normalize()
      const tip=pivot.clone().addScaledVector(dir,len)
      for(const s of [-1,1])tri(pivot.clone().addScaledVector(tangent,s*.018),pivot.clone().addScaledVector(other,s*.023),tip,.463)
      for(let i=0;i<30;i++){
         const q=i/30,r=i*2.3999632+.51*rng(),a=pivot.clone().addScaledVector(dir,len*(.142+.823*q))
         const b=a.clone().addScaledVector(tangent,.0046*Math.cos(r)).addScaledVector(other,.0067*Math.sin(r))
         const c=a.clone().addScaledVector(dir,.013+rng()*.023).addScaledVector(tangent,.029*Math.sin(r)*(1.23-q)).addScaledVector(other,-.032*Math.cos(r)*(1.4-q))
         tri(a,b,c,(.613+.746*rng())*(.319+q*.721))
      }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.computeVertexNormals()
   return g
 })
}
export function bow(k,silk,x,y,z,angle,scale){
 const {put,orb,pillow,m}=k
 const facing=[0,angle,0,'YXZ']
 for(const sign of [-1,1]){
    const loop=mesh('satinLoop'+sign,()=>grid(16,24,(s,t)=>{
       const a=t*tau,u=s*2-1
       const reach=.086+.269*(1-Math.cos(a))*.5
       const breadth=.076+.117*Math.sin(t*Math.PI)**1.6
       const roll=.611*Math.sin(a)+.237*Math.sin(a-.35)
       return [sign*(reach+.026*Math.cos(4*u)*Math.sin(a)+.024*u),.096*(reach-.072)+u*breadth,
         .118*Math.sin(a)+.032*Math.cos(u*4+roll)+.018*u+.026*Math.sin(4*s+1.5*a)]
    }))
    const strip=mesh('satinTail'+sign,()=>grid(14,18,(s,t)=>{
       const u=2*s-1
       const end=(sign<0?.59:.495)-.072*(1-Math.abs(u))
       return [sign*(.061+.148*t+.097*u+.017*Math.sin(t*6)),.026-end*t+.027*u,
         -.031+.043*Math.cos(u*2+t*3)+.021*Math.sin(10*t)+.051*t+.018*u]
    }))
    put(loop,0xc41526,x,y,z,scale,scale,scale,silk,facing)
    put(strip,0x9c0c19,x,y,z,scale,scale,scale,silk,facing)
 }
 const X=x+.092*scale*Math.sin(angle),Z=z+.092*scale*Math.cos(angle)
 pillow(0xb91325,X,y,Z,.154*scale,.207*scale,.115*scale,m.silk,[.06,angle,.054,'YXZ'])
 orb(0xfbc375,X+.064*scale*Math.sin(angle),y,Z+.064*scale*Math.cos(angle),.022*scale,.022*scale,.022*scale,m.jewel)
}
export function evergreen(k){
 const {put,lump,orb,oval,bar,drum,sparkle,m}=k
 const rng=random(816495),branch=pineSpray()
 const leaf=m.light(new T.MeshStandardMaterial({roughness:.796,side:T.DoubleSide,vertexColors:true}))
 leaf.userData.noShadow=true
 const silk=new T.MeshPhysicalMaterial({roughness:.486,metalness:.08,sheen:1,sheenColor:0x95171c,sheenRoughness:.415,side:T.DoubleSide})
 m.light(silk)
 const glow=new T.MeshBasicMaterial({color:new T.Color(12.67,6.775,2.251)})
 const bauble=mesh('mercury',()=>new T.SphereGeometry(1,13,9))
 function string(x0,z0,x1,z1,y,drop,size=1,loops=1,from=true,to=false,depth=.256){
    const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx)
    const nx=-dz/len,nz=dx/len
    const point=(s,d=0,h=0)=>[x0+dx*s+d*nx,y+h-drop*4*((s*loops)%1)*(1-((s*loops)%1)),z0+dz*s+d*nz]
    const count=Math.ceil(len/(.074*size)),n=Math.ceil(len/(.149*size))
    // Each swag hangs on an S hook and a small brass wall plate.
    // Match the return to the masonry or cupboard behind this strand.
    for(let i=0;i<=loops;i++){
       const s=i/loops,level=.052*size
       const P=point(s,-depth,level)
       k.edge(0x935b2d,...P,.072*size,.144*size,.019,m.gold,[0,angle,0,'YXZ'])
       for(const sign of [-1,1])orb(0xdba155,...point(s,-depth+.011,level+sign*.053*size),.0058,.0058,.0058,m.gold)
       bar(0x865534,P,point(s,-.019,level),.0081*size,m.gold)
       if(depth>.148)bar(0x92613a,point(s,-depth,level-.051*size),point(s,-.056,level),.0053*size,m.gold)
       k.curve([[0,level,-.047],[0,level,-.013],[0,level-.021,0],[0,-.021,.005],[0,-.028,.023],[0,-.012,.034]],
            .0058,0xbb8136,...point(s),m.gold,1,[0,angle,0,'YXZ'],11)
    }
    const bark=0x14351b
    for(let i=0;i<count;i++){
       const s=(i+.5)/count,thick=(.873+rng()*.283)*size
       const tilt=Math.atan2(drop*4*(2*((s*loops)%1)-1),len/loops)
       const p=point(s)
       put(branch,[0x37652d,0x385531,0x426232,0x294627][i%4],...p,size,thick,thick,leaf,[rng()*tau,angle,tilt,'YZX'])
       lump(bark,...p,.115*size,.084*size,.088*size,m.flat,[0,angle,tilt,'YZX'])
    }
    for(let i=0;i<n;i++){
       const s=(i+.5)/n
       const a=(rng()-.633)*2.032
       const [x,Y,z]=point(s,Math.cos(a)*.133*size,Math.sin(a)*.137*size)
       const c=rng()>.73?0xffead4:0xffc77a
       oval(c,x,Y,z,.0142*size,.0173*size,.0142*size,glow)
       sparkle(x,Y,z,(.278+.13*rng())*size,.671+rng()*.328,c)
       if(i%2!==1)continue
       const R=(.039+rng()*.031)*size
       const [bx,by,bz]=point((i+.034)/n,(.127+rng()*.027)*size,-(.046+rng()*.081)*size)
       const C=[0xab1320,0xd4171e,0xffac46,0x901027,0xbf1626][(i*17)%5]
       put(bauble,C,bx,by,bz,R,R+.004,R,m.jewel)
       drum(0xffb44a,bx,by+R,bz,.26*R,.32*R,m.gold)
       bar(0x9c6129,[bx,by+R,bz],[bx-.034*nx,by+.135,bz-.034*nz],.0021,m.gold)
       if(rng()>.4)oval(0xffe4b4,bx+R*.838*nx,by+R*.528,bz+R*.838*nz,.007,.007,.007,m.lit)
    }
    for(let j=from?0:1;j<=loops-(to?0:1);j++)bow(k,silk,...point(j/loops,.219*size),angle,size)
 }
 function wreath(x,y,z,r,angle,wall){
    const size=r/.416,n=48
    const dx=Math.cos(angle),dz=-Math.sin(angle)
    const at=(a,radius=r,lift=0)=>[x+dx*radius*Math.cos(a)-dz*lift,y+radius*Math.sin(a),z+dz*radius*Math.cos(a)+dx*lift]
    // A short cantilever and concealed tie go back to the wall plate.
    const P=at(half,r+.082,-wall),Q=at(half,r+.082,-.008)
    k.edge(0x83532f,...P,.072,.225,.031,m.gold,[0,angle,0,'YXZ'])
    for(const s of [-1,1])orb(0xb27143,...at(half,r+.084+.079*s,-wall+.016),.008,.008,.008,m.gold)
    bar(0x72502d,P,Q,.011,m.gold)
    bar(0x89522e,at(half,r-.026,-wall),at(half,r+.082,-.036),.007,m.gold)
    k.ring(0xcb8754,...at(half,r+.057,.001),.032,.039,m.gold,[0,angle+half,0],2)
    k.edge(0xa40a14,...at(half,r,.014),.046,.123,.011,m.silk,[0,angle,0,'YXZ'])
    k.ring(0x193d20,x,y,z,r,r,m.flat,[0,angle,0],2)
    for(let i=0;i<n;i++){
       const a=tau*i/n
       const s=(.78+rng()*.254)*size
       const center=at(a,r+.042*size*Math.cos(i*2.428),.014*Math.cos(i*1.306))
       put(branch,[0x305b26,0x376529,0x436620,0x114320][i%4],...center,s,s,s,leaf,[rng()*tau,angle,a+half+.213,'YZX'])
       const [X,Y,Z]=at(a,r+.064*size*Math.sin(i*1.24),.104*size)
       if(i%3){
          oval(0xffdda2,X,Y,Z,.013*size,.014*size,.013*size,glow)
          sparkle(X,Y,Z,(.245+.071*rng())*size,.709,0xffc76e)
       }else{
          const R=(.038+.019*rng())*size
          put(bauble,[0xbd1d34,0xe59d31,0xc91218,0xfad499,0x850c12][i%5],X,Y,Z,R,R+.005,R,m.jewel)
          drum(0xb39140,X,Y+R,Z,.25*R,.27*R,m.gold)
          orb(0xffde8c,X-.756*R*dz,Y+.58*R,Z+.756*R*dx,.0055,.006,.005,m.pearl)
       }
    }
    bow(k,silk,...at(half,r+.012,.182*size),angle,.694*size)
    // Twin flared brass bells hang on the scarlet tie inside the branches.
    for(let s of [-1,1]){
       const h=.151*size,R=.092*size
       const v=at(s>0?0:Math.PI,.079*size,.131*size)
       const head=at(half,r*.838,.134*size)
       bar(0xa51223,head,[v[0],v[1]+h,v[2]],.0052*size,m.silk)
       k.shaped([[0,.875],[.526,.855],[.658,.562],[.734,.373],[.962,.136],[.992,.038],[.931,0],[.836,.064],[.659,.236],[.497,.429],[0,.568]],
          0xdeb153,...v,R,h,m.gold,[.167,angle,-s*.239,'YXZ'])
       orb(0x96592a,...v,.025*size,.026*size,.025*size,m.gold)
    }
 }
 string(-1.258,7.09,1.258,7.09,2.986,.15,.676,2,true,true,.282)
 string(-6.16,-6.402,6.16,-6.402,3.997,.411,.853,4,true,true)
 string(6.179,6.327,-6.179,6.327,4.027,.388,.863,4,true,true,.348)
 string(east-.447,-6.023,east-.447,6.027,3.946,.459,.915,4,false,false,.331)
 string(pass+.636,6.071,pass+.636,1.031,4.357,.357,.803,2,false,true,.527)
 string(pass+.636,-1.031,pass+.636,-6.071,4.357,.357,.803,2,true,false,.527)
 string(-4.419,-6.517,-2.594,-6.517,2.318,.162,.72,2,true,false,.148)
 // A short second swag beyond the sconce ends just over the canopy.
 string(-2.594,-6.517,-1.653,-6.517,2.318,.162,.69,1,true,false,.148)
 string(-6.391,-6.504,-4.922,-6.504,1.613,.137,.316,2,false,false,.105)
 wreath(6.461,3.47,fireplace.z,.42,-half,.155)
 wreath(.001,2.561,-6.355,.302,0,.317)
 wreath(6.786,2.461,-4.146,.341,-half,.524)
 string(6.726,-5.985,6.726,-3.767,2.572,.134,.586,2,true,true,.685)
 // A narrow sprig wraps the west jamb of the service hatch, with
 // pin lights woven between opposite ranks of short fir branches.
 bow(k,silk,-.276,1.034,6.952,.209,.126)
 const at=(u)=>[-.289+.026*Math.sin(12*u),.697+1.29*u,6.917+.032*Math.cos(12*u)]
 for(let i=0;i<62;i++){
    const p=at(i/62),q=at((i+1)/62),size=.312+.081*rng()
    bar(0x17402a,p,q,.024,m.flat)
    put(branch,[0x314121,0x165325,0x216733,0x3b5430][i%4],...p,size,size,size,leaf,[rng()*tau,-.476,1.34+.49*rng(),'YZX'])
    const [x,y,z]=p
    if(i%3===1){
       const X=x+.041*Math.sin(i*2.411),Z=z+.031+.024*rng()
       oval(0xffe7c4,X,y,Z,.0057,.0068,.0057,glow)
       sparkle(X,y,Z,.094,.788,0xffbc4c)
    }else if(i%4===0){
       const r=.017+.018*rng()
       put(bauble,i%8===0?0xb31e20:0xf48424,x,y,z+.038,r,r,r,m.jewel)
       drum(0xf7ba4d,x,y+r,z+.038,.009,.008,m.gold)
    }
 }
}
