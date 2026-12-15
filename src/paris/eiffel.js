// Paris skyline. The lit and unlit sections of each pier use the very same
// profile as the collision model. Distances, including the antenna, are metres.
import * as T from 'three'
import {kit} from './kit.js'
import {tower,stations,levels,ironProfile} from './geography.js'
import {random} from './map.js'
import {halo} from './materials.js'
const tau=Math.PI*2,signs=[-1,1]
const tint=0x955136,ochre=0xb87743,brass=0xeba24b,light=0xffdb88
const centre=(a,b)=>a.map((v,i)=>(v+b[i])*.5)
const V=(x,y,z)=>new T.Vector3(x,y,z)

function surface(uniforms,lamps=false){
 const m=new T.MeshStandardMaterial({fog:false,roughness:lamps?.32:.592,metalness:lamps?.17:.427})
 m.customProgramCacheKey=()=>'ironwork-'+lamps
 m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms)
    s.vertexShader='varying vec3 worldGirder;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 section=vec4(transformed,1.);
      #ifdef USE_INSTANCING
         section=instanceMatrix*section;
      #endif
      worldGirder=(modelMatrix*section).xyz;
      #include <project_vertex>`)
    s.fragmentShader='varying vec3 worldGirder;uniform float nightfall;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float d=length(worldGirder-cameraPosition);
      float projection=smoothstep(91.,590.,d);
      float height=worldGirder.y;
      float glow=.52+.448*pow(.5+.5*cos(1.01+height*.338),3.);
      glow+=.227*pow(.5+.5*cos(height*.073),2.);
      vec3 gold=vec3(.914,.378,.071);
      vec3 wash=mix(vec3(.046,.018,.006),gold*glow,nightfall);
      vec3 metal=diffuseColor.rgb;
      ${lamps?`outgoingLight=metal*mix(.836,4.7,nightfall);`:`
        float broad=.242+.758*smoothstep(.115,.612,metal.r);
        vec3 local=outgoingLight+wash*broad*mix(.074,.472,smoothstep(7.,244.,d));
        vec3 aerial=mix(metal*vec3(.721,.711,.799),wash*(.245+1.153*broad),nightfall);
        outgoingLight=mix(local,aerial,projection);
      `}
      vec3 mist=mix(vec3(.69,.351,.234),vec3(.095,.115,.231),nightfall);
      outgoingLight=mix(outgoingLight,mist,.471*smoothstep(255.,2140.,d));
      outgoingLight*=1.-.292*smoothstep(812.,1471.,d)*nightfall;
      #include <opaque_fragment>`)
 }
 return m
}
function lights(group,points,uniforms){
 const geometry=new T.BufferGeometry()
 const pos=[],values=[]
 for(const [x,y,z,r,s] of points){pos.push(x,y,z);values.push(r,s)}
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('bulb',new T.Float32BufferAttribute(values,2))
 const sh=new T.ShaderMaterial({
   uniforms:{...uniforms,lens:{value:halo()}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`
   uniform float nightfall,clock,screen;
   attribute vec2 bulb;
   varying vec3 t;
   void main(){
      vec4 view=modelViewMatrix*vec4(position,1.);
      float d=length(view.xyz);
      float phase=fract(clock*(.627+.323*bulb.y)+bulb.y*136.7);
      float pulse=pow(max(0.,1.-abs(phase-.5)*10.),4.);
      float hot=.784+.216*sin(16.3*bulb.y+clock*1.883);
      float corona=mix(.116,3.163,smoothstep(1.3,9.,bulb.x));
      float pixel=screen*bulb.x/max(2.,-view.z);
      gl_PointSize=clamp(pixel*(1.+1.113*pulse)+3.1,2.73,screen*.157);
      float glow=.52*hot+.489*corona+pulse*2.94;
      t=mix(vec3(1.,.431,.094),vec3(1.,.931,.79),pulse)*glow*(.065+.935*nightfall);
      t*=mix(1.,.483,smoothstep(782.,1477.,d))*smoothstep(.1,1.68,d)*(.349+.651*smoothstep(.07,2.08,pixel));
      view.z+=min(.36*bulb.x,d*.0026);
      gl_Position=projectionMatrix*view;
   }`,
   fragmentShader:`uniform sampler2D lens;varying vec3 t;
     void main(){gl_FragColor=vec4(t,texture2D(lens,gl_PointCoord).a);}`
 })
 group.add(new T.Points(geometry,sh))
}
export function ironLady(scene,scans){
 const group=new T.Group()
 group.name='Tour Eiffel';scene.add(group)
 const k=kit(group,64),{bar,box,tube,oval,put}=k
 const rand=random(87629)
 const uniforms={nightfall:{value:1},clock:{value:0},screen:{value:960}}
 const steel=surface(uniforms),bulb=surface(uniforms,true)
 const glows=[]
 const at=(x,y,z)=>[tower.x+x,y,tower.z+z]
 const side=(i,u,v,y)=>i===0?at(u,y,v):i===1?at(v,y,-u):i===2?at(-u,y,-v):at(-v,y,u)
 const beam=(a,b,w=.47,color=ochre,material=steel)=>bar(color,a,b,w,material,'box')
 const spot=(a,size)=>glows.push([...a,size,rand()])
 const rail=(p,q,w,c)=>bar(c,p,q,w,steel)
 const iron=(a,b,w,t=tint)=>{
    beam(a,b,w,t)
    // Heavier plates where the beams meet the lattice.
    k.range(175)
    const f=.169
    beam(a,a.map((v,i)=>v+(b[i]-v)*f),w*1.214,ochre)
    beam(b,b.map((v,i)=>v+(a[i]-v)*f),w*1.214,ochre)
    k.range(0)
 }
 // Piers are hollow square lattice trunks, curving and tapering continuously.
 for(const X of signs)for(const Z of signs){
    const p=at(X*50.23,2.099,Z*50.23)
    box(0x9f8d7a,...p,24.54,4.198,24.54,scans.brick)
    box(0xc4ad88,p[0],4.13,p[2],24.631,.36,24.631,steel)
    for(const side of signs)for(const axis of [0,1]){
       const u=axis?0:side*12.22,v=axis?side*12.22:0
       const floor=axis?[24.514,.379,.377]:[.377,.379,24.514]
       box(tint,p[0]+u,.342,p[2]+v,...floor,steel)
       for(let l=-5;l<=5;l++)box(0x795949,p[0]+u+(axis?l*2.141:0),2.159,p[2]+v+(axis?0:l*2.141),.297,3.46,.296,steel)
    }
    const square=h=>{
       const {o,r}=ironProfile(h)
       return [[1,1],[1,-1],[-1,-1],[-1,1]].map(([x,z])=>at(X*(o+x*r),h,Z*(o+z*r)))
    }
    let prev=square(4.2)
    for(let i=1;i<stations.length-1;i++){
      const [Y,,,n]=stations[i],step=(stations[i+1][0]-Y)/n
      for(let j=1;j<=n;j++){
         const y=Y+j*step,arr=square(y)
         const g=Math.max(.46,1-y*.00265)
         for(let h=0;h<4;h++){
            const j=(h+1)%4,a=prev[h],b=prev[j],c=arr[j],d=arr[h]
            iron(a,d,1.056*g,h===0?brass:tint)
            beam(d,c,.651*g)
            if(y<120||h===0||h===3){
               beam(a,c,.481*g,ochre);beam(b,d,.416*g,brass)
               k.range(167)
               const middle=centre(a,c)
               box(tint,...middle,g*.911,g*1.126,g*.947,steel)
               for(const [s,t] of [[a,b],[d,c]]){
                  beam(centre(s,t),middle,.195*g)
                  beam(centre(s,t),centre(middle,s),.114*g)
                  beam(centre(s,t),centre(middle,t),.114*g)
               }
               k.range(0)
            }
            if(h<2||h===3){
              spot(d,h===0?5.76:2.916)
              beam(d,centre(d,a),.237*g,light,bulb)
            }
         }
         prev=arr
      }
    }
 }
 // Iron arches beneath the first gallery with secondary latticework and fans.
 for(let s=0;s<4;s++){
    const line=(u,f)=>side(s,u,49.76-18.28*(f/53.2),f)
    let last=null
    for(let j=0;j<=54;j++){
       const a=Math.PI*j/54
       const p=line(42.366*Math.cos(a),4.18+47.962*Math.sin(a))
       const q=line(44.338*Math.cos(a),4.18+49.711*Math.sin(a))
       const r=line(44.338*Math.cos(a),53.723)
       if(last){
          beam(last.p,p,1.026,brass);beam(last.q,q,.703,tint)
          beam(last.p,q,.346,tint)
          if(j%2)beam(p,last.q,.296,ochre)
          beam(last.q,r,.261,ochre)
          beam(last.r,r,.673,ochre)
       }
       beam(q,r,.236,tint)
       if(j%2===0)spot(p,2.12)
       last={p,q,r}
    }
 }
 // The four separate columns meet above the second storey.
 const course=[]
 for(let i=3;i<stations.length-1;i++){
    const [Y,,,n]=stations[i],step=(stations[i+1][0]-Y)/n
    for(let j=0;j<n;j++)course.push(ironProfile(Y+j*step))
 }
 course.push(ironProfile(276))
 for(let s=0;s<4;s++){
    for(let i=1;i<course.length;i++){
       const corners=({o,r,y})=>signs.map(sgn=>side(s,sgn*(o-r),o+r,y))
       const [a,b]=corners(course[i-1]),[c,d]=corners(course[i])
       beam(a,b,.522,brass);beam(a,d,.393,ochre);beam(b,c,.317,tint)
       const middle=centre(c,d),base=centre(a,b)
       beam(middle,base,.235)
       k.range(280)
       beam(centre(a,d),c,.207);beam(centre(b,c),d,.212)
       for(const u of [a,b])beam(centre(u,base),middle,.134,tint)
       k.range(0)
    }
 }

 // Deck fascia, glazed arcades, warm balustrades and a brass observation ring.
 const floor=scans.tile.clone()
 for(const tex of ['map','normalMap','roughnessMap','aoMap']){
   const t=floor[tex]=floor[tex].clone()
   t.repeat.set(17,17);t.needsUpdate=true
 }
 const ring=new T.TorusGeometry(1,.0076,6,96)
 for(const [j,{y,width:w,depth}] of levels.entries()){
    const D=w*.5,n=[36,22,13][j]
    box(0x392d2e,...at(0,y-depth*.5,0),w,depth-.041,w,steel)
    // Deep girders and open webbing at the soffit. This level is seen
    // almost entirely from below when crossing the esplanade.
    k.range(238)
    const soffit=y-depth-.092,q=D-.283,pitch=j===0?11:j===1?7:4
    for(let m=0;m<=pitch;m++){
       const a=(m*2/pitch-1)*q
       for(let axis=0;axis<2;axis++){
          const here=(u,h)=>axis?at(u,h,a):at(a,h,u)
          beam(here(-q,soffit),here(q,soffit),.31,0x462e29)
          beam(here(-q,soffit-.91),here(q,soffit-.91),.367,tint)
          const n=2*pitch
          for(let l=0;l<n;l++){
             const u=(2*l/n-1)*q,b=u+2*q/n
             beam(here(u,soffit),here(b,soffit-.91),.089,0x915736)
             beam(here(u,soffit-.91),here(b,soffit),.091,0x744333)
             if(!axis)beam(here(u,soffit-.049),here(b,soffit-.049),.038,light,bulb)
             if(l%2===1&&m%2===0){
                box(light,...here(u,soffit-1.07),.41,.219,.41,bulb)
                spot(here(u,soffit-1.264),.987)
             }
          }
       }
    }
    k.range(0)
    box(0xddd2c9,...at(0,y-.046,0),w,.091,w,floor)
    for(const [off,h,c] of [[.17,.316,brass],[depth-.13,.266,brass],[depth-.581,.281,tint]]){
       box(c,...at(0,y-off,0),w+.311,h,w+.311,steel)
    }
    for(let s=0;s<4;s++){
       const place=(u,h,f=0)=>side(s,u,D+f,y+h)
       for(const h of [-.26,-depth+.322]){
          beam(place(-D,h,.173),place(D,h,.173),.147,light,bulb)
       }
       for(let i=0;i<n;i++){
          const u=(i+.5)*w/n-D
          const w1=w/n-.204,h=depth-.891
          box(i%3?0xffb347:0xf28625,...place(u,-depth*.5,.039),s%2?.13:w1,h,s%2?w1:.13,bulb)
          beam(place(u-w1*.54,-.038,.112),place(u-w1*.54,-depth,.112),.139,ochre)
          if(i%2)spot(place(u,-depth*.5,.421),3.47)
          k.range(146)
          beam(place(u,-.387,.179),place(u,-depth+.539,.179),.058,tint)
          beam(place(u-w1*.48,-.827,.172),place(u+w1*.48,-.827,.172),.063,tint)
          k.range(0)
       }
       for(const sign of signs){
          // Openings on all four sides let the player leap and dive freely.
          const end=sign*1.917
          for(const h of [.172,.847,1.101]){
             rail(place(sign*(D-.179),h,-.179),place(end,h,-.179),h>1?.062:.037,h>1?brass:tint)
          }
          const n=Math.floor((D-2.14)/1.248)
          for(let i=0;i<=n;i++){
             const u=end+sign*i/n*(D-2.096)
             rail(place(u,0,-.179),place(u,1.116,-.179),.059,tint)
             if(i===0||i%4===2){
                oval(0xffbd60,...place(u,1.185,-.179),.103,.132,.103,bulb)
                spot(place(u,1.191,-.179),1.16)
             }
             if(i===0)continue
             const t=u-sign*(D-2.096)/n
             k.range(97)
             for(let h=1;h<=5;h++){
                const q=t+(u-t)*h/6
                rail(place(q,.159,-.179),place(q,.86,-.179),.017,tint)
             }
             for(const [h,H] of [[.17,.851],[.851,.17]])rail(place(u,h,-.179),place(t,H,-.179),.018,ochre)
             k.range(0)
          }
       }
    }
    if(j===2){
       const rings=[4.339,4.426,6.178,7.91,8.143]
       for(const r of rings)put(ring,ochre,...at(0,y+.002,0),r,r,.866,steel,[Math.PI/2,0,0])
       for(let i=0;i<156;i++){
          const a=i*tau/156,v=(r,t=0)=>at(Math.cos(a+t)*r,y+.0038,Math.sin(a+t)*r)
          beam(v(i%3?7.967:7.62),v(8.139),.019,brass)
          if(!(i%13))for(const sign of signs){
             beam(v(7.231),v(6.186,sign*.024),.027,brass)
             beam(v(5.76),v(6.186,sign*.024),.026,brass)
          }
       }
    }
 }
 const floorY=tower.h
 // A small enclosed cabin is set back from the open viewing platform.
 for(const [off,w,h,c] of [[.19,8.4,.392,ochre],[4.33,8.26,8.417,tint],[3.213,8.491,.247,brass],[6.551,8.566,.42,ochre],[8.532,8.637,.493,brass]]){
    box(c,...at(0,floorY+off,0),w,h,w,steel)
 }
 for(let s=0;s<4;s++)for(let i=-3;i<=3;i++){
   for(const y of [1.716,4.721,7.472]){
      const w=.991
      box(0xffbd65,...side(s,i*1.131,4.151,y+floorY),s%2?.041:w,y>7?1.172:2.123,s%2?w:.041,bulb)
      const top=y>7?.586:1.061
      beam(side(s,i*1.131,4.192,floorY+y-top),side(s,i*1.131,4.192,floorY+y+top),.037,tint)
   }
 }
 // Lattice spire, beacon and antenna.
 tube(tint,...at(0,293.36,0),1.73,17.26,steel)
 for(let j=0;j<8;j++){
    const y=284.424+j*2.16,r=4.77-.384*j,top=r-.384
    for(let s=0;s<4;s++){
       const a=side(s,r,r,y),b=side(s,top,top,y+2.16),c=side(s,-top,top,y+2.16)
       beam(a,b,.322,brass);beam(a,c,.229);beam(c,b,.195)
    }
 }
 for(const [y,h,w,c] of [[284.832,.839,5.59,tint],[285.511,.563,5.02,light],[301.376,1.267,3.77,brass],
    [302.421,1.368,3.154,light],[304.64,3.171,1.623,tint],[313.99,15.88,.641,ochre],
    [325.81,8.387,.242,0xe4d0c3]]){
   tube(c,...at(0,y,0),w,h,c===light?bulb:steel)
 }
 for(let j=0;j<10;j++){
    const y=305.11+j*1.827
    tube(j%2?0xe95d21:0xf8dcaf,...at(0,y,0),.731,.601,steel)
    if(!j||j===9)spot(at(0,y,0),6.47)
 }
 spot(at(0,303.317,0),20.87);spot(at(0,330,0),7.4)
 lights(group,glows,uniforms)
 // Twin slowly sweeping rays. Integrated attenuation through the beam volume
 // keeps their silhouettes soft when seen through the winter air.
 const beacon=new T.Group();beacon.position.set(...at(0,303.118,0));group.add(beacon)
 const glow=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,
   uniforms,vertexShader:`
   varying vec3 pos;
   void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
   varying vec3 pos;
   uniform float nightfall;
   void main(){
      float t=clamp(.5+pos.y/540.,0.,1.);
      float light=pow(1.-t,2.28);
      gl_FragColor=vec4(.38,.509,.758,.086*nightfall*nightfall*light);
   }`})
 for(const s of signs){
   const cone=new T.Mesh(new T.CylinderGeometry(25.311,.366,540,26,1,true),glow)
   cone.quaternion.setFromUnitVectors(V(0,1,0),V(s,.031,0).normalize())
   cone.position.set(s*269.87,8.369,0)
   beacon.add(cone)
 }
 const active=k.close()
 return (p,t,night,size)=>{
   uniforms.nightfall.value=night;uniforms.clock.value=t;uniforms.screen.value=size
   beacon.rotation.y=.681+t*.197
   active(p,night)
 }
}
