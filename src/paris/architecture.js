import * as T from 'three'
import {glassCourt} from './verriere.js'
import {ardoise} from './ardoise.js'
import {pavillon} from './pavillon.js'
import {gallery,passage,foldedRoof,east} from './galerie.js'
import {platanes} from './platane.js'
import {valmy} from './valmy.js'
import {boundaries} from './seine.js'
import {streets} from '../surfaces.js'
import {ridgeHaze,rise as landform} from './relief.js'
import {boulevards} from './boulevards.js'
import {automobiles} from './voiture.js'
import {random,river,tower} from './map.js'
import {white,ink,amber,copper} from './kit.js'
const TAU=2*Math.PI
function panels(){
 let positions=[],uv=[],idx=[],tint=[]
 function add(a,b,c,d,u0=0,v0=0,u1=1,v1=1,rgb=null){
   if(rgb)for(let j=0;j<4;j++)tint.push(...rgb)
   const i=positions.length/3
   positions.push(...a,...b,...c,...d)
   uv.push(u0,v0,u1,v0,u1,v1,u0,v1)
   idx.push(i,i+1,i+2,i+2,i+3,i)
 }
 function finish(scene,mat){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   if(tint.length)g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
   g.setIndex(idx);g.computeVertexNormals()
   const mesh=new T.Mesh(g,mat)
   mesh.receiveShadow=true;scene.add(mesh)
   return mesh
 }
 return {add,finish}
}
export function architecture(scene,map,k,scans){
 const {box,bar,tube,lump,lamp,cone,oval,sparkle,range}=k
 const rng=random(897)
 const front=new T.MeshStandardMaterial({map:scans.facades,emissiveMap:scans.facades,emissive:0xffefd2,emissiveIntensity:1.9,
    vertexColors:true,roughness:.86,bumpMap:scans.facades,bumpScale:.076})
 front.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    vec3 windows=texture2D(emissiveMap,vEmissiveMapUv).rgb;
    float mask=smoothstep(.104,.56,windows.r-windows.b)*smoothstep(.205,.806,windows.r);
    totalEmissiveRadiance*=windows*mask*(.55+.62*vColor.g);
   `)
 }
 const metalRoof=scans.slate
 let wetSlates=()=>{}
 const road=streets(scans.pavers,tower,map.suburbs.lanes)
 const walls=panels(),roofs=panels(),snowTiles=panels(),zincTiles=panels()
 glassCourt(scene,k,scans,roofs,panels)
 gallery(k,roofs)
 pavillon(k,scans,roofs)
 // Section through the snowy pavilion opposite the kitchen. The roof
 // plane uses the same corner offsets as the climbable hip in atticPlan.
 {
   const {body}=map.attic
   const {l,r,s,n,x,z,w,d,top,y0,cap}=body
   const h=top+cap.rise
   box(0xbaa68f,x,(y0+top)/2,z,w,top-y0,d,scans.brick)
   const corners=[[l,s],[r,s],[r,n],[l,n],[l,s]]
   const peak=([u,v])=>[x+Math.sign(u-x)*cap.x,h,z+Math.sign(v-z)*cap.z]
   for(let i=0;i<4;i++){
      const a=corners[i],b=corners[i+1],p=peak(a),q=peak(b)
      zincTiles.add([a[0],top,a[1]],[b[0],top,b[1]],q,p,0,0,1.32,.797)
      bar(0x526477,[a[0],top,a[1]],p,.047)
      bar(white,p,q,.067)
   }
   snowTiles.add(...corners.slice(0,4).map(peak),0,0,1,1.174)
   for(const [dh,rise,width,color] of [[-.192,.208,.114,0xb8a099],[-.067,.086,.32,0x4b4649],[-.009,.073,.35,white]]){
      box(color,x,top+dh,z,w+width,rise,d+width)
   }
   for(const f of [-1,1]){
      for(const j of [-1,1]){
         const u=x+j*1.212
         const pane=a=>z+f*(d*.5+a)
         box(0xc8b1a2,u,(y0+top)/2,pane(.101),1.361,top-y0,.202,scans.brick)
         box(0x452729,u,top-1.157,pane(.202),1.222,1.653,.025)
         scans.pane(k,u,top-1.157,pane(.224),f,1.084,1.553,Number(j>0),j<0?.846:1.13,j<0?.628:.277)
         box(ink,u,top-1.157,pane(.233),.053,1.583,.024)
         box(ink,u,top-1.042,pane(.233),1.109,.063,.024)
         box(white,u,top-1.986,pane(.116),1.361,.126,.269,scans.snow)
         for(const s of [-1,1])box(0xab8d7e,u+s*.638,top-1.099,pane(.172),.077,1.819,.147)
         box(0xb19a87,u,top-.283,pane(.168),1.347,.092,.153)
         box(white,u,top-.045,pane(.124),1.358,.139,.254,scans.snow)
      }
      for(let i=-4;i<=4;i++)bar(0x536274,[x+f*w*.5,top,z+i*.713],[x+f*cap.x,h,z+i*.713],.022)
   }
   const {x:X,z:Z}=map.attic.stack
   box(0xe5b0a2,X,h+.611,Z,.816,1.236,.563,scans.brick)
   box(0x613b2f,X,h+1.239,Z,.931,.137,.647)
   box(white,X,h+1.314,Z,.935,.083,.651)
   for(const j of [-1,1]){
     tube(0xaa5842,X+j*.194,h+1.628,Z,.152,.632,'bronze')
     tube(0xb45d41,X+j*.194,h+1.882,Z,.171,.062,'bronze')
     tube(0x241520,X+j*.194,h+1.944,Z,.12,.012)
   }
 }
 const storey=h=>Math.min(4.19,Math.max(2.66,.237*h))
 const facade=(x,z,w,d,h,n,dist=false,y0=-.18)=>{
   const palette=[[.78,.94,1.17],[1.08,.89,.74],[.99,.96,1.06],[.953,.791,.78],[1.153,1.07,.962],[.716,.754,.764]]
   let face=0
   const slot=(k,f)=>Math.abs(Math.floor(k+f*3+z*.003))%4
   const l=x-w*.5,r=x+w*.5,nz=z-d*.5,s=z+d*.5
   const edge=(a,b,c,f)=>{
     const id=slot(n,face++),u=(id%2)/2,v=.5-.5*Math.floor(id/2)
     const rgb=palette[(n+face%2)%6]
     const uv1=u+.0021,uv2=u+.4976
     const band=(lo,hi,y,z)=>walls.add([a,lo,b],[c,lo,f],[c,hi,f],[a,hi,b],
        face%2?uv2:uv1,v+y,face%2?uv1:uv2,v+z,rgb)
     if(h>18.62&&!dist){
        // Preserve human scale on tall street fronts. Repeat a row of
        // windows at a time between the shop cornice and the attic.
        const shop=storey(h),count=Math.round((h-shop)/3.203)
        const floor=j=>shop+(h-shop)*j/count
        band(y0,shop,.0017,.116)
        const row=[.1154,.198,.2955,.395,.4984]
        for(let i=0;i<count;i++){
           const j=i===count-1?3:i===0?0:1+(i+face)%2
           band(floor(i),floor(i+1),row[j],row[j+1])
        }
     }else band(y0,h,.0018,.4984)
   }
   edge(l,s,r,s);edge(r,nz,l,nz);edge(r,s,r,nz);edge(l,nz,l,s)
   if(dist){
     const peak=h+.62+3.26*rng(),rx=w*(.03+rng()*.28),rz=d*(.051+rng()*.19)
     const outline=[[l,s],[r,s],[r,nz],[l,nz]]
     const material=n%5===1?snowTiles:n%2===0?roofs:zincTiles
     const cap=([u,v])=>[x+Math.sign(u-x)*rx,peak,z+Math.sign(v-z)*rz]
     for(let j=0;j<4;j++){
       const p=outline[j],q=outline[(j+1)%4]
       material.add([p[0],h,p[1]],[q[0],h,q[1]],cap(q),cap(p))
     }
     snowTiles.add(...outline.map(cap))
   }
 }
 // Ground-level storefronts get a dedicated high-resolution material. The light
 // comes from glass, while wood, brass, sills and the paving remain physical.
 const frontage=panels(),walks=panels()
 const shop=new T.MeshStandardMaterial({map:scans.shops,bumpMap:scans.shops,bumpScale:.047,roughness:.25,
   metalness:.123,emissiveMap:scans.shops,emissive:0xffe2b1,emissiveIntensity:1.99})
 shop.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
    vec3 shelf=texture2D(emissiveMap,vEmissiveMapUv).rgb;
    totalEmissiveRadiance*=shelf*(.117+smoothstep(.031,.685,shelf.r-shelf.b)*1.106);
   `)
 }
 function store(b,rise,passage=false){
   const {x,z,l,r,n,s,w,d,style}=b
   if(b.top<8)return
   const y=passage?rise:storey(b.top-rise),h=y-.076
   const outerL=l-.054,outerR=r+.054,outerN=n-.054,outerS=s+.054
   const outline=[[outerL,outerS],[outerR,outerS],[outerR,outerN],[outerL,outerN]]
   range(43)
   for(let i=0;i<4;i++){
     const from=outline[i],to=outline[(i+1)%4]
     const id=passage?style:(style*2+i+Math.abs(b.j))%3
     const color=[0x28463a,0x5d1a22,0x1c354e][id],u=.0012,v=1-(id+1)/3
     frontage.add([from[0],.092,from[1]],[to[0],.092,to[1]],[to[0],y,to[1]],[from[0],y,from[1]],u,v+.0017,1-u,v+.3318)
     const width=i%2?d:w,dir=i<2?1:-1
     const place=(u,ext)=>[from[0]+(to[0]-from[0])*u+(i%2?dir*ext:0),from[1]+(to[1]-from[1])*u+(i%2?0:dir*ext)]
     const trim=(c,u,y,ext,W,H,D,m=null)=>{
       const [a,f]=place(u,ext)
       box(c,a,y,f,i%2?D:W,H,i%2?W:D,m)
     }
     for(const u of [.021,.413,.586,.978]){
       trim(color,u,y*.494,.048,.216,h,.157)
       trim(0x937455,u,h*.832,.111,.259,.062,.075,'bronze')
       trim(color,u,.321,.087,.347,.493,.216)
     }
     for(const u of [.228,.768]){
        trim(color,u,y*.247,.081,width*.349,.104,.223)
        trim(white,u,y*.247+.061,.154,width*.35,.043,.137,scans.snow)
        trim(color,u,y*.591,.039,.089,y*.669,.104)
     }
     for(const u of [.494,.506]){
        trim(0xa37639,u,y*.385,.112,.061,.497,.067,'bronze')
        trim(0x71441f,u,y*.458,.064,.038,.033,.118,'bronze')
        trim(0x71441f,u,y*.312,.064,.038,.033,.118,'bronze')
     }
     trim(color,.5,.192,.144,width*.168,.134,.36)
     trim(color,.5,y-.09,.078,width+.15,.206,.31)
     if((b.i+b.j+i)%3===0){
       const [px,pz]=place(.409,.282)
       lamp(px,h*.742,pz,.449)
     }
   }
   for(let j=0;j<4;j++){
     const a=outline[j],c=outline[(j+1)%4]
     const dx=j%2?(j===1?.871:-.871):0,dz=j%2?0:(j===0?.871:-.871)
     const edge=(p,extend)=>[p[0]+.93*extend*Math.sign(p[0]-x),.105,p[1]+.93*extend*Math.sign(p[1]-z)]
     const m=(j%2?d:w)
     walks.add(edge(a,1),edge(c,1),edge(c,0),edge(a,0),0,0,m*.567,.609)
     for(let l=0;l<11;l++){
       const u=(l+.5)/11,A=a[0]+(c[0]-a[0])*u+dx,B=a[1]+(c[1]-a[1])*u+dz
       box(l%2?0x896f64:0x977e72,A,.057,B,j%2?.187:m/11-.015,.127,j%2?m/11-.015:.187,scans.tile)
     }
   }
   range(0)
 }
 for(const b of map.blocks){
   if(b.special==='kitchen'||b.special==='dining')continue
   const {x,z,l,r,n,s,w,d,top:h,style}=b
   const rise=Math.min(2.375+.87*b.decor,.169*h),cornice=h-rise
   facade(x,z,w+.08,d+.08,cornice,style)
   store(b,rise)
   // Snow-covered zinc roof with a pitched perimeter and masonry cornice.
   const [a,c,f,g]=[[l,s],[r,s],[r,n],[l,n]]
   if(!b.cap){
     if(b.drift==='home')wetSlates=ardoise(scene,b,scans)
     else if(b.drift==='inlet')foldedRoof(roofs,b,k)
     else roofs.add([l,h,s],[r,h,s],[r,h,n],[l,h,n],0,0,w/11,d/11)
   }else{
     const cap=b.cap,H=h+cap.rise
     const apex=p=>[x+Math.sign(p[0]-x)*cap.x,H,z+Math.sign(p[1]-z)*cap.z]
     const cover=cap.snow?snowTiles:style%2?roofs:zincTiles
     for(const [p,q] of [[a,c],[c,f],[f,g],[g,a]]){
       // Split a trapezoid into strips so slate rows stay parallel on the hip.
       const P=apex(p),Q=apex(q)
       const pt=(pt,peak,u)=>[pt[0]+(peak[0]-pt[0])*u,h+cap.rise*u,pt[1]+(peak[2]-pt[1])*u]
       for(let j=0;j<7;j++){
         const u=j/7,v=(j+1)/7
         cover.add(pt(p,P,u),pt(q,Q,u),pt(q,Q,v),pt(p,P,v),0,u*1.27,1.523,v*1.27)
       }
       bar(b.decor>.57?white:0x535c72,[p[0],h+.054,p[1]],P,.072,null,'box')
       if(cap.snow||b.decor<.51)bar(white,P,Q,.123,null,'box')
     }
     snowTiles.add(apex(a),apex(c),apex(f),apex(g),0,0,cap.x*.49,cap.z*.49)
   }

   for(const [p,q] of [[a,c],[c,f],[f,g],[g,a]]){
     const low=t=>[t[0]+Math.sign(t[0]-x)*.43,cornice,t[1]+Math.sign(t[1]-z)*.43]
     roofs.add(low(p),low(q),[q[0],h,q[1]],[p[0],h,p[1]],0,0,2.48,.57)
   }
   if(b.drift==='home'){
      // The two courses turn the outside corner but leave the light well open.
      for(const sign of [-1,1]){
         box(0xb59c8c,x+sign*w/2,cornice-.14,z,1,.32,d+.98)
         box(white,x+sign*w/2,cornice+.041,z,1.16,.117,d+1.14)
         box(0xb59c8c,x,cornice-.14,z+sign*d/2,w-.999,.32,.98)
         box(white,x,cornice+.041,z+sign*d/2,w-1.159,.117,1.14)
      }
   }else{
      box(0xb59c8c,x,cornice-.14,z,w+1,.32,d+.98)
      box(white,x,cornice+.041,z,w+1.16,.117,d+1.14)
   }
   const shopY=storey(cornice)
   const floors=Math.max(2,Math.round((cornice-shopY)/3.203))
   const highY=cornice>18.62?cornice-(cornice-shopY)/floors:cornice*.609
   box(0xc3b2a3,x,shopY,z,w+.53,.21,d+.62)
   box(0xbca99b,x,highY,z,w+.54,.16,d+.54)
   if(b.terrace){
      box(white,x,highY+.102,z,w+.564,.049,d+.582)
      box(0x795744,x,highY-.141,z,w+.392,.132,d+.377)
      box(0xe0b794,x,highY-.248,z,w+.221,.093,d+.224)
   }
   box(0x887c83,x,.014,z,w+1.91,.137,d+1.91)
   for(const sign of [-1,1]){
     const terrace=b.drift==='inlet'
     if(!terrace)box(white,x+sign*w*.496,h+.046,z,.254,.091,d+.06)
     if(b.i===0&&((b.j===3&&sign===-1)||(b.j===4&&sign===-1)||(b.j===3&&sign===1))){
        const cutX=b.j===3&&sign===-1?0:-2.78,R=cutX?1.105:2.151
        for(const [A,B] of [[l,cutX-R],[terrace?east.toe:cutX?passage.r:cutX+R,r]]){
           const level=terrace&&A<0?h+east.drop:h
           box(white,(A+B)*.5,level+.04,z+sign*d*.496,B-A,.097,.25)
        }
     }else box(white,x,h+.04,z+sign*d*.496,w,.097,.25)
   }
   for(const c of b.chimneys){
     box([0xfad5b4,0xcda898,0xfcead7][style%3],c.x,(h+c.top)/2,c.z,c.w,c.top-h,c.d,scans.brick)
     box(0x995f51,c.x,c.top-.04,c.z,c.w+.18,.19,c.d+.18)
     box(white,c.x,c.top+.102,c.z,c.w+.26,.132,c.d+.23)
     for(let i of [-1,1])tube(0x8a4435,c.x,c.top+.328,c.z+i*.437,.247,.626,'bronze')
   }
   for(const a of b.attics){
     const h=a.y0
     const cap=a.top-.28
     box(0xbd8773,a.x,(h+cap)/2,a.z,a.w,cap-h,a.d,scans.brick)
     const L=a.l-.22,R=a.r+.22,N=a.n-.23,S=a.s+.23
     const apex=a.top+.21+.63*b.decor
     for(const [P,Q] of [[[L,S],[R,S]],[[R,S],[R,N]],[[R,N],[L,N]],[[L,N],[L,S]]]){
       const peak=ps=>[a.x+(ps[0]-a.x)*.51,apex,a.z+(ps[1]-a.z)*.51]
       roofs.add([P[0],cap,P[1]],[Q[0],cap,Q[1]],peak(Q),peak(P),0,0,.714,.29)
     }
     box(white,a.x,apex,a.z,(a.w+.56)*.54,.148,(a.d+.51)*.54)
     box(0x505476,a.x,cap-.09,a.z,a.w+.46,.18,a.d+.49)
     box(white,a.x,cap+.037,a.z,a.w+.517,.071,a.d+.53)
     box(0x452c2c,a.x,h+.86,a.s+.034,1.41,1.69,.12)
     box(0xffffff,a.x,h+.887,a.s+.099,1.13,1.35,.09,scans.windows[(style+a.id)%6])
     box(ink,a.x,h+.91,a.s+.181,.06,1.51,.09)
     box(ink,a.x,h+1.092,a.s+.181,1.33,.084,.086)
     box(white,a.x,h+.178,a.s+.19,1.52,.087,.32)
   }
   // Projecting wrought-iron railings, mansard dormers and storefront fabric.
   for(const f of [-1,1]){
     range(b.terrace?284:60)
     const zf=z+f*(d/2+.37),xf=x+f*(w/2+.37)
     for(const y of [shopY,highY]){
       box(ink,x,y+.716,zf,w+.28,.087,.115)
       box(ink,xf,y+.716,z,.121,.085,d+.28)
       for(let j=-3;j<=3;j++){
         box(ink,x+j*w*.165,y+.35,zf,.064,.7,.064)
         box(ink,xf,y+.35,z+j*d*.165,.064,.7,.064)
       }
     }
     for(let j=-1;j<=1;j++){
       if(b.drift)continue
       const px=x+j*w*.307,pz=z+f*(d*.5+.366)
       box(0x58494a,px,h-rise*.535,pz,1.52,1.85,.737)
       box(0xffffff,px,h-rise*.544,pz+f*.403,1.07,1.438,.068,scans.windows[(style+j+7+(f>0?1:0))%6])
       box(0x4a3537,px,h-rise*.53,pz+f*.451,.069,1.55,.062)
       box(0x4a3537,px,h-rise*.44,pz+f*.451,1.15,.062,.059)
       box(white,px,h-rise*.544-.745,pz+f*.451,1.368,.093,.385)
       box(0x3c415c,px,h-rise*.535+.962,pz,1.86,.251,1.22)
       box(white,px,h-rise*.535+1.14,pz,1.94,.123,1.3)
     }
     range(60)
     const choose=[0x85243c,0x444863,0x7a332b,0x30524e][style%4]
     const y=shopY-.036
     box(choose,x,y,zf,w+.1,.154,1.42,null,[f*.21,0,0])
     for(let j=-6;j<=6;j+=2)box(0xffdeb6,x+j*w/13,y+.074,zf,w/13,.042,1.436,null,[f*.21,0,0])
   }
   for(let j=0;j<7;j++){
    const px=x+(rng()-.5)*w,pz=z+(j%2?-1:1)*(d/2-.23)
    const a=.75+rng()*1.7,bh=.063+rng()*.146,c=.31+rng()*.45
    if(!b.drift||Math.abs(px)-a>5.521)lump(white,px,h+.038,pz,a,bh,c)
   }
   range(0)
 }
 for(const [j,b] of [...map.wings,map.garret.body].entries()){
   if(b!==map.garret.body){
    const h=(b.top-2.069)/Math.round((b.top-2.069)/3.29)
    store({...b,i:0,j,style:[2,1,0,1,0,2][j]},h,true)
   // Continue the stone front and mansard around the returns of the
   // curved passage. The camera sees all four faces on the approach.
   facade(b.x,b.z,b.w+.035,b.d+.035,b.top,j*3+1)
   }
   const {cap,l,r,s,n,top,x,z}=b
   const outline=[[l,s],[r,s],[r,n],[l,n]]
   const corner=([u,v])=>[x+Math.sign(u-x)*cap.x,top+cap.rise,z+Math.sign(v-z)*cap.z]
   for(let a=0;a<4;a++){
      const p=outline[a],q=outline[(a+1)%4],P=corner(p),Q=corner(q)
      const step=(p,P,u)=>[p[0]+(P[0]-p[0])*u,top+u*cap.rise,p[1]+(P[2]-p[1])*u]
      for(let j=0;j<9;j++){
         const u=j/9,v=(j+1)/9
         roofs.add(step(p,P,u),step(q,Q,u),step(q,Q,v),step(p,P,v),0,u*1.073,1.45,v*1.073)
      }
      bar(0x524449,[p[0],top,p[1]],P,.063,'bronze')
      bar(white,P,Q,.105,scans.snow)
      if(b===map.garret.body){
         const steps=Math.round((a%2?b.d:b.w)/.524)
         for(let i=1;i<steps;i++){
            const t=i/steps,low=[p[0]+t*(q[0]-p[0]),top,p[1]+t*(q[1]-p[1])]
            const high=[P[0]+t*(Q[0]-P[0]),P[1],P[2]+t*(Q[2]-P[2])]
            bar(0x615f68,low,high,.024,'bronze')
         }
         bar(0x684334,[p[0],top+.035,p[1]],[q[0],top+.035,q[1]],.069,'bronze')
      }
   }
   snowTiles.add(...outline.map(corner),0,0,cap.x*.463,cap.z*.516)
 }
 for(const m of [front,metalRoof,scans.snow,road,shop])ridgeHaze(m)
 const heights=landform(scene,road)
 const farDisplay=boulevards(scene,map,scans,panels,front,shop)
 walls.finish(scene,front);roofs.finish(scene,metalRoof)
 frontage.finish(scene,shop);walks.finish(scene,scans.walkway)
 snowTiles.finish(scene,scans.snow);zincTiles.finish(scene,scans.tile)
 const width=2980
 for(const [back,front] of [[-3020,boundaries[0]],[boundaries[1],river-10],[river+10,1223]]){
   const depth=front-back,centre=(front+back)*.5
   const shape=new T.PlaneGeometry(width,depth)
   const attr=shape.attributes.uv
   for(let i=0;i<attr.count;i++)attr.setXY(i,attr.getX(i)*width/1060,(attr.getY(i)*depth-(front<0?front+50:0))/529.96)
   const ground=new T.Mesh(shape,road)
   ground.rotation.x=-Math.PI/2;ground.position.set(0,-.0006,centre)
   ground.receiveShadow=true;scene.add(ground)
 }
 const updateCanal=valmy(scene,scans,map),streetTrees=platanes(scene,map,scans)
 // Suspended holiday lamps, each with a usable attachment at its lowest point.
 for(const {a,c,low,at,ct} of map.strings){
   const count=10
   bar(ink,[a.x,at,a.z],[a.x,a.y+.15,a.z],.052)
   bar(ink,[c.x,ct,c.z],[c.x,c.y+.15,c.z],.052)
   let last=[a.x,a.y,a.z]
   for(let i=1;i<=count;i++){
     const u=i/count,x=a.x+(c.x-a.x)*u,z=a.z+(c.z-a.z)*u,y=a.y-4*u*(1-u)*(a.y-low.y)
     bar(ink,last,[x,y,z],.046,null,'box')
     box(i%3?0xffdd8a:0xff9d4e,x,y-.097,z,.093,.162,.093,'lit')
     if(i%3===1)sparkle(x,y-.11,z,.98,.96)
     last=[x,y,z]
   }
 }
 for(const a of map.anchors)if(a.kind==='lantern'){
    const {x,y,z}=a
    // Glass paper lanterns hang from a wire tied to the nearest supports.
    for(const f of [-1,1]){
       const reach=8.85
       const p=map.block(Math.round((x+reach*f)/20),Math.round((z-.11)/20))
       if(!p||p.special)continue
       const X=p.facingLane?Math.max(p.l+.142,Math.min(p.r-.142,x+reach*f)):x+reach*f,Z=p.z+7.102
       if(!p.attics.some(a=>Math.hypot(a.x-X,a.z-Z)<1.7))bar(ink,[X,p.top,Z],[X,y+1.941,Z],.034)
       bar(0x433637,[X,y+1.89,Z],[x,y+1.11,z],.013)
    }
    lump(0xffad54,x,y+.41,z,.32,.495,.32,'lit')
    tube(0x7c3731,x,y,z,.292,.163)
    tube(0x752a24,x,y+.911,z,.238,.122)
    tube(0xbc2825,x,y-.37,z,.058,.71)
    sparkle(x,y+.44,z,2.19,.817,0xff9646)
 }
 // Streets flanking the canal.
 for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
   if(j===-2||i===-1&&j===0)continue
   const x=i*20+9.05,z=j*20+9.05
   range(95)
   if(!map.bridges.some(b=>Math.abs(b.x-x)<b.w*.5+.36&&Math.abs(z-river)<b.d*.5+.21))lamp(x,3.02,z,1,true)
   if((i+j)%2===0)rng()
   range(0)
 }
 automobiles(k,map,scans)
 return (night,p)=>{wetSlates(p);heights(p);farDisplay(p,night);updateCanal(p,night);streetTrees(p,night);front.emissiveIntensity=.57+night*1.61;shop.emissiveIntensity=1.12+night*1.24}
}
