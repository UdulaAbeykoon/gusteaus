import * as T from 'three'
import {cordage} from './cordage.js'
import {buffet} from './banquette.js'
import {kit} from './kit.js'
import {texture} from './materials.js'
import {bevel,turn,reed,coil,pipe,gilts,moss} from './candelabra.js'
import {cabin,bridgeHouse,lounge,beamAt,crownAt,stack,tide,railStops,alongRail,gangway,offsetAt} from './mooring.js'
import {seine,berth} from './seine.js'
const tau=Math.PI*2,half=Math.PI*.5
const {x:X,y:Y,z:Z,length,beam}=berth,L=length*.5,R=beam*.5
const indigo=0x18273c,oxford=0x283541,scarlet=0x9b2634,mahogany=0x844329,oak=0xb7733d,ivory=0xfff0cd,brass=0xffc96d
const circle=(n=24)=>new T.CylinderGeometry(1,1,1,n)
const metal=(roughness,metalness,envMapIntensity=1)=>new T.MeshStandardMaterial({roughness,metalness,envMapIntensity})
function surface(U,V,point,reverse=false){
 const xyz=[],uv=[],ids=[],g=new T.BufferGeometry()
 for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
    const [x,y,z,u,v]=point(i/U,j/V,i,j)
    xyz.push(x,y,z);uv.push(u??i/U,v??j/V)
    if(i&&j){
       const d=i+j*(U+1),a=d-U-2,b=a+1,c=d-1
       if(reverse)ids.push(a,b,c,c,b,d)
       else ids.push(a,c,b,b,c,d)
    }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals()
 return g
}
function makeDeck(m,wood){
 const mat=new T.MeshStandardMaterial({roughness:.367,metalness:.121,normalMap:wood.normalMap,normalScale:new T.Vector2(.683,.699),map:wood.map,envMapIntensity:1.086})
 mat.customProgramCacheKey=()=>'teck'
 mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 deck;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndeck=position;')
    shader.fragmentShader='varying vec3 deck;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       float plank=floor(deck.z/.119);
       vec2 panel=vec2(deck.x+plank*3.117,deck.z)/vec2(4.629,.119);
       vec2 st=fract(panel),seam=min(st,1.-st)*vec2(4.629,.119);
       float edge=min(seam.x,seam.y);
       float join=smoothstep(.00079,.00228+min(.0023,fwidth(edge)),edge);
       vec2 bolt=abs(seam-vec2(.043,.027));
       float nail=1.-smoothstep(.0018,.0044+min(.008,fwidth(seam.y)),length(bolt));
       float inside=(1.-smoothstep(1.947,2.172,abs(deck.z)))*(1.-smoothstep(6.413,6.712,abs(deck.x)));
       float lane=abs(deck.z);
       float beamLight=pow(.54+.416*cos(deck.x*2.586),3.)*exp(-lane*.72);
       diffuseColor.rgb*=vec3(2.03,1.472,1.038)*(.216+.784*join)*(.966+.114*sin(plank*87.63));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.471,.246,.053),nail);
       float leg=length(vec2(mod(deck.x+1.215,2.43)-1.215,lane-1.071));
       float shadow=(smoothstep(1.43,1.647,lane)*.92+exp(-abs(lane-1.51)*9.74)*.481)*inside;
       shadow+=inside*(1.-smoothstep(.161,.273,leg))*.675;
       shadow+=inside*.296*(1.-smoothstep(.239,.448,leg));
       diffuseColor.rgb*=1.-min(.79,shadow);
    `).replace('#include <normal_fragment_maps>',`
       #include <normal_fragment_maps>
       roughnessFactor=clamp(.492-.089*inside-.1*beamLight+.194*(1.-join),.212,.701);
    `).replace('#include <opaque_fragment>',`
       outgoingLight*=1.-inside*.33;
       outgoingLight+=diffuseColor.rgb*vec3(1.,.483,.176)*(.273+inside*(1.162+.783*beamLight));
       outgoingLight+=vec3(.154,.064,.022)*inside*beamLight;
       #include <opaque_fragment>
    `)
 }
 return mat
}
function hull(k,m,scans){
 const {put,box,bar,tube,oval}=k
 const deck=surface(126,24,(u,v)=>{
    const x=(2*u-1)*L,z=(2*v-1)*beamAt(x)
    return [x,0,z,x*.372,z*.768]
 })
 put(deck,0xffe8c1,0,0,0,1,1,1,makeDeck(m,scans.wood))
 // Each strake is swept along the changing half beam and the rake at
 // either end. The chine rounds away beneath the water line.
 const moulding=[
   [0,.986,oxford],[-.027,.992,mahogany],[-.043,1,oak],[-.072,1.004,brass],[-.085,1.003,oxford],
   [-.114,1,ivory],[-.174,1,indigo],[-.413,.987,brass],[-.469,.987,indigo],
   [-.564,.982,0x35475d],[-.605,.984,indigo],[-1.342,.941,ivory],[-1.416,.934,scarlet],
   [-1.793,.881,0x7f312b],[-1.94,.83,0x653733],[-2.29,.611,0x312133],[-2.48,.04,0x302637]
 ]
 const bottom=new T.MeshStandardMaterial({roughness:.297,metalness:.389,side:T.DoubleSide,envMapIntensity:1.37,vertexColors:true})
 for(const s of [-1,1]){
    const colors=[],positions=[],uv=[],idx=[]
    for(let j=0;j<moulding.length-1;j++)for(let i=0;i<=94;i++){
       const q=i/94,x=(2*q-1)*L
       const c=new T.Color(moulding[j][2])
       const first=positions.length/3
       for(let t=0;t<2;t++){
          const [y,k]=moulding[j+t]
          const rake=x<0?1-Math.abs(y)*.044:1-Math.abs(y)*.029
          positions.push(x*(1-(1-rake)*Math.abs(x/L)**5),y,s*beamAt(x)*k)
          uv.push(x,y);colors.push(c.r,c.g,c.b)
       }
       if(i>0){
          if(s>0)idx.push(first-2,first-1,first,first-1,first+1,first)
          else idx.push(first-2,first,first-1,first-1,first,first+1)
       }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
    put(g,0xffffff,0,0,0,1,1,1,bottom)
    for(let i=-9;i<=10;i++){
       const x=i*.985,z=s*beamAt(x)*.972,y=-.947
       const face=[half,0,0]
       tube(0x13202d,x,y,z,.204,.08,m.black,face)
       put(reed,gilts,x,y,z+s*.058,.188,.188,.344,m.brass)
       tube(i%3?0xffc47e:0x28334c,x,y,z+s*.043,.161,.011,i%3?m.wick:m.glass,face)
       for(let j=0;j<8;j++)oval(0x7a4c29,x+.188*Math.cos(j*tau/8),y+.188*Math.sin(j*tau/8),z+s*.077,.01,.01,.01,m.brass)
    }
    for(let i=-42;i<=42;i++){
       const x=i*.254
       for(const y of [-.232,-1.257])oval(0x677681,x,y,s*beamAt(x)*(y< -1?.948:.996),.016,.016,.017,m.black)
    }
    for(let j of [-9.42,-6.677,-3.313,0,3.313,6.677,10.479]){
       const z=s*(beamAt(j)+.071)
       put(m.fender,0x27242b,j,-.614,z,.147,.827,.147,m.black,[0,0,.128])
       bar(0xc7b99a,[j-.051,-.186,z],[j-.161,.185,z-s*.198],.014,m.line)
    }
 }
 // Turn the planks around each end. Match every belt at the stem and
 // at the transom, including the narrow strip along the water line.
 for(const s of [-1,1]){
    const g=new T.BufferGeometry(),positions=[],colors=[],idx=[]
    const end=s*L,hw=beamAt(end)
    for(let j=0;j<moulding.length-1;j++){
       const c=new T.Color(moulding[j][2])
       for(let i=0;i<=12;i++){
          const t=i/6-1,a=positions.length/3
          for(let k=0;k<2;k++){
             const [y,r]=moulding[j+k]
             const u=end*(1-Math.abs(y)*(end<0?.044:.029))
             positions.push(u+s*Math.min(.131,.644*hw)*(1-t*t)*Math.min(1,-y*5.73),y,t*hw*r)
             colors.push(c.r,c.g,c.b)
          }
          if(i)idx.push(a-2,a,a-1,a-1,a,a+1)
       }
    }
    g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
    put(g,0xffffff,0,0,0,1,1,1,bottom)
 }
}

function promenade(k,m){
 const {put,bar,box,tube,oval}=k
 const rail=0x273a4a
 for(const {x,z,side:s,last,next} of railStops){
    if(alongRail(x,s)){
       tube(rail,x,.469,z,.026,.937,m.black)
       tube(gilts,x,.749,z,.029,.053,m.brass)
       tube(gilts,x,.071,z,.047,.112,m.brass)
       oval(brass,x,.941,z,.041,.041,.041,m.brass)
    }
    if(!last&&alongRail(x+.35,s)){
       const u=next,v=s*(beamAt(u)-.075)
       for(const h of [.114,s>0&&(Math.abs(x+11.9)<.06||x>12&&x<13)?.633:.452,.814,.91,.96]){
          const color=h===.96?oak:h===.91?mahogany:rail
          bar(color,[x,h,z],[u,h,v],h>.9?.036:.011,h>.9?m.wood:m.black)
       }
    }
 }
 for(const x of [-L,L]){
    const r=beamAt(x)-.075
    for(const h of [.114,.452,.814,.938])bar(h>.9?oak:rail,[x,h,-r],[x,h,r],h>.9?.041:.014,m.black)
 }
 for(const s of [-1,1])for(const x of [-10.957,-7.33,7.097,10.966,13.019]){
    if(!alongRail(x,s))continue
    const z=s*(beamAt(x)-.431)
    tube(oxford,x,.032,z,.158,.064,m.black)
    tube(moss,x,.197,z,.084,.318,m.brass)
    bar(brass,[x-.131,.307,z],[x+.131,.307,z],.024,m.brass)
    tube(brass,x,.361,z,.114,.036,m.brass)
    for(let i=0;i<4;i++)put(reed,0xd0b675,x,.072+.021*i,z,.105,.105,.149,m.line,[half,0,0])
 }
 for(const x of [-9.672,11.481])for(const s of [-1,1]){
    const z=s*(x<0?1.428:1.577)
    for(const t of [-1,1]){
       const u=x+t*.701
       put(bevel,oxford,u,.211,z,.074,.393,.454,m.black)
       bar(gilts,[u,.369,z+.196*s],[u,.873,z+.323*s],.034,m.brass)
       for(const a of [-1,1])tube(gilts,u,.054,z+a*.17,.057,.108,m.brass)
    }
    for(let i=0;i<5;i++)put(bevel,i%2?mahogany:oak,x,.412,z+(i-2)*.102,1.84,.051,.092,m.wood)
    for(let i=0;i<4;i++)put(bevel,i%2?oak:mahogany,x,.494+.104*i,z+(.216+i*.019)*s,1.845,.092,.049,m.wood,[.146*s,0,0])
 }
}
function saloon(k,m){
 const {box,put,bar,tube,oval,sparkle}=k
 const {w,d,h,r}=cabin
 const dine=buffet(k,m,surface)
 const hw=w*.5,hd=d*.5
 // Cambered white roof floats just over the varnished clerestory.
 const roof=surface(14,27,(u,v)=>{
    const z=(v-.5)*(d+.374);return [(u-.5)*(w+.467),crownAt(z),z]
 })
 put(roof,ivory,0,0,0,1,1,1,m.canvas)
 const slat=(x,y,z,w,h,d,paint=mahogany,mat=m.wood)=>put(bevel,paint,x,y,z,w,h,d,mat)
 const banner=texture(1024,160,(ctx,W,H)=>{
    ctx.fillStyle='#142236';ctx.fillRect(0,0,W,H)
    ctx.strokeStyle='#b99061';ctx.lineWidth=5;ctx.strokeRect(8,8,W-16,H-16)
    ctx.fillStyle='#ffe4a1';ctx.textAlign='center';ctx.font='87px Didot,Georgia,serif'
    ctx.fillText('A U R O R E',W*.5,114,W*.75)
    for(let j of [-1,1]){
       const x=W/2+j*W*.39
       ctx.beginPath();ctx.arc(x,80,18,0,tau);ctx.stroke()
       ctx.beginPath();ctx.moveTo(x,46);ctx.lineTo(x,118);ctx.stroke()
    }
 })
 const badge=new T.MeshStandardMaterial({map:banner,emissiveMap:banner,emissive:0xffb655,emissiveIntensity:.632,roughness:.439})
 const glass=0xffd39d
 for(const s of [-1,1]){
    const z=hd*s
    box(mahogany,0,.334,z,w,.665,.109,m.wood)
    box(mahogany,0,2.084,z,w,.313,.114,m.wood)
    slat(0,2.196,z+s*.087,w+.397,.177,.187,ivory,m.enamel)
    slat(0,2.303,z+s*.115,w+.488,.068,.174,indigo,m.black)
    for(const y of [.092,.593,.712,1.619,1.899,2.089]){
       slat(0,y,z,w+.069,.056,.16,y===1.619?oak:mahogany)
       if(y!==1.619)slat(0,y+.029,z,w+.091,.009,.174,brass,m.brass)
    }
    for(let i=0;i<=16;i++){
       const x=w*(i/16-.5),a=x+w/32
       slat(x,1.297,z,.084,1.37,.136)
       slat(x,1.336,z+.071*s,.049,1.407,.039,oak)
       if(i===16)continue
       slat(a,.337,z+s*.064,.686,.409,.036,oak)
       slat(a,.343,z+s*.083,.573,.312,.021,mahogany)
       box(glass,a,1.18,z,.747,.841,.016,m.glass)
       box(0xfcb068,a,1.754,z,.73,.222,.019,m.amber)
       for(let j of [-1,1]){
          slat(a+j*.347,1.181,z,.016,.876,.061,gilts,m.brass)
          slat(a+j*.17,1.758,z,.014,.227,.053,gilts,m.brass)
       }
       oval(gilts,a,.311,z+.098*s,.031,.031,.012,m.brass)
    }
    box(0xffffff,0,2.197,z+s*.192,2.13,.337,.027,badge,s<0?[0,Math.PI,0]:null)
    // Raised oval lifesavers with separate bindings and safety line.
    for(const x of [-5.041,4.983]){
       const u=z+s*.201
       put(m.life,0xd73d1d,x,.957,u,.368,.368,.368,m.enamel)
       put(coil,ivory,x,.957,u,.504,.504,.504,m.line)
       for(let i=0;i<4;i++){
          const a=(i+.5)*half,c=Math.cos(a),d=Math.sin(a)
          put(bevel,ivory,x+c*.369,.957+d*.369,u,.193,.154,.183,m.canvas,[0,0,a])
          bar(0xddceaf,[x+c*.419,.957+d*.419,u],[x+c*.499,.957+d*.499,u],.019,m.line)
       }
    }
    const wall=s*hw
    for(const q of [-1,1]){
       const t=q*(hd+r)*.5
       box(mahogany,wall,.352,t,.133,.704,hd-r,m.wood)
       box(glass,wall,1.355,t,.018,1.332,hd-r,m.glass)
       for(const z of [q*(r+.044),t,q*hd])slat(wall,1.32,z,.146,1.49,.073)
       for(const y of [.676,1.624,1.989])slat(wall,y,t,.163,.054,hd-r)
       slat(wall,1.062,q*r,.18,2.121,.043,brass,m.brass)
       slat(wall,1.166,q*(r+.115),.166,1.883,.174,oak)
    }
    box(mahogany,wall,2.129,0,.158,.219,d,m.wood)
    slat(wall,2.289,0,.338,.169,d+.386,ivory,m.enamel)
    slat(wall,2.369,0,.34,.074,d+.386,indigo,m.black)
    box(0xffffff,wall+s*.18,2.26,0,1.919,.263,.033,badge,[0,half*s,0])
 }
 box(0x915438,0,2.209,0,w,.087,d,m.wood)
 for(const x of lounge){
    slat(x,2.143,0,.083,.093,d,mahogany)
    tube(gilts,x,2.028,0,.023,.218,m.brass)
    tube(brass,x,1.934,0,.166,.012,m.brass)
    oval(0xffefa9,x,1.873,0,.131,.105,.131,m.wick)
    sparkle(x,1.863,0,1.427,.623,0xffc364)
    for(const s of [-1,1])dine(x,s)
 }
}

function topside(k,m){
 const {put,box,bar,tube,sparkle,oval}=k
 const {x,w,d,h}=bridgeHouse,Y=cabin.h
 box(mahogany,x,Y+.441,0,w,.971,d,m.wood)
 box(mahogany,x,Y+h-.087,0,w,.207,d,m.wood)
 box(ivory,x,Y+h+.063,0,w+.177,.108,d+.169,m.enamel)
 for(let s of [-1,1]){
   const r=s*w*.5
   for(let i=-2;i<=2;i++){
      box(mahogany,x+r,Y+1.451,d*i/4,.116,1.138,.071,m.wood)
      box(mahogany,x+w*i/4,Y+1.451,s*d*.5,.074,1.138,.106,m.wood)
      if(i<2){
         box(0xffc579,x+r,Y+1.473,d*(i+.5)/4,.032,1.161,d/4-.048,m.amber)
         box(0xffc579,x+w*(i+.5)/4,Y+1.473,s*d*.5,w/4-.047,1.161,.031,m.amber)
      }
   }
   box(0xb76e34,x,Y+.896,s*d*.5,w+.056,.079,.153,m.wood)
   box(0xb76e34,x+r,Y+.896,0,.151,.079,d+.049,m.wood)
   for(let i=-1;i<2;i++)put(bevel,oak,x+i*.96,Y+.479,s*(d*.5+.006),.853,.611,.039,m.wood)
   oval(s<0?0xf34736:0x3bca79,x-.777,Y+h+.27,s*1.336,.093,.158,.093,m.wick)
   tube(oxford,x-.777,Y+h+.149,s*1.336,.131,.086,m.black)
   sparkle(x-.777,Y+h+.278,s*1.336,1.34,.619,s<0?0xff3d21:0x43e97c)
 }
 const fire=Y+3.741
 for(const [r,h,t,c,mat] of [
    [.769,.31,.092,oxford,m.black],[.618,.211,.318,gilts,m.brass],[.569,3.261,1.979,indigo,m.black],
    [.583,.527,2.772,scarlet,m.enamel],[.598,.059,2.489,brass,m.brass],
    [.598,.059,3.053,brass,m.brass],[.632,.151,3.641,oxford,m.black],
    [.555,.012,3.717,0x11121a,m.black]
 ])put(m.round,c,stack,Y+t,0,r,h,r,mat)
 for(const s of [-1,1]){
    for(const a of [-1,1])bar(oxford,[stack+s*.401,fire-.217,a*.418],[stack+s*2.789,Y-.061,a*1.912],.017,m.black)
    // Swan-neck cowls on either side of the boiler.
    put(m.duct,ivory,stack+.91,Y-.071,1.124*s,1,1,1,m.enamel)
    tube(0x97301e,stack+.476,Y+.847,1.124*s,.221,.021,m.velvet,[0,0,half])
    put(reed,gilts,stack+.49,Y+.847,1.124*s,.237,.237,.237,m.brass,[0,half,0])
 }
 for(let i=0;i<9;i++){
    bar(brass,[stack+.611,Y+.278+i*.338,-.203],[stack+.611,Y+.278+i*.338,.203],.018,m.brass)
 }
 for(let s of [-1,1])bar(oxford,[stack+.611,Y+.241,s*.204],[stack+.611,fire-.303,s*.204],.026,m.black)
 tube(mahogany,-12.971,1.036,0,.042,2.073,m.wood)
 oval(0xffce7b,-12.971,2.196,0,.126,.149,.126,m.wick)
 sparkle(-12.971,2.197,0,1.877,.865)
 tube(mahogany,12.422,1.643,0,.052,3.29,m.wood)
 oval(brass,12.422,3.32,0,.074,.09,.074,m.brass)
 // The ensign is a subdivided cloth mesh held along its leading edge.
 const banner=surface(32,18,(u,v)=>[u*1.777,.947*v,0],true)
 const flag=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:{value:0}},
 vertexShader:`uniform float time;varying vec2 t;varying vec3 pp;
 void main(){
    vec3 p=position;
    float a=uv.x*9.41-time*4.3+uv.y*.53;
    p.z=uv.x*(.267*sin(a)-.091*sin(.77*a+3.*uv.y));
    p.y+=uv.x*(.117*sin(a*.74-1.48)-.287);
    p.x*=.925+.059*cos(a*.623);
    pp=p;t=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`varying vec2 t;varying vec3 pp;
 void main(){
    vec3 cloth=t.x<.3333?vec3(.021,.094,.373):t.x<.6666?vec3(.951,.923,.849):vec3(.833,.048,.037);
    vec3 n=normalize(cross(dFdx(pp),dFdy(pp)));
    gl_FragColor=vec4(cloth*(.366+.573*abs(dot(n,vec3(.531,.684,.5)))),1.);
 }`})
 const cloth=new T.Mesh(banner,flag)
 cloth.position.set(12.481,2.23,0);cloth.frustumCulled=false;k.root.add(cloth)
 return flag.uniforms.time
}

function ramp(shore,m){
 const {x,a,b,w}=gangway,L=b-a
 const group=new T.Group()
 group.name='Passerelle';shore.add(group)
 const k=kit(group),{box,bar,tube}=k
 for(let i=0;i<24;i++){
    const z=(i+.5)*L/24
    box(i%3===2?mahogany:oak,0,-.027,z,w-.026,.054,L/24-.003,m.wood)
    if(i%4===1)box(gilts,0,.002,z,w-.023,.004,.021,m.brass)
 }
 for(const s of [-1,1]){
    const u=s*(w*.5-.043)
    box(oxford,u,-.082,L*.5,.117,.14,L,m.black)
    for(let j=0;j<6;j++){
       const z=(j+.5)*L/6
       tube(oxford,u,.516,z,.022,1.042,m.black)
       tube(gilts,u,.87,z,.029,.079,m.brass)
    }
    for(const y of [.181,.521,1.035])bar(y===1.035?mahogany:gilts,[u,y,0],[u,y,L],y===1.035?.036:.014,y===1.035?m.wood:m.brass)
 }
 const update=k.close()
 group.position.set(X+x,0,Z+a)
 return (f,night)=>{
    const y=Y+.012+offsetAt(f,X+x,Z+a)
    group.position.y=y
    group.rotation.x=Math.atan((y-seine.quay-.012)/L)
    group.scale.z=1/Math.cos(group.rotation.x)
    update(group.position,night)
 }
}
export function bateau(parent,map,scans){
 const group=new T.Group()
 group.name='Aurore';parent.add(group)
 group.position.set(X,Y,Z)
 const k=kit(group)
 k.root=group
 const wood=metal(.369,.163),enamel=metal(.354,.272)
 const glass=new T.MeshStandardMaterial({color:0xfdd19b,emissive:0xff963f,emissiveIntensity:.252,roughness:.134,
    metalness:.317,envMapIntensity:1.572,transparent:true,opacity:.244,side:T.DoubleSide,depthWrite:false})
 const amber=new T.MeshStandardMaterial({color:0xffd8a6,roughness:.223,metalness:.241,emissive:0xff8d24,emissiveIntensity:.954})
 const wick=new T.MeshStandardMaterial({roughness:.205,metalness:.127,emissive:0xffb054,emissiveIntensity:2.61})
 const m={brass:metal(.263,.682,1.329),black:metal(.43,.47,1.059),enamel,glass,amber,wood,wick,
    canvas:new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.616}),
    velvet:metal(.814,.037),line:metal(.789,.034),
    life:new T.TorusGeometry(1,.216,14,47),
    shaft:turn(23,[[0,0],[1,0],[.963,.041],[.79,.066],[.29,.109],[.228,.276],[.149,.768],[.433,.884],[.846,.966],[.963,1],[0,1]]),
    fender:turn(17,[[0,-.5],[.36,-.461],[.681,-.41],[1,-.307],[1,.276],[.821,.361],[.349,.463],[0,.5]]),
    shade:new T.CylinderGeometry(.733,1,1,20),round:circle(44),
    duct:pipe([[0,0,0],[0,.546,0],[-.049,.769,0],[-.223,.903,0],[-.447,.918,0]],.226,24,22)
 }
 wood.emissive.set(0x833e21);wood.emissiveIntensity=.178
 wood.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     vec3 q=-vViewPosition;
     vec3 p=vec3(dot(viewMatrix[0].xyz,q),dot(viewMatrix[1].xyz,q),dot(viewMatrix[2].xyz,q))+cameraPosition;
     float ring=sin(p.y*239.+.536*sin(p.z*44.81+p.x*4.69)+sin(p.x*5.7+p.z*59.21));
     diffuseColor.rgb*=1.013+.074*ring;
     roughnessFactor+=.014*ring;
   `)
 }
 hull(k,m,scans)
 promenade(k,m)
 saloon(k,m)
 const updateLines=cordage(parent,map.ship.lines)
 const flag=topside(k,m),draw=k.close(),walk=ramp(parent,m)
 return (p,night,t)=>{
    const f=map.ship.float
    tide(t,f)
    group.visible=Math.abs(p.x-X)<274
    if(!group.visible)return
    group.position.y=Y+f.h
    group.rotation.set(-Math.atan(f.heel),0,Math.atan(f.trim),'ZXY')
    flag.value=t;draw(p,night);walk(f,night);updateLines(p)
 }
}
