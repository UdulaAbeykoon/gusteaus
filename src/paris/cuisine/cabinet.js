import * as T from 'three'
import {tipBasket} from './basket.js'
import {variety} from './drawerUse.js'
import {spiceDrawer,silverSpring,linenDrawer} from './drawerArt.js'
import {rackTravel} from './samples.js'
import {simmering} from './stock.js'
import {flourDust,steamMist} from './haze.js'
import {workshop,tau,half,grid} from '../house/workshop.js'
import {bakery} from '../house/pantry.js'
import {foodShaders} from '../house/ingredients.js'
import {leverAngle} from './flames.js'
import {tapSweep} from './basin.js'
import {sinks,tagProp} from '../house/mise.js'
import {base,pastry} from '../house/layout.js'
import {ease,mix,clamp} from '../../run.js'
const {max,min,sqrt,cos,sin,hypot,atan2,PI,pow,abs,exp}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const id=new T.Matrix4(),mat=new T.Matrix4(),at=new T.Matrix4()
const axis=new T.Quaternion()
const rotate=(x,y,z,rx,ry,rz)=>{
 axis.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
 mat.makeRotationFromQuaternion(axis)
 mat.setPosition(x,y,z)
 return mat.multiply(at.makeTranslation(-x,-y,-z))
}
const tan=0xc18652,walnut=0x7f4623,brass=0xd9a054
function content(parent,m,name,build){
 const k=workshop(parent,m,name)
 k.group.position.y=0
 build(k)
 k.close()
 k.group.traverse(o=>o.userData.architecture=false)
 return k.group
}
function drawer(k,variant){
 const {m,edge,box,bowl,ring,bar,orb,drum,shade,flat}=k
 edge(0xf8cb91,0,-.079,-.205,.557,.027,.367,m.wood)
 for(const s of [-1,1]){
    edge(0xe8b075,.273*s,-.025,-.207,.019,.125,.361,m.wood)
    edge(0xe8bf89,.271*s,.037,-.218,.018,.009,.332,m.wood)
    edge(0xe9b88f,0,-.026,-.208+s*.169,.546,.117,.017,m.wood)
    bar(0xe7a44b,[s*.287,-.046,-.094],[s*.287,-.046,-.38],.008,m.gold)
    for(let n=0;n<7;n++)box(n%2?walnut:tan,.282*s,-.067+.015*n,-.058,.003,.012,.027,m.wood)
 }
 if(variant===0){
    // A spring-mounted spoon between the two trays of silver.
    k.group.userData.inside=silverSpring(k)
    for(const i of [-1,1]){
       const x=i*.174
       edge(tan,x,-.019,-.213,.169,.083,.304,m.wood)
       edge(0x234742,x,.022,-.21,.155,.004,.288,m.velvet)
       for(let j=-1;j<=1;j++){
          const X=x+j*.049,Y=.032+(j===0?.018:0)
          const reverse=j===0?-1:1
          const point=s=>[X+.016*s*j,Y+.007*s*s,-.206+reverse*.097*s]
          bar(0xd1bfb0,point(-1.22),point(.742),.0067,m.inox)
          const c=point(-.947)
          orb(0xe9d9cd,...c,.013,.0058,.03,m.inox,[.128,j*.151,0])
          if(i<=0){
             const b=point(.823)
             orb(i<0?0xe9e1d9:brass,...b,.022,.0091,.034,i<0?m.inox:m.gold,[.112,reverse*.19*j,0])
          }else{
             const b=point(.693)
             orb(0xe9d3b6,...b,.017,.0053,.021,m.inox)
             for(let u=-1;u<=2;u++){
                const [x,y,z]=b
                bar(0xe9d8cb,[x+.008*u,y,z],[x+.008*u,y+.002,z+.057*reverse],.0021,m.inox)
             }
          }
       }
    }
 }else if(variant===1){
    k.group.userData.inside=spiceDrawer(k)
 }else{
    k.group.userData.inside=linenDrawer(k)
    for(const s of [-1,1]){
       for(let i=0;i<5;i++){
          const z=-.205+.009*sin(i),x=s*.127+.004*cos(i)
          edge(0xfff0dc,x,-.043+.019*i,z,.222,.021,.234,m.linen,[.003,.006*i,.01])
          for(const j of [0,1])edge(s>0?0x9d2b22:0x274d56,x+.062+.009*j,-.032+.019*i,z,.005,.0014,.224,m.linen)
       }
    }
 }
}
function oven(k){
 const {edge,bar,box,shade,orb,m}=k
 const black=0x352927,bronze=0x917465
 // Dimensions relative to the bottom hinge, looking down the oven axis.
 edge(black,0,.228,-.563,.898,.491,.04,m.enamel)
 edge(black,0,.026,-.285,.86,.035,.566,m.enamel)
 edge(0x4f2a21,0,.456,-.299,.868,.028,.535,m.enamel)
 for(const s of [-1,1]){
    edge(black,.422*s,.244,-.275,.023,.411,.478,m.enamel)
    for(let i=0;i<5;i++){
       edge(bronze,.397*s,.087+.074*i,-.266,.034,.017,.416,m.copper)
       edge(0x462a23,.397*s,.083+.074*i,-.043,.053,.026,.064,m.enamel)
    }
    // Amber inspection lamps set into the top corners of the box.
    for(const z of [-.365,-.353])k.drum(bronze,.395*s,.395,z,.044,.021,m.gold,[0,0,half])
    orb(0xffd28b,s*.385,.395,-.359,.034,.034,.032,m.pearl)
    for(const y of [.376,.396,.417])k.curve([[s*.415,y,-.417],[s*.343,y,-.397],[s*.339,y,-.329],[s*.409,y,-.304]],.0027,bronze,0,0,0,m.inox)
 }
 // Bent gas manifold, recessed below the wire shelf.
 for(const s of [-1,1]){
    bar(0x312325,[s*.214,.059,-.079],[s*.214,.059,-.505],.014,m.enamel)
    for(let n=0;n<22;n++){
       const z=-.105-.0177*n
       orb(0xff6833,.214*s,.076,z,.006,.004+.008*(1+cos(21*n+s))*.5,.005,m.pearl)
    }
 }
 // Enameled baffle with a spiral register and countersunk fasteners.
 edge(0x2a2326,0,.277,-.526,.682,.295,.027,m.coal)
 edge(0x423533,0,.277,-.519,.668,.267,.024,m.enamel)
 for(const s of [-1,1]){
    for(const v of [-1,1])k.drum(bronze,s*.308,.279+v*.11,-.506,.009,.006,m.inox,[half,0,0])
    for(let n=-4;n<=4;n++){
       const y=.277+n*.021
       edge(0x120c0a,.225*s,y,-.504,.162,.012,.007,m.coal)
       edge(bronze,.225*s,y+.006,-.5,.159,.004,.005,m.copper)
    }
 }
 k.drum(0x0d0c11,0,.279,-.509,.127,.014,m.coal,[half,0,0])
 for(let j=0;j<12;j++){
    const a=j*tau/12
    const point=(a,r)=>[r*sin(a),.279+r*cos(a),-.495]
    k.curve([point(a,.021),point(a+.39,.065),point(a+.51,.125)],.0031,bronze,0,0,0,m.inox)
 }
 for(const r of [.027,.051,.076,.101,.122,.128])k.ring(0x938067,0,.279,-.491,r,r,m.inox,[0,0,0],0)
 k.drum(bronze,0,.279,-.49,.023,.016,m.copper,[half,0,0])

}
function pastryShelf(k,variant,food){
 const {bar,edge,orb,m}=k,bronze=0x917465
 for(let j=-7;j<=7;j++){
    bar(bronze,[j*.049,.109,-.029],[j*.049,.109,-.488],.005,m.inox)
 }
 for(const z of [-.063,-.448])bar(bronze,[-.416,.114,z],[.416,.114,z],.007,m.inox)
 edge(0x715746,0,.122,-.253,.729,.007,.418,m.copper)
 edge(0xe8c492,0,.126,-.253,.717,.002,.403,m.linen)
 for(const s of [-1,1]){
    edge(0xbf845d,0,.133,-.253+s*.213,.741,.026,.009,m.copper)
    edge(0xbf845d,s*.365,.133,-.253,.009,.026,.427,m.copper)
 }
 const bread=bakery(k,food)
 if(variant===1){
    for(const j of [-1,0,1])bread.long(0,.128,-.239+j*.122,.054*j)
 }else if(!variant){
    for(const i of [-1,0,1])for(const j of [-1,0,1])bread.crescent(j*.214,.129,-.236+i*.129,.19*sin(3.7*i+.8*j),1.163)
 }else{
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
       const x=i*.132,z=-.249+.126*j
       for(let n=0;n<18;n++){
          const a=n*tau/18
          orb(0xe09b41,x+.049*sin(a),.136,z+.049*cos(a),.01,.016,.011,m.wood)
       }
       k.bowl(0xffc66d,x,.136,z,.053,.013,m.wood)
       k.drum(0xf8c46c,x,.144,z,.047,.009,m.china)
       for(let n=0;n<8;n++)orb(n%3?0xb51b22:0x65122b,x+.028*cos(n*2.411),.156,z+.027*sin(n*2.411),.013,.012,.013,m.china)
    }
 }

 for(const s of [-1,1]){
    edge(0x8c653f,.388*s,.106,-.221,.017,.015,.489,m.inox)
    edge(0xffddab,.388*s,.11,-.219,.007,.012,.491,m.inox)
    k.drum(0xf2ba79,.387*s,.111,.019,.0125,.021,m.gold,[0,0,half])
 }
}
// At the front lip the lamp falls off and the flame is screened by
// the tray. Dent the actual toasted surface at the spot that was sampled.
function bronzeGlow(obj,tray=null){
 const bites=tray?tray.bites:null
 const seen=new Map()
 obj.traverse(o=>{
    const m=o.material
    if(!m?.isMeshStandardMaterial)return
    if(!seen.has(m)){
       const copy=m.clone()
       copy.onBeforeCompile=m.onBeforeCompile
       copy.customProgramCacheKey=m.customProgramCacheKey
       const before=copy.onBeforeCompile
       copy.customProgramCacheKey=()=>m.customProgramCacheKey()+(tray?' sliding shelf':' oven')
       copy.onBeforeCompile=(sh,gpu)=>{
          before.call(copy,sh,gpu)
          if(tray){
             sh.uniforms.extension=tray.travel
             sh.uniforms.sampling=bites
          }
          sh.vertexShader='varying vec3 vChamber;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
             #include <begin_vertex>
             #ifdef USE_INSTANCING
                vChamber=(instanceMatrix*vec4(position,1.)).xyz;
             #else
                vChamber=position;
             #endif`)
          if(tray){
             sh.vertexShader='uniform vec3 sampling[9]; varying float freshCrumb;\n'+sh.vertexShader
             sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`
               freshCrumb=0.;
               if(vChamber.y>.129){
                  for(int i=0;i<9;i++){
                     vec3 diff=vChamber-sampling[i];
                     float u=dot(diff.xz,diff.xz)*2043.+diff.y*diff.y*941.;
                     freshCrumb=max(freshCrumb,1.-smoothstep(.238,1.,u));
                  }
                  float torn=1.+.094*sin(vChamber.x*1296.)*cos(vChamber.z*1554.);
                  vec3 down=vec3(0.,min(vChamber.y-.128,.0131*freshCrumb*torn),0.);
                  #ifdef USE_INSTANCING
                     transformed-=inverse(mat3(instanceMatrix))*down;
                  #else
                     transformed-=down;
                  #endif
               }
               #include <project_vertex>`)
             sh.fragmentShader='uniform float extension; varying float freshCrumb;\n'+sh.fragmentShader
          }
          sh.fragmentShader=('varying vec3 vChamber;\n'+sh.fragmentShader).replace('#include <opaque_fragment>',`
             vec3 deltaLamp=vec3(.378-abs(vChamber.x),.39-vChamber.y,-.359-vChamber.z);
             ${tray?'deltaLamp.z-=extension;':''}
             vec3 ovenN=inverseTransformDirection(normal,viewMatrix);
             float ovenUp=ovenN.y*.5+.5;
             float shadowing=mix(.29,1.,smoothstep(.126,.177,vChamber.y+.021*ovenN.y));
             float tungsten=.032/(.016+dot(deltaLamp,deltaLamp));
             float source=shadowing*(.117+.48*ovenUp+tungsten);
             vec3 illumination=source*vec3(1.069,.667,.319)+vec3(.231,.049,.011)*(1.-ovenUp);
             float strip=exp(-abs(vChamber.y-.09)*22.);
             outgoingLight=outgoingLight*(.19+.39*ovenUp)+illumination*diffuseColor.rgb
                   +vec3(.146,.023,.004)*strip+vec3(.076,.04,.015)*tungsten*tungsten;
             ${tray?`
             float sky=smoothstep(-.2,.12,vChamber.z+extension);
             outgoingLight+=.33*sky*diffuseColor.rgb*(.32+ovenUp);
             float flake=.808+.146*sin(2196.*vChamber.x)*sin(1663.*vChamber.z);
             outgoingLight=mix(outgoingLight,vec3(1.34,.633,.143)*flake+.147*diffuseColor.rgb,.753*freshCrumb);`:''}
             #include <opaque_fragment>`)
       }
       seen.set(m,copy)
    }
    o.material=seen.get(m)
 })
}

function fountain(parent,m,sink){
 const root=new T.Group(),scale=sink.k
 const depth=.9415+.36*scale-.921
 root.position.set(sink.x,.921,sink.spout);parent.add(root)
 const steam=steamMist(root,0,.019,0,scale)
 const liquid=new T.MeshStandardMaterial({color:0x99bcbf,roughness:.047,metalness:.714,envMapIntensity:2.614,opacity:.778,transparent:true,depthWrite:false})
 liquid.customProgramCacheKey=()=>'basin-column'
 liquid.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
       float crest=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
       float wave=sin(serviceTime*51.+place.y*162.+place.x*349.)+.634*sin(serviceTime*81.+place.y*298.);
       float sparkle=pow(.5+.5*sin(dot(normal.xy,vec2(11.,9.))+.819*wave),5.);
       outgoingLight*=.53+wave*.157;
       outgoingLight+=vec3(.769,.861,.961)*(.159+.97*crest+.973*sparkle);
       diffuseColor.a*=.619+.381*crest;
       #include <opaque_fragment>`)
 }
 const flow=m.light(liquid)
 const jet=grid(23,46,(u,v)=>{
    const a=-tau*u,w=.0083*scale*(.593+.593*v*v+.066*cos(4*a+v*21.1)+.023*sin(7*a+v*47.23))
    return [w*cos(a),depth*v,w*sin(a)]
 })
 const stream=new T.Mesh(jet,flow)
 root.add(stream)
 const ring=new T.InstancedMesh(new T.TorusGeometry(.043,.0022,6,42),flow,3)
 const spray=new T.InstancedMesh(new T.SphereGeometry(1,8,7),flow,61)
 ring.frustumCulled=spray.frustumCulled=false
 root.add(ring,spray)
 const temp=new T.Object3D()
 return (t,volume,hot,hit)=>{
    const f=min(volume,1),width=sqrt(volume),level=depth-hit
    steam(t,hot)
    root.visible=f>.003
    if(!root.visible)return
    stream.scale.set(width*(1+.061*sin(39*t)),level*f/depth,width)
    stream.position.y=depth-level*f
    stream.rotation.y=t*17.183
    spray.visible=f>.86;ring.visible=f>.86&&hit<.011
    for(let i=0;i<ring.count;i++){
       const a=(i/3+t*1.91)%1
       temp.position.set(0,.0023-.00147*a,0)
       temp.rotation.set(half,0,0)
       temp.scale.setScalar((.21+2.117*a)*scale)
       temp.scale.z*=1-a
       temp.updateMatrix();ring.setMatrixAt(i,temp.matrix)
    }
    ring.instanceMatrix.needsUpdate=true
    for(let i=0;i<spray.count;i++){
       const phase=(.618*i+t*(3.113+.613*cos(i)))%1,a=i*2.399
       const R=(.011+.078*phase)*(.923+.279*sin(i*2.864))*scale
       const h=(.061+.021*cos(5*a))*4*phase*(1-phase)
       temp.position.set(cos(a)*R,h*scale,sin(a)*R)
       temp.position.y+=hit*(1-phase*phase)
       const rad=.00192+.00128*sin(i*3.168)
       temp.scale.set(rad,rad*(1.311+abs(cos(phase*PI))),rad)
       temp.rotation.set(.361*sin(a),0,.371*cos(a))
       temp.updateMatrix();spray.setMatrixAt(i,temp.matrix)
    }
    spray.instanceMatrix.needsUpdate=true
 }
}
function powder(parent){
 const haze=flourDust(parent)
 const flour=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
   new T.MeshBasicMaterial({color:0xffe5bc,transparent:true,opacity:.826,depthWrite:false}),512)
 const dot=new T.Object3D()
 flour.position.set(pastry.x,.944,pastry.z+.112);parent.add(flour)
 flour.frustumCulled=false
 return t=>{
    haze(t)
    flour.visible=t>=0&&t<1.669
    if(!flour.visible)return
    for(let i=0;i<flour.count;i++){
       const f=clamp((t-.116*sin(9.73*i))/(.761+.476*cos(13.01*i)+.273)),a=2.39997*i
       const r=(.046+.207*f)*(.76+.24*cos(8.344*i))
       const flick=ease(.43,.9,sin(i*16.42))
       const h=.146+.137*abs(cos(i*15.01))+.323*flick
       dot.position.set(r*sin(a)+.063*f*f,h*4*f*(1-f),r*cos(a)+f*.041-flick*.536*f)
       dot.scale.setScalar((.00089+.00112*abs(sin(5.77*i)))*sin(PI*f)**.367)
       dot.updateMatrix();flour.setMatrixAt(i,dot.matrix)
    }
    flour.instanceMatrix.needsUpdate=true
 }
}
export function cabinet(k,change){
 const {m,group,pieces,hardware}=k
 const flow=sinks.map(o=>fountain(group,m,o))
 const mist=powder(group)
 const covers=simmering.filter(s=>s.cover).map(site=>({site,lift:0,fog:null}))
 const was=new Map(),made=new Map(),past=new Set(),racks=new Set()
 let food
 const shift=(parts,move)=>{
    if(parts)for(const p of parts)change(p,move,false,m)
 }
 function open(site){
    let obj=made.get(site.key)
    if(obj)return obj
    const {x,y,z,w,u,v,type}=site
    const which=variety(site)
    const isOven=type==='oven'
    if(isOven)food??=foodShaders(m)
    const shape=isOven?oven:kk=>drawer(kk,which)
    obj=content(group,m,isOven?'Au four':'Couverts',shape)
    if(isOven){
       bronzeGlow(obj)
       const shelf=content(obj,m,'Plaque de cuisson',kk=>pastryShelf(kk,site.j+1,food))
       const tray={shelf,travel:{value:0},bites:{value:Array.from({length:9},()=>V(100,0,0))}}
       bronzeGlow(shelf,tray)
       obj.userData.tray=tray
    }
    obj.position.set(x,y,z);obj.rotation.y=atan2(u,v)
    if(!isOven)obj.scale.x=(w-.034)/.56
    made.set(site.key,obj)
    return obj
 }
 function prop(event,t,dynamics){
    const {kind,spec,key,covered}=event
    const {x,y,z}=spec
    const f=clamp(t/event.duration)
    const decay=exp(-5*f)*sin(31.7*f)
    const amp=sin(PI*f)
    const record=pieces.get(key)
    if(!record)return
    if(covered){
       const q=ease(0,.231,f)*(1-ease(.692,1,f))
       const h=spec.args[4]
       const hinge=rotate(x,y+h,z,.351*q,.194*q,.147*q)
       hinge.elements[13]+=.174*q
       shift(hardware.get(tagProp('lid',x,y,z)),hinge)
    }else if(kind==='plate'){
       for(const p of record.list){
          if(p.material===m.soft||p.material===m.boxshade)continue
          const w=1+(p.start.elements[13]-y)*12
          const spin=rotate(x,y,z,.021*w*decay,0,.037*w*decay)
          spin.elements[13]+=.0086*w*abs(decay)
          change(p,spin,false,m)
       }
    }else if(event.roll){
       const q=tipBasket(event.roll,t,spec.args[3]||.179)
       const spin=rotate(x,y,z,q.rx,0,q.rz)
       spin.elements[13]+=q.lift
       shift(record.list,spin)
       for(const item of dynamics.baskets.get(key)){
          if(item.stowed)shift(pieces.get(item.spec.key).list,spin)
       }
    }else{
       const towel=kind==='towel'
       const a=kind==='bouquet'?.504:kind==='whisk'?.179:.147
       const damp=sin(4*PI*f)*amp
       const spin=rotate(x,y,z,a*damp*.349,.044*damp,a*damp*.483)
       spin.elements[13]+=towel?.014*amp:.003*abs(damp)
       shift(record.list,spin)
    }
 }
 return r=>{
    const fixtures=r.interaction?.fixtures
    if(!fixtures)return
    const t=r.clock,vol=[0,0],hot=[0,0]
    for(const q of r.broth.heat.rings){
       const {site:{i,x,y,z,v,key},angle,power,kick}=q
       k.power[i]=power+.471*kick
       // The two griddles and two shallow pans supply their own pilot
       // intensity while the cookware is visible.
       if(!q.site.flat&&!q.site.shallow)m.rangeGlow.value[i]=k.power[i]
       if(was.get(key)===angle)continue
       was.set(key,angle)
       shift(hardware.get(key),rotate(x,y,z,0,0,v*leverAngle(angle)))
    }
    for(const [key,q] of fixtures.interactive){
       const {site,f}=q,{x,y,z,u,v,type}=site
       if(type==='tap'){
          const i=sinks.indexOf(site.sink)
          vol[i]+=f;if(site.hot)hot[i]=f
       }
       if(type==='drawer'&&f){
          const c=r.interaction.current
          open(site).userData.inside?.(site,c?.drawer===site?c:null,q,t)
       }
       if(type==='oven'&&f){
          const {shelf,travel,bites}=open(site).userData.tray
          travel.value=shelf.position.z=q.b.travel||0
          let i=0
          for(const bite of r.interaction.bites){
             if(bite.oven!==key||i>=bites.value.length)continue
             bites.value[i++].set(bite.bake.side,bite.y-y,bite.bake.depth-rackTravel)
          }
          while(i<bites.value.length)bites.value[i++].set(100,0,0)
       }
       if((was.get(key)||0)===f)continue
       was.set(key,f)
       const pieces=hardware.get(key)
       if(type==='tap'){
          shift(pieces,rotate(x,y,z,0,(site.hot?-1:1)*tapSweep*f,0))
          continue
       }
       if(!f){
          if(made.has(key))made.get(key).visible=false
          if(type==='oven')shift(hardware.get(key+'-rail'),id)
          shift(pieces,id);continue
       }
       const interior=open(site)
       interior.visible=true
       if(type==='drawer'){
          const d=f*site.reach
          shift(pieces,mat.makeTranslation(u*d,0,v*d))
          interior.position.set(x+u*d,y,z+v*d)
       }else{
          const hinge=rotate(x,y,z,half*v*f,0,0)
          shift(pieces,hinge)
          // The handle telescopes as the door approaches the tile.
          const distance=.039*ease(.292,.974,f)
          shift(hardware.get(key+'-rail'),hinge.multiply(at.makeTranslation(0,0,-v*distance)))
       }
    }
    for(let i=0;i<flow.length;i++){
       const s=sinks[i]
       const distance=hypot(r.pos.x-s.x,r.pos.z-s.spout)
       const height=s.k*.33
       const back=(1-ease(.029,.066,distance))*min(height,.091+.101*r.stand)
       flow[i](t,vol[i],hot[i],fixtures.washing===s?back:0)
    }
    mist(t-fixtures.flour)
    for(const cover of covers){
       const {site}=cover,{cover:key,x,z,rim,radius:R}=site
       const {ux,uz,lid,fire}=r.broth.pans[site.i]
       const f=ease(0,1,lid)
       const hot=fire?.warmth||0
       const pressure=max(0,hot-.671)*(1-f)
       const wobble=pressure*(.017*sin(19.07*t+x)+.012*sin(41*t-z))
       const emission=f*(fire?.233+hot*.799:1)+pressure*(.211+.079*sin(13*t))
       if(emission>0&&!cover.fog)cover.fog=steamMist(group,x,rim-.026,z,R*5.244)
       if(cover.fog)cover.fog(t,emission)
       if(cover.lift===f&&cover.rock===wobble)continue
       cover.lift=f;cover.rock=wobble
       const hinge=rotate(x,rim,z,1.37*uz*f+wobble,.06*f,-1.37*ux*f)
       const h=hinge.elements
       h[12]+=ux*R*1.336*f;h[14]+=uz*R*1.336*f
       h[13]+=R*(.687*sin(PI*f)+.197*f+abs(wobble))
       shift(hardware.get(key),hinge)
    }
    for(const key of racks)if(!fixtures.racks.has(key)){
       shift(hardware.get(key),id);racks.delete(key)
    }
    for(const [key,event] of fixtures.racks){
       shift(hardware.get(key),event.matrix)
       racks.add(key)
    }
    for(const event of past)if(!fixtures.events.has(event.key)){
       prop(event,event.duration,r.interaction.dynamics);past.delete(event)
    }
    for(const event of fixtures.events.values()){
       prop(event,t-event.at,r.interaction.dynamics);past.add(event)
    }
 }
}

