import * as T from 'three'
import {random} from './map.js'
import {white,ink} from './kit.js'
import {oldCopper,ashlar} from '../surfaces.js'
import {bayTop,returnBay as bay,cheek,oriel,orielTop,buttress} from './roofplan.js'

function ice(){
 const frost=new T.MeshStandardMaterial({color:0x9caed1,transparent:true,opacity:.704,
     depthWrite:false,metalness:.413,roughness:.126,side:T.DoubleSide})
 frost.customProgramCacheKey=()=>'Tear'
 frost.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 crystal;\n'+s.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\ncrystal=position;')
    s.fragmentShader='varying vec3 crystal;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=normalize(vViewPosition);
      float reflectance=pow(1.-abs(dot(ray,normal)),2.79);
      vec3 glint=reflect(-ray,normal);
      float lens=pow(abs(glint.x*.864+glint.z*.497),13.);
      float lower=pow(abs(glint.x*.675-glint.z*.734),15.);
      float ripple=.713+.287*sin(61.*crystal.y+4.382*crystal.x+2.*sin(23.59*crystal.y));
      outgoingLight+=vec3(.316,.496,.951)*(reflectance*.763+.237*lens);
      outgoingLight+=vec3(1.68,1.927,2.51)*ripple*lens;
      outgoingLight+=vec3(1.369,.691,.217)*lower*.896;
      diffuseColor.a=clamp(.337+.493*reflectance+.941*lens+.617*lower,.14,.921);
      #include <opaque_fragment>
    `)
 }
 return frost
}

export function returnWindow(k,m){
 const {box,bar,oval,put,tube,range,sparkle}=k
 const {x,z,front,w,d,top,slope,axis:axis,sill}=bay
 const pi=Math.PI,seed=random(39712)
 const a=x-w*.5,b=x+w*.5,crown=23.936,R=.403
 const stone=ashlar(new T.MeshStandardMaterial())
 const ash=ashlar(new T.MeshStandardMaterial(),false)
 const metal=oldCopper(new T.MeshStandardMaterial({roughness:.304,metalness:.682}))
 const drip=ice(),warmWood=0x925639,trim=0xe6b692,walnut=0x482618,gold=0xc48741
 const extrude=(shape,depth=.052,bevel=.005)=>new T.ExtrudeGeometry(shape,{
    depth,curveSegments:28,steps:1,bevelEnabled:true,bevelSegments:2,bevelSize:bevel,bevelThickness:bevel})
 const arch=new T.Shape()
 arch.moveTo(a,22.999);arch.lineTo(b,22.999)
 arch.lineTo(b,bayTop(b));arch.lineTo(a,bayTop(a));arch.closePath()
 const hole=new T.Path()
 hole.moveTo(axis+R,sill-.02);hole.lineTo(axis+R,crown)
 hole.absarc(axis,crown,R,0,pi,false);hole.lineTo(axis-R,sill-.02);hole.closePath()
 arch.holes.push(hole)
 range(70)
 winterGarden(k,m,{ash,stone,metal,drip,extrude})
 const hh=cheek.top-23
 box(0xa29491,cheek.x,23+.5*hh,cheek.z,cheek.w,hh,cheek.d,stone)
 box(white,cheek.x,cheek.top-.015,cheek.z,cheek.w+.047,.063,cheek.d+.013,m.snow)
 box(0x413342,cheek.x,cheek.top-.084,cheek.z,cheek.w+.049,.082,cheek.d+.018,metal)
 for(const [h,dz,w,H,c] of [[.101,.018,.129,.187,0x87818a],[.227,.036,.06,.039,0xb5aeb0]]){
    box(c,cheek.x+cheek.w*.5,23+h,cheek.z,w,H,cheek.d+dz,ash)
 }
 put(extrude(arch,d,.004),0xbba897,0,0,front-d,1,1,1,stone)
 // Each voussoir has a bevel on its own four edges. The dovetailed keystone
 // projects beyond the neighbouring limestone and carries the copper drip.
 for(let i=0;i<13;i++){
    const start=i*pi/13+.004,end=(i+1)*pi/13-.004
    const block=new T.Shape(),outer=i===6?.576:.531
    for(let j=0;j<=6;j++){
       const t=start+(end-start)*j/6,u=Math.cos(t)*outer,v=Math.sin(t)*outer
       if(j===0)block.moveTo(u,v);else block.lineTo(u,v)
    }
    for(let j=6;j>=0;j--){
       const t=start+(end-start)*j/6
       block.lineTo(.412*Math.cos(t),.412*Math.sin(t))
    }
    block.closePath()
    put(extrude(block,i===6?.074:.034+.012*seed(),.0032),i===6?0xe2cab2:i%2?0xc9b69e:0xd5bda5,axis,crown,front-.009,1,1,1,ash)
 }
 const jambs=[axis-.468,axis+.468]
 for(const X of jambs){
    for(let j=0;j<3;j++){
       const h=(crown-sill)/3
       box(j===1?0xd2b9a0:0xc4ac95,X,sill+h*(j+.5),front+.011,.124,h-.004,.064,ash)
    }
    box(trim,X,crown-.014,front+.021,.162,.047,.094,ash)
    box(0xe5c8a1,X,crown-.044,front+.028,.129,.017,.094,ash)
 }
 // A proper view into the attic, masked by the real arch and sash.
 m.pane(k,axis,(sill+crown+R)*.5,front-.216,1,R*2+.012,crown+R-sill+.034,1,1.067,.046)
 box(0x48343a,axis,crown-.12,front-.243,.847,1.411,.024)
 for(const [r,f,depth,width,color] of [[.389,-.06,.086,.039,walnut],
         [.368,-.047,.041,.016,warmWood],[.354,-.043,.029,.009,gold]]){
    put(new T.TorusGeometry(r,width,12,48,pi),color,axis,crown,front+f,1,1,depth/(width*2),m.wood)
    for(let dir of [-1,1])box(color,axis+dir*r,(crown+sill)*.5,front+f,
       width*2,crown-sill,depth,m.wood)
 }
 const casing=(X,Y,W,H,Z=-.072)=>{
   box(walnut,X,Y,front+Z,W,H,.048,m.wood)
   box(0xac653b,X,Y,front+Z+.022,W*.86,H*.919,.025,m.wood)
 }
 casing(axis,crown-.244,.051,1.186)
 for(const Y of [23.532,23.862])casing(axis,Y,.732,.043)
 for(let sign of [-1,1]){
    const u=axis+sign*.026
    box(gold,u,23.655,front-.024,.019,.068,.008,'bronze')
    bar(0xc57d3f,[u,23.662,front-.021],[u+sign*.04,23.682,front+.009],.005,'bronze')
    oval(gold,u+sign*.041,23.682,front+.011,.009,.012,.01,'bronze')
    for(let Y of [23.271,23.747])tube(0x905736,axis+sign*.342,Y,front-.024,.008,.067,'bronze')
 }
 // Copper pans sit behind the mullions, in front of the room.
 const profile=new T.LatheGeometry([[0,-.023],[.057,-.023],[.067,-.022],[.073,-.016],[.077,.011],[.083,.019],[.083,.021],
    [.073,.018],[.064,-.012],[.057,-.017],[.001,-.017]].map(q=>new T.Vector2(...q)),40)
 for(let j=0;j<3;j++){
    const X=axis+[-.199,.109,.261][j],Y=[23.727,23.644,23.691][j],Z=front-.161
    const s=j===1?.849:j===0?1.28:.773
    put(profile,0xcc7148,X,Y,Z,s,s,s,metal,[-pi*.488,.29*(j-1),.128])
    const high=Y+.087+.269*s
    bar(ink,[X,Y+.063*s,Z],[X+.023,high,Z],.0082,metal)
    put(new T.TorusGeometry(.019,.0039,8,14),gold,X+.023,high,Z,1,1,1,'bronze')
    bar(0xa66c3d,[X+.021,high,Z],[X+.021,crown+.088,Z-.013],.0029,'bronze')
 }
 bar(gold,[axis-.32,crown+.089,front-.173],[axis+.318,crown+.089,front-.173],.009,'bronze')
 sparkle(axis,23.684,front+.094,2.378,.318,0xff9944)
 // Pied de fenêtre. A dark undercut and the wide stones catch the snow.
 for(const [y,W,H,D,c] of [[23.026,1.005,.078,.314,0xb19786],[23.072,1.12,.031,.415,0x645361],[23.091,1.124,.024,.437,0xb8a69c]]){
    box(c,axis,y,front+.131,W,H,D,ash)
 }
 const angle=Math.atan(slope),L=Math.hypot(1,slope)
 for(const [width,height,t,mat,c] of [[.083,-.091,.086,m.wood,walnut],[.112,-.033,.039,metal,ink],
       [.173,.021,.074,metal,0x634a44],[.172,.103,.066,m.snow,white]]){
    box(c,x,top+height,z,(w+width)*L,t,d+width,mat,[0,0,angle])
 }
 const endX=b+.062,frontZ=front+.119
 const point=(u,v=0)=>[u,bayTop(u)-.031+v,frontZ]
 const first=point(a-.055),last=point(endX)
 const pipeWidth=.061
 const conduit=new T.CylinderGeometry(pipeWidth,pipeWidth,1,44)
 const line=(A,B)=>{
    const p=new T.Vector3(...A),q=new T.Vector3(...B)
    const mid=p.clone().lerp(q,.5)
    const G=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),q.clone().sub(p).normalize())
    put(conduit,0x92614a,mid.x,mid.y,mid.z,1,p.distanceTo(q),1,metal,G)
 }
 line(first,last);line([endX,last[1],front-d-.065],last)
 oval(0x815341,...last,.068,.066,.069,metal)
 const brass=new T.TorusGeometry(.0621,.0055,8,26)
 for(let j=0;j<6;j++){
    const q=a+.075+j*(w-.086)/5
    put(brass,0xb4805b,...point(q),1,1,1,metal,[0,pi/2,angle,'ZYX'])
    box(0x945b3d,q,bayTop(q)+.039,front+.037,.051,.062,.166,metal,[0,0,angle])
 }
 for(let j=0;j<18;j++){
    const q=a-.031+j*(w+.054)/17
    oval(white,q,bayTop(q)+.058,front+.104,.127,.022+.026*seed(),.047,m.snow,[0,.021,angle,'ZYX'])
 }
 // Scalloped feet, changing radius and a clear droplet at the tip.
 const iceForm=new T.LatheGeometry([[.02,-1],[.121,-.983],[.123,-.932],
    [.201,-.771],[.288,-.66],[.337,-.54],[.387,-.48],[.412,-.446],
    [.455,-.32],[.511,-.269],[.592,-.159],[.806,-.078],[1.174,-.023],[1.236,0]]
    .map(p=>new T.Vector2(...p)),16)
 for(const [q,h] of [[-1.985,.493],[-1.343,.378],[-1.447,.246],[-1.819,.087],[-.804,.139]]){
    const count=2+Math.floor(seed()*4)
    for(let j=0;j<count;j++){
       const u=q+j*.027,Y=bayTop(u)-.079,H=j===0?h:(.034+seed()**2*h*.627),r=.007+.026*Math.sqrt(H)
       const Z=front+.133+seed()*.024
       put(iceForm,0xd8eaff,u,Y,Z,r,H,r,drip,[.017*seed(),seed(),.012-seed()*.024])
       oval(0xd0e5ff,u,Y+.024,Z,1.36*r,.046,1.29*r,drip)
       if(h>.23&&j===0)oval(0xe8f8ff,u,Y-H,Z,.0042,.0081,.0042,drip)
    }
 }
 range(0)
}

// A lit, inhabited bay on the long side of the mansard. The near side
// lights share the parallax room renderer with the arched end window.
function winterGarden(k,m,{ash,stone,metal,drip,extrude}){
 const {put,box,oval,bar,sparkle}=k
 const {x,w,back,front,top,slope,sill,axis}=oriel
 const l=x-w/2,r=x+w/2,z=(back+front)*.5,d=front-back
 const radius=.236,crown=23.659,rng=random(340207)
 const oak=0x58231a,honey=0xaf6041,brass=0xc9974c,cream=0xdccab1
 const opening=new T.Shape()
 opening.moveTo(l,23);opening.lineTo(r,23);opening.lineTo(r,orielTop(r));opening.lineTo(l,orielTop(l));opening.closePath()
 const hole=new T.Path()
 hole.moveTo(axis-radius,sill-.02);hole.lineTo(axis+radius,sill-.02);hole.lineTo(axis+radius,crown)
 hole.absarc(axis,crown,radius,0,Math.PI,false);hole.closePath()
 opening.holes.push(hole)
 put(extrude(opening,.145,.003),0xc6b3a2,0,0,front-.145,1,1,1,stone)
 box(0x665257,x,23.58,z-.097,w-.158,1.183,d-.207,stone)
 box(cream,x,23.584,back-.012,w-.036,1.176,.036,ash)
 // A triangular masonry fillet closes the rake over the side lights.
 const wedge=new T.Shape()
 wedge.moveTo(l,24.062);wedge.lineTo(r,24.062);wedge.lineTo(r,orielTop(r));wedge.lineTo(l,orielTop(l));wedge.closePath()
 put(extrude(wedge,d-.151,.002),0xb39f91,0,0,back,1,1,1,stone)
 const columns=[back+.146,z,front-.146]
 box(cream,r-.049,23.182,z,.098,.364,d-.117,ash)
 for(const p of columns){
    box(0xb6a494,r-.049,23.719,p,.101,.744,.191,ash)
    for(let j=0;j<4;j++){
       box(j===1?0xbaa996:0xcfc3b6,r+.004,23.445+j*.177,p,.032,.176,.178,ash)
    }
 }
 for(const [i,p] of [(z+columns[0])*.5,(z+columns[2])*.5].entries()){
    const span=(front-back)*.5-.302
    m.pane(k,r-.041,23.707,p,1,span,.716,i,1.019,.19,true)
    for(const t of [-1,1]){
       box(oak,r-.024,23.709,p+t*(span-.031)*.5,.056,.74,.057,m.wood)
       box(honey,r+.004,23.709,p+t*(span-.069)*.5,.021,.733,.013,m.wood)
    }
    box(0x8a4633,r-.018,23.709,p,.029,.74,.033,m.wood)
    box(honey,r-.017,23.786,p,.052,.037,span,m.wood)
    box(cream,r-.013,23.358,p,.145,.061,span+.098,ash)
 }
 const tall=crown+radius-sill
 m.pane(k,axis,sill+tall*.5,front-.071,1,radius*2+.011,tall+.039,0,1.481,.331)
 for(const [R,dz,size,col,mat] of [[.291,-.011,.051,cream,ash],[.237,-.036,.026,oak,m.wood],[.214,-.024,.007,brass,metal]]){
    put(new T.TorusGeometry(R,size,10,54,Math.PI),col,axis,crown,front+dz,1,1,1,mat)
    for(const side of [-1,1])box(col,axis+side*R,(sill+crown)/2,front+dz,size*2,crown-sill,size*2,mat)
 }
 box(0xe2c7a6,axis,crown+.301,front+.022,.114,.15,.103,ash)
 for(let i=-1;i<=1;i++){
    const X=axis+i*.136
    box(oak,X,sill+.392,front-.032,.023,.79,.043,m.wood)
    box(honey,X+.003,sill+.392,front-.003,.011,.789,.017,m.wood)
 }
 for(const y of [23.409,crown]){
    box(oak,axis,y,front-.023,.466,.035,.061,m.wood)
    box(honey,axis,y+.012,front+.007,.464,.009,.012,m.wood)
 }
 for(let i=-1;i<=1;i+=2){
    bar(brass,[axis,23.537,front+.013],[axis+i*.061,23.558,front+.024],.008,metal)
    oval(brass,axis+i*.055,23.558,front+.025,.014,.01,.009,metal)
 }
 for(const [col,dy,h,W,D] of [[0xb3a08f,-.092,.065,.716,.296],[0x7b6877,-.044,.031,.774,.361],[0xd5bd9c,-.0165,.033,.802,.381]]){
    box(col,axis+.166,sill+dy,front+.134,W*.429,h,D,ash)
 }
 sparkle(axis,23.585,front+.017,.847,.185,0xffb15a)
 // The west side of the opening is recessed into a much deeper pier.
 // A cook has hung two copper lids just behind the lower sash.
 const small=new T.TorusGeometry(1,.052,8,24)
 for(const [i,u] of [-.008,.154].entries()){
    const X=axis+u,Y=23.346-.049*i,v=front-.052,R=.061+.003*i
    bar(0x794234,[X,Y,v],[X,23.531-.019*i,v],.007,metal)
    oval(0x97452b,X,Y,v,R,R,.013,metal)
    put(small,0xe7a75d,X,Y,v+.009,R,R,R,metal)
    oval(brass,X,Y,v+.014,.014,.015,.006,metal)
 }
 // Folded copper lip, collars, alternating slates and the cap of snow.
 const rise=Math.atan(slope),length=Math.hypot(1,slope)
 const lid=[0,0,rise]
 for(const [dy,h,W,D,mat,col] of [[-.042,.081,.073,.087,m.wood,oak],[.006,.035,.163,.192,metal,0x68413b],[.058,.077,.157,.19,m.snow,white]]){
    box(col,x,top+dy,z,(w+W)*length,h,d+D,mat,lid)
 }
 const edge=(u,v)=>[u,orielTop(u)-.043,v]
 const b=r+.082,F=front+.098
 bar(0xb77a4c,edge(l-.063,F),edge(b,F),.052,metal)
 bar(0x895748,edge(b,F),edge(b,back-.093),.053,metal)
 oval(0x815543,...edge(b,F),.058,.056,.058,metal)
 const strap=new T.TorusGeometry(.052,.0054,8,20)
 const drop=new T.LatheGeometry([[0,-1],[.208,-.966],[.37,-.429],[.614,-.18],[1,0]].map(p=>new T.Vector2(...p)),17)
 for(let i=0;i<=21;i++){
    const t=i/21
    const X=t<=.38?l+(b-l)*t/.38:b,Z=t<=.38?F:F-(d+.19)*(t-.38)/.62
    const Y=orielTop(X)
    if(i%2===0)put(strap,brass,X,Y-.042,Z,1,1,1,metal,t<=.38?[0,Math.PI*.5,rise,'ZYX']:null)
    oval(white,X,Y+.033,Z,.084+.07*rng(),.034+rng()*.043,.102+.072*rng(),m.snow,lid)
    if(rng()>.56)continue
    const h=.072+rng()**2*.306
    for(let j=0;j<3;j++){
       const H=j===0?h:h*(.217+.531*rng()),R=.008+.018*rng()
       const u=X+(t<.38?.029*j:.007),v=Z+(t>.38?-.027*j:.004)
       put(drop,0xc4d9ff,u,Y-.086,v,R,H,R,drip,[.023*rng(),0,.017*rng()])
       if(H>.205)oval(0xd6eaff,u,Y-.086-H,v,.0037,.007,.0044,drip)
    }
 }
 const {l:L,r:R,n:N,s:S}=buttress
 const mid=(L+R)*.5,depth=S-N,Z=(N+S)*.5,T0=orielTop(mid)
 const shape=new T.Shape()
 shape.moveTo(L,22.995);shape.lineTo(R,22.995);shape.lineTo(R,orielTop(R));shape.lineTo(L,orielTop(L));shape.closePath()
 put(extrude(shape,depth,.002),0x938690,0,0,N,1,1,1,stone)
 for(let i=0;i<=5;i++){
    const y=23.118+i*.219,c=i%3===1?0x827881:0x998b8b
    const w0=i%2===1?.421:.289
    box(c,R-w0*.5+.001,y,S-.043,w0,.216,.096,ash)
    box(c,R-.046,y,S-.398,.114,.216,.598,ash)
    box(0x716575,R-.173,y-.109,S+.001,.361,.0026,.006,ash)
 }
 for(const [H,h,w0,c] of [[.129,.259,.068,0x746774],[.264,.027,.047,0xb69d87],[.295,.033,.023,cream]]){
    box(c,mid,23+H,Z,R-L+w0,h,depth+w0,ash)
 }
 for(const [dy,h,W,D,mat,col] of [[-.039,.073,.072,.054,m.wood,oak],[.008,.031,.119,.139,metal,0x714038],[.059,.104,.14,.167,m.snow,white]]){
    box(col,mid,T0+dy,Z,(R-L+W)*length,h,depth+D,mat,lid)
 }
 const E=R+.069,V=S+.091
 bar(0x9d643c,edge(L-.082,V),edge(E,V),.053,metal)
 bar(0x8c5745,edge(E,V),edge(E,N+.163),.047,metal)
 for(const [index,X] of [L+.026,mid+.127,E-.249,E-.088,E].entries()){
    const y=orielTop(X)
    put(strap,brass,X,y-.048,V,1,1,1,metal,[0,Math.PI*.5,rise,'ZYX'])
    if(index===3)continue
    const H=[.173,.321,.217,.151,.147][index]
    for(let j=0;j<3;j++){
       const h=j?(.14+.43*rng())*H:H,r=.014+rng()*.008
       put(drop,0xd3e7fa,X-.032*j,y-.066,V+.026,r,h,r,drip,[.017*rng(),0,.029*rng()])
       oval(0xc0daff,X-.032*j,y-.069,V+.026,.021,.018,.026,drip)
    }
 }
}
