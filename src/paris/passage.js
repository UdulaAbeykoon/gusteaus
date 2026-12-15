import * as T from 'three'
import {balcons} from './balcons.js'
import {stripes} from './marquise.js'
import {feston} from './feston.js'
import {alpha,signAt,brackets} from './letter.js'
import {marquee} from './channel.js'
import {atticTrim} from './laneway.js'
import {trackAt,lipAngle,profileAt,clothHeight,lipFrost,spanZ,spanY,apron,hangingIce,runnel,sheetAt} from './track.js'
import {gutter,linen,oldCopper} from '../surfaces.js'
import {noise,snowField} from './drifts.js'
import {white,ink,copper} from './kit.js'
import {random} from './map.js'
const tau=Math.PI*2
function tessellate(parent,material,n,m,step,repeatX=1,repeatY=1){
 const p=[],uv=[],idx=[]
 for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
   const u=j/n,v=i/m
   const [x,y,z]=step(u,v)
   p.push(x,y,z);uv.push(u*repeatX,v*repeatY)
   if(i*j){const b=i*(n+1)+j;idx.push(b-n-2,b-n-1,b,b-n-2,b,b-1)}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 const obj=new T.Mesh(g,material)
 obj.receiveShadow=true;parent.add(obj)
 return obj
}
// The bends, the riveted edges and the walkable floor share the same coordinates.
export function passage(scene,map,k,scans,details){
 const {box,bar,tube,oval,lump,sparkle,lamp}=k
 const {garland,bow}=details
 const rng=random(39136)
 const glazed=gutter(new T.MeshStandardMaterial({roughness:.24,metalness:.811,side:T.DoubleSide,envMapIntensity:1.671}))
 glazed.userData.localProbe='passage'
 const patina=[0x4d3b3a,0x433538,0x4c3b3b]
 const packed=scans.snow.clone()
 packed.side=T.DoubleSide;packed.emissive.setRGB(.059,.073,.146)
 const drip=icicles(k)
 const side=(s,j)=>map.wings[j+(s>0?3:0)].edge
 const wall=(s,z)=>side(s,z>39.229?0:z>27.06?1:2)
 runOff(scene,k,scans,packed)
 overpass(scene,k,packed,drip,map.rails[1],wall(-1,spanZ),wall(1,spanZ))
 for(const o of map.rails.slice(0,2)){
   const point=(u,v,r=0)=>{
     const z=o.z0-v*(o.z0-o.z1),a=(2*u-1)*lipAngle
     const p=trackAt(o,z),h=p.width*Math.sin(a)/Math.sin(lipAngle)
     return [p.x+h+r*Math.sin(a),p.y+profileAt(p,h)-r*Math.cos(a),z]
   }
   const grand=o.zone==='grand'
   const sections=grand?10:5
   const trough=tessellate(scene,glazed,72,sections*(grand?39:16),point)
   const vertices=trough.geometry.attributes.position
   const waterLine=new Float32Array(vertices.count)
   for(let i=0;i<vertices.count;i+=73){
      const z=vertices.getZ(i)
      const x=runnel(z)/trackAt(o,z).width
      // The surface UV is the angle around the circular channel.
      waterLine.fill(Math.asin(x*Math.sin(lipAngle))/lipAngle,i,i+73)
   }
   trough.geometry.setAttribute('waterLine',new T.BufferAttribute(waterLine,1))
   for(let i=0;i<=sections;i++){
     const v=i/sections
     if(grand&&i<3)continue
     // Recess the inner strip into the sheet, keep the rivets high up
     // on the walls and the central running surface flush.
     const seam=w=>{
       for(let k=0;k<42;k++){
          const x=k/42
          bar(patina[i%3],point(x,w,.004),point(x+1/42,w,.004),.0047,'bronze')
          if(k===3||k===39)oval(copper,...point(x,w),.004,.005,.005,'bronze')
       }
     }
     seam(v)
     if(grand&&i>4&&i<sections)seam(v+.5/sections)
     for(let s of [0,1]){
       const [x,y,z]=point(s,v)
       if(i)for(let n=0;n<22;n++)bar(0x734233,point(s,(i-1+n/22)/sections),point(s,(i-1+(n+1)/22)/sections),.027,'bronze')
       if(grand&&i>1&&!(i%2)){
          // Carry each saddle on an angled rod to the masonry below
          // the lip so the view down the stream stays clear.
          const [cx,cy]=point(.5,v)
          const end=wall(s?1:-1,z)+(s?.186:-.186)
          bar(0x51342a,[cx,cy-.033,z],[end,cy-1.872,z],.022,'bronze')
          bar(0x744233,[cx,cy-.033,z],[x,cy-.083,z],.023,'bronze')
          box(0x614231,end,cy-1.864,z,.321,.263,.231,'bronze')
          oval(0xa6643e,x,cy-.087,z,.039,.033,.048,'bronze')
       }
     }
   }
   for(const sign of [-1,1]){
      const s=sign<0?0:1
      const ridge=(u,v)=>{
        const [x,y,z]=point(s,v),q=2*u-1
        const rim=Math.sqrt(Math.max(0,1-q*q))*.032-.009
        return [x+q*.036,y+Math.max(rim,lipFrost(z,q*sign,sign)),z]
      }
      // Beneath the sheltered span only the patinated roll is exposed.
      // Tuck the last snow rind inside the metal instead of leaving a white tube.
      const portion=grand?(o.z0-40.284)/(o.z0-o.z1):1
      tessellate(scene,packed,10,Math.ceil((o.z0-o.z1)*33*portion),(u,v)=>{
         const q=ridge(u,v*portion)
         if(grand&&v>.946){
            const f=(v-.946)/.054
            const c=point(s,v*portion)
            q[0]=q[0]*(1-f)+c[0]*f;q[1]=q[1]*(1-f)+c[1]*f
         }
         return q
      },.061,(o.z0-o.z1)*.591*portion)
      for(let i=0;i<sections*9;i++){
        const [x,y,z]=point(s,rng())
        const r=.004+rng()**1.7*.015
        if(noise(z*1.71,10+sign)>.36)drip(x+sign*.019,y-.009,z,r,r*(2.84+6.47*rng()))
      }
   }
 }
 // A soft striped canvas stretches between the balcony and the restaurant.
 const a=map.rails[2]
 const cloth=[0xf2d1ab,0x941023].map(color=>linen(new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.76})))
 const canvasPoint=(u,v)=>{
   const z=a.z0-(a.z0-a.z1)*v,x=a.x+(2*u-1)*a.r
   return [x,clothHeight(a,x,z),z]
 }
 const welt=new T.MeshStandardMaterial({color:0xb7936a,metalness:.101,roughness:.661})
 for(let j=0;j<stripes;j++){
   const panel=tessellate(scene,cloth[j%2],22,123,(u,v)=>canvasPoint((j+u)/stripes,v))
   panel.name='Canvas '+j;panel.userData.marquise=true
   const flap=(u,v)=>{
      const [x,y,z]=canvasPoint((j+u)/stripes,0)
      const low=.327+.132*Math.pow(Math.max(0,Math.sin(u*Math.PI)),.74)
      const sag=.015*(1+Math.sin(5.327*x))+.027*Math.pow(Math.sin(u*Math.PI),2)
      const fold=.017*Math.cos(x*12.912)+.012*Math.sin(x*6.527)+.006*Math.cos(51.075*x)
      return [x,y-v*(low+sag),z+v*fold+.02*Math.sin(v*Math.PI)+.024*Math.sin(v*Math.PI*.65)]
   }
   tessellate(scene,cloth[j%2],32,12,flap)
   for(let i=0;i<24;i++)bar(0xffe2a9,flap(i/24,.968),flap((i+1)/24,.968),.0049,welt)
   if(j>0){
     const points=Array.from({length:124},(_,i)=>{
        const [x,y,z]=canvasPoint(j/stripes,i/123)
        return new T.Vector3(x,y+.0016,z)
     })
     const seam=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),123,.00225,6),welt)
     seam.name='Piping '+j;seam.receiveShadow=true;seam.userData.marquise=true
     scene.add(seam)
   }
 }
 const edge=a.z0,top=a.top
 // Powder just beyond the roller curls down over the fabric. Its inside
 // edge sits below the walking surface. The rim thins out at either pin.
 const front=(u,v)=>{
    const x=(2*u-1)*a.r,X=Math.abs(x)
    const flake=noise(x*53.1,v*4.21)-.5,patch=noise(x*13.93,5.2)-.5
    const w=Math.min(1,Math.max(0,(a.r-X)*25))
    const base=clothHeight(a,x,edge),h=Math.max(0,snowField('awning',x,edge-.059))
    const angle=v*2.829-.672
    const d=.033+patch*.024+.011*flake
    const z=edge-.041+v*.061+d*w*Math.sin(angle)
    const y=base+w*(Math.cos(angle)*(.004+.986*h+patch*.009)+.011*flake-.027*(1-v)**6)
    return [x,y,z]
 }
 const glint=packed.clone()
 glint.emissive.setRGB(.131,.106,.187)
 tessellate(scene,glint,438,21,front,3.06,.081)
 const dew=random(3588)
 for(let i=0;i<124;i++){
   const t=.018+.964*(i+dew())/124,[x,y,z]=front(t,.793)
   const size=.004+dew()*.011
   if(dew()>.59)drip(x,y,z,size,size*(1.2+dew()*2.68))
   else oval(white,x,y+.001,z-.001,size*1.925,size,size,packed)
 }
 const roller=new T.CylinderGeometry(1,1,1,28)
 const axle=(x,y,z,w,r,tint)=>k.put(roller,tint,x,y,z,r,w,r,'bronze',[0,0,Math.PI*.5])
 axle(0,top-.049,edge-.029,2*a.r+.128,.038,0x493930)
 box(ink,0,16.087,a.z1,2*a.r+.163,.088,.047,'bronze')
 bar(copper,[-a.r-.09,16.136,a.z1+.009],[a.r+.09,16.136,a.z1+.009],.007,'bronze')
 for(const s of [-1,1]){
   const x=s*a.r
   const side=(t)=>canvasPoint(s<0?0:1,t)
   for(let i=0;i<24;i++)bar(0x705143,side(i/24),side((i+1)/24),.029,'bronze')
   tessellate(scene,glint,11,178,(u,v)=>{
      const [x,y,z]=side(v),q=(s>0?u:1-u)*Math.PI
      const h=.034+.012*noise(v*57,u*2)+.028*noise(13*v,3)
      return [x-s*Math.cos(q)*.052,y+h*Math.sin(q)-.008,z]
   },.063,1.648)
   bar(0x694e3a,[x,top-.065,edge-.019],[x,12.196,7.93],.028,'bronze')
   bar(0x483a37,[x,top-.054,edge-.019],[x,top-.388,7.935],.028,'bronze')
   for(const y of [12.196,top-.388])box(ink,x,y,7.984,.335,.421,.16,'bronze')
   const y=top-.049,z=edge-.029
   for(const [c,w,r,col] of [[.014,.041,.066,0x514342],[.04,.009,.065,0x886345],[.054,.023,.059,0x382f30],[.068,.01,.047,0x84654c]]){
      axle(x+c*s,y,z,w,r,col)
   }
   oval(0x403538,x+.076*s,y,z,.009,.026,.026,'bronze')
   axle(x+.085*s,y,z,.009,.012,0x97664a)
   // A scored iron strap braces the pin from the wall.
   for(const off of [.012,.058])bar(0x574331,[x+s*off,y,z],[x+s*off,y+.048,edge-.471],.014,'bronze')
   bar(ink,[x-.225*s,y-.003,z],[x-.225*s,y-.526,z-(s<0?.133:.491)],.019,'bronze')
 }
 garland([-a.r+.216,top-.548,edge-.157],[.53,top-.535,edge-.261],.235,.129,1.157)
 garland([.53,top-.535,edge-.261],[a.r-.21,top-.545,edge-.539],.353,.106,.976)
 bar(ink,[.53,top-.034,edge-.473],[.53,top-.55,edge-.264],.02,'bronze')
 bow(.53,top-.514,edge-.181,.1,.706)
 const trim=atticTrim(k,scans,details)
 // Intimate alley with staggered cornices, window boxes and timber dormers.
 for(const [wi,b] of map.wings.entries()){
   const s=b.side,x=b.edge,z=b.z,h=b.top-b.y0
   box(0xc6a188,x-s*.019,b.y0+h*.5,b.z,.034,h,b.d,scans.brick)
   const levels=Math.round((h-2.069)/3.29),step=(h-1.152)/levels
   for(const side of [-1,1]){
     const zz=z+side*(b.d*.5-.234)
     box(0xbb9279,x-s*.101,b.y0+h*.5,zz,.253,h,.274,scans.wood)
   }
   const tint=[0x163046,0x80262d,0x224534,0x8d1b28,0x193d30,0x273859][wi]
   k.sign(['Chez Léonie','Le Cerf Rouge','Au Petit Four','Café des Arts','Pâtisserie','Fleurs de Paris'][wi],x-s*.252,step-.134,z,2.93,.47,-s*Math.PI/2)
   box(tint,x-s*.195,step-.139,z,.093,.524,3.05)
   for(const f of [-1,1]){
     const zz=z+f*3.2
     const edge=x-s*.82
     for(let i=0;i<11;i++){
       const z0=zz+(i-5)*.3921,c=i%2?0xffe1b7:tint
       box(c,x-s*.447,3.312,z0,.877,.044,.396,null,[0,0,s*.308])
       box(c,edge,3.074,z0,.048,.211,.396)
       oval(c,edge,2.964,z0,.022,.111,.196)
     }
     for(const y of [2.935,3.153])bar(0xb48538,[edge-s*.032,y,zz-2.157],[edge-s*.032,y,zz+2.157],.01,'bronze')
     for(const dz of [-2.03,2.03]){
       bar(ink,[x,2.728,zz+dz],[edge,3.18,zz+dz],.026)
       lamp(x-s*.328,2.468,zz+dz,.503)
     }
     garland([edge-s*.062,3.215,zz-2.107],[edge-s*.062,3.215,zz+2.107],.273,.085,.792)
     bow(edge-s*.178,3.004,zz,-s*Math.PI/2,.916)
   }
   for(let floor=1;floor<levels;floor++){
     const y=b.y0+(floor+.5)*step
     const rib=y-step*.5+.126
     box(0xa6826e,x-s*.123,rib,b.z,.39,.243,b.d-.075)
     for(let j=-2;j<=2;j++){
       const zz=b.z+j*2.202
       const lit=(j+floor+b.id)%5
       const t=(lit+6)%6
       box(0x774632,x-s*.151,y,zz,.21,step*.79,1.468,scans.wood)
       box(0xfff9ee,x-s*.283,y,zz,.092,step*.728,1.235,scans.windows[t])
       box(0x572e25,x-s*.36,y,zz,.084,step*.752,.074)
       box(0x572e25,x-s*.36,y+step*.109,zz,.073,.075,1.281)
       const bay=map.balconies.find(o=>o.b===b&&o.floor===floor&&o.j===j)
       if(!bay){
          box(0xd0ab85,x-s*.301,y-step*.374,zz,.681,.136,1.723)
          oval(white,x-s*.43,y-step*.374+.094,zz,.234,.089,.865,scans.snow)
       }
       if(t!==1&&t!==4)sparkle(x-s*.45,y+.11,zz,2.67,.46,0xff9937)
       if((floor===levels-1||floor===1)&&j%2===0){
         const y0=y-step*.332
         box(ink,x-s*.718,y0+.617,zz,.069,.067,1.749)
         box(ink,x-s*.718,y0+.099,zz,.069,.084,1.724)
         for(let l=-4;l<=4;l++)box(ink,x-s*.713,y0+.363,zz+l*.195,.036,.527,.047)
         garland([x-s*.799,y0+.634,zz-.92],[x-s*.799,y0+.634,zz+.92],.264,.106,1)
         bow(x-s*.96,y0+.441,zz,Math.PI/2,.91)
       }
     }
   }
   trim(b,wi)
   garland([x-s*.58,b.top-.521,z-5.876],[x-s*.58,b.top-.521,z+.01],.81,.178,1.2)
   garland([x-s*.58,b.top-.521,z],[x-s*.58,b.top-.521,z+5.872],.81,.178,1.2)
 }
 balcons(k,scans,map.balconies,map.lanterns,drip)
 const cord=feston(scene,k,map.crossing,wall(-1,map.crossing.z),wall(1,map.crossing.z))
 for(const [z,y] of [[28.659,12.98],[19.02,10.68],[24.69,11.667],[16.16,10.313],[36.448,16.801]]){
   const a=wall(-1,z),b=wall(1,z)
   for(const s of [-1,1]){
      const x=wall(s,z)
      bar(copper,[x,y,z],[x-s*.313,y,z],.04,'bronze')
      box(ink,x,y,z,.191,.243,.205)
      oval(copper,x-s*.313,y,z,.073,.076,.074,'bronze')
   }
   garland([a+.313,y,z],[b-.313,y,z],.863,.069,.774)
 }
 // The hanging script sign has an enamel backing, metal trim and rows of globe bulbs.
 const brass=new T.MeshStandardMaterial({color:0xbc782e,metalness:.61,roughness:.294,emissive:0x7c3514,emissiveIntensity:.26})
 marquee(scene,k)
 // A cantilever under the double-sided sign leaves the crown clear.
 // Front shoes sit behind the enamel, with tie rods into the corner piers.
 const support=(u,x=0,z=0)=>signAt(u,-1.356+x,-.196+z)
 const [B,C]=brackets.map(([,u])=>support(u))
 bar(ink,B,C,.063,'bronze')
 for(const [X,U] of brackets){
   const end=support(U)
   for(const y of [15.08,12.98]){
     const rear=[X,y,7.044]
     box(ink,...rear,.341,.43,.152,'bronze')
     bar(ink,rear,end,y<14?.043:.059,'bronze')
     for(const s of [-1,1])oval(copper,X+s*.11,y,7.126,.025,.025,.025,'bronze')
   }
   bar(ink,support(U,0,-1.565),[X,12.98,7.044],.045,'bronze')
   bar(ink,support(U,.393),support(U,0,-1.655),.032)
   bar(ink,end,support(U,.471),.069)
   for(let j=0;j<15;j++){
     const spiral=t=>support(U+(U>0?-1:1)*(.195+.146*Math.cos(t*.344)),.251+.166*Math.sin(t*.344))
     bar(ink,spiral(j),spiral(j+1),.023)
   }
   oval(copper,...support(U,.478),.098,.104,.098,'bronze')
 }
 for(const [u,y] of [[-.869,-.794],[.081,-1.04],[.719,-.818],[1.102,-1.024],[2.208,-.57]]){
   bar(ink,support(u),signAt(u,y,-.127),.059,'bronze')
   oval(0xcc8333,...support(u),.085,.098,.071,brass)
 }
 garland(B,C,.154,.082,.949)
 bow(...support(2.416,.022,.161),alpha,.649)
 return cord
}

// A wet rim, cloudy core and irregular rings of growth break up the long
// highlights. The icicles sample the same alley environment as the copper.
function icicles(k){
 const ice=new T.MeshStandardMaterial({color:0xd6ecff,metalness:.163,envMapIntensity:2.461,roughness:.116,
   emissive:0x314c72,emissiveIntensity:.734,transparent:true,opacity:.88,depthWrite:false})
 ice.userData.localProbe='passage'
 ice.onBeforeCompile=sh=>{
   const field='varying vec2 iceCoords;\n'
   sh.vertexShader=field+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\niceCoords=uv;')
   sh.fragmentShader=field+sh.fragmentShader.replace('#include <opaque_fragment>',`
     float fresnel=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),1.91);
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     float u=iceCoords.x*6.283185, v=iceCoords.y;
     float stripe=sin(12.*u+1.99*sin(u*3.71)+1.7*sin(9.*v))*.34+sin(5.*u-v*3.1)*.39+sin(28.*u-3.34*v)*.27;
     float bands=sin(71.*v+1.93*sin(11.6*v+1.5*sin(3.*u))+.16*sin(5.*u));
     float gleam=smoothstep(.692,.94,abs(sin(4.66*N.x+N.z*2.1+stripe*.33+.047*bands)));
     float clear=smoothstep(.0,.58,v);
     vec3 sky=vec3(.132,.264,.515)*(.53+1.28*fresnel)*(.637+.627*gleam+.36*stripe+.179*bands);
     vec3 light=vec3(.691,.871,1.16)*smoothstep(.49,.96,.57*gleam+.49*stripe+.18*bands+.22*fresnel);
     outgoingLight=outgoingLight*(.468+.209*clear)+sky+light;
     diffuseColor.a=clamp(.694-.19*clear+.284*fresnel+.276*gleam+.082*stripe,.26,.988);
     #include <opaque_fragment>`)
 }
 const shapes=[]
 const rng=random(58187)
 for(let j=0;j<5;j++){
    const points=[],uv=[],idx=[]
    const sides=8+(j%3),L=17,turn=rng()*6.28
    for(let n=0;n<=L;n++){
       const t=n/L,slope=.069*(1-Math.cos(t*4.343))+.16*t*t
       const radius=((1-t)**1.057+.026+.048*(1-t)*Math.sin(t*45+turn)+.021*rng())*(1-.74*t**21)
       const x=slope*Math.cos(turn),z=slope*Math.sin(turn)
       for(let i=0;i<=sides;i++){
          const a=tau*i/sides+t*.296
          const r=radius*(.917+.128*noise(Math.cos(a)*7+n*.13,Math.sin(a)*7))
          points.push(x+r*Math.sin(a),-t+.006*t*(1-t)*Math.sin(4*a+n),z+r*Math.cos(a))
          uv.push(i/sides,t)
          if(n*i){
             const q=n*(sides+1)+i
             idx.push(q-sides-2,q-1,q,q-sides-2,q,q-sides-1)
          }
       }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(idx);geo.computeVertexNormals();shapes.push(geo)
 }
 return (x,y,z,r,h)=>{
   const seed=Math.floor(rng()*shapes.length)
   k.put(shapes[seed],seed%2?0xcae6ff:0xe4e8ff,x,y,z,r,h,r,ice,[0,rng()*tau,0])
 }
}
function overpass(scene,k,snow,drip,rail,left,right){
 const z=spanZ,y=spanY,rng=random(1073041)
 const copper=oldCopper(new T.MeshStandardMaterial({metalness:.731,envMapIntensity:1.42,roughness:.349}))
 copper.userData.localProbe='passage'
 const geom=new T.CylinderGeometry(1,1,1,32),half=Math.PI/2
 const cylinder=(x,w,r,tint)=>k.put(geom,tint,x,y,z,r,w,r,copper,[0,0,half])
 cylinder(.5*(left+right),right-left+.129,.137,0x48556a)
 const centre=trackAt(rail,z).x
 const count=Math.round((right-left)/1.361)
 for(let j=0;j<=count;j++){
   const x=left+.34+(right-left-.68)*j/count
   cylinder(x,.128,.152,0x3e3846)
   for(const sign of [-1,1])cylinder(x+.059*sign,.019,.158,0x8c7364)
   for(let j=0;j<6;j++){
     const a=tau*j/6
     k.oval(0xac7b51,x,y+.142*Math.sin(a),z+.142*Math.cos(a),.018,.018,.018,copper)
   }
 }
 for(const s of [-1,1]){
    const x=s<0?left:right
    cylinder(x-s*.083,.361,.213,0x493637)
    k.bar(0x553935,[x,y-1.337,z],[x-s*1.238,y-.126,z],.05,copper)
 }
 tessellate(scene,snow,196,19,(u,v)=>{
    const x=left+u*(right-left),q=-1.176+2.352*v,w=Math.sin(q)
    const r=.154+.089*noise(3.22*x,1.051*w)-.048*w*w+.014*(noise(18*x,8*w)-.5)
    return [x,y+r*Math.cos(q),z-r*w]
 },5.191,.257)
 for(let i=0;i<(right-left-.132)/.076;i++){
    const x=left+.072+i*.076+rng()*.029
    const distance=Math.abs(x-centre)
    const long=.32+.551*rng()**1.767
    if(distance<.842)continue
    const L=long
    const r=L*(.049+.053*rng())
    const u=rng()*.146-.058
    drip(x,y-.077,z+u,r,L)
    for(let j=0;j<2;j++)drip(x+.028*rng(),y-.114,z+u*.57+.032*rng(),r*.447,L*(.232+.494*rng()))
 }
 // A broad frozen collar gives way to the two sets of pendant crystals.
 // Keep the centre open for the rat and for the chase camera.
 for(const [dx,h,r,dz] of hangingIce){
    const x=centre+dx
    drip(x,y-.077,z+dz,r,h)
    for(let j=0;j<3;j++){
      const phase=j*Math.PI*2/3+rng()*.34
      drip(x+r*.616*Math.cos(phase),y-.084,z+dz+r*.494*Math.sin(phase),
           r*(.32+.18*rng()),h*(.219+.321*rng()))
    }
 }
}

// A fan of slate courses rises to meet the mansard on the inside of
// the turn. Small ridges of snow mark the flashing and windward edge.
function runOff(scene,k,m,snow){
 const {bar,oval}=k,rand=random(76112)
 const {z0,z1,wall}=apron
 const point=(u,z,lift=0)=>{
    const p=trackAt(apron,z),x=wall+u*p.width*2
    return [x,sheetAt(apron,x,z)+lift,z]
 }
 const N=19,step=(z0-z1)/N
 const roof=m.slate.clone();roof.side=T.DoubleSide
 const g=tessellate(scene,roof,14,N*8,(u,v)=>{
    const t=v*N
    const lift=.009*Math.pow(1-(t%1),2)
    return point(u,z0-v*(z0-z1),lift)
 })
 const {uv,position:p}=g.geometry.attributes
 for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+.054)/4.074,p.getZ(i)/4.657)
 for(let i=0;i<=N;i++){
    const z=z0-i*step
    const a=point(0,z,.003),b=point(1,z,.003)
    bar(0x232134,a,b,.008)
    if(i&&i<N){
      const [x,y]=a
      if(i%3===0){
        const [P,Q]=b
        bar(0x3b3232,[x,y-.063,z],[P,Q-.054,z],.043,'bronze')
        bar(0x4e3831,[x,y-2.851,z],[P,Q-.112,z],.054,'bronze')
      }
      const num=Math.floor((b[0]-x)/.277)
      for(let j=0;j<num;j++){
        const X=x+(j+.25+.52*(i%2))*.277
        if(X>b[0]-.024)continue
        const u=[X,sheetAt(apron,X,z)+.004,z],Z=z+.263
        const Y=sheetAt(apron,X,Z)
        if(Y)bar(0x3b4356,u,[X,Y+.008,Z],.004)
      }
    }
 }
 for(const side of [0,1]){
    tessellate(scene,snow,11,246,(u,v)=>{
       const z=z0-v*(z0-z1),p=trackAt(apron,z)
       const offset=u*(side?.162:.379)*(.641+.79*noise(z*1.978,7))
       const t=side?1-offset/(2*p.width):offset/(2*p.width)
       const cover=(side?.048:.126)*(.211+.71*noise(3.191*z,1.43*u)+.352*noise(u*7.3,z*14.5))
       return point(t,z,cover*(1-u*u)-.004)
    },.174,4.19)
    for(let i=0;i<49;i++){
       const z=z0-rand()*(z0-z1),q=point(side,z,.017)
       oval(white,...q,.047+rand()*.071,.017+rand()*.032,.062+rand()*.114,m.snow)
    }
 }
}

