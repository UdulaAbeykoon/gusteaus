import * as T from 'three'
import {surfaceCount,layerRadius,houseScale,roundScale} from './bouillonFlow.js'
import {flat,indent,simmerLight} from './meniscus.js'
import {potager,garnishShapes,simmerBubbles,simmerShapes} from './potager.js'
import {count as drops} from './splash.js'
import {splashEdge,sprayPool} from './pourOver.js'
import {surfaceLookup} from './waves.js'
import {grid} from '../house/grid.js'
import {simmering,houseSoup,brothColor} from './stock.js'
import {agaric} from './agaric.js'
import {flavours,slices,pieceRadius} from './stations.js'
import {produce} from './market.js'
import {ease,mix,clamp} from '../../run.js'
const {cos,sin,max,min,sqrt,abs,PI}=Math
const TAU=2*PI
const v=(x,y,z)=>new T.Vector3(x,y,z)
const unit=value=>({value})
const vert=`
 #ifndef PORTION
    attribute vec3 swell;
 #endif
 uniform float moment;
 uniform vec4 rotationFlow,waterline,swimmer,spoonWake;
 varying vec2 stovePoint;
 varying float slopeLength;
 // Radius normalised to the inside of the rolled steel lip. Displacement
 // stays in metres so a splash has the same height in a narrow pan.
 float level(vec2 p) {
    float d=length(p), fade=1.-smoothstep(.879,.986,d);
    float s=moment;
    #ifdef PORTION
       s*=.612;
    #endif
    float roll=sin(19.73*p.x+7.7*p.y-4.36*s)*cos(12.61*p.y+1.98*s);
    float ripples=.00092*roll+.00056*sin(17.31*p.y-6.62*s+1.8*roll);
    float whirl=rotationFlow.y;
    ripples+=whirl*(.0046-.017*exp(-4.4*d*d)+.00174*sin(10.9*d+2.2*s+1.72*roll));
    float wave=length(p-waterline.xy), r=wave-4.81*waterline.z;
    ripples+=.0021*waterline.w*exp(-2.4*waterline.z)*exp(-4.42*r*r)*sin(10.12*r+.491);
    float wake=length(p-swimmer.xy);
    ripples+=swimmer.w*.00162*exp(-wake*1.43)*sin(19.37*wake-14.31*s);
    vec2 st=p-spoonWake.xy;
    float spoon=length(st);
    ripples+=spoonWake.z*(.0041*exp(-9.631*spoon*spoon)*sin(11.17*spoon)+.00173*exp(-2.64*spoon)*cos(26.*spoon-18.27*s));
    #ifdef PORTION
       return .467*fade*ripples+.00228*smoothstep(.872,.998,d);
    #endif
    return fade*ripples+.00492*smoothstep(.893,.998,d);
 }
`
const frag=`
 uniform float moment,creamAmount;
 uniform sampler2D foodField;
 uniform vec4 rotationFlow,waterline,swimmer,spoonWake;
 varying vec2 stovePoint;
 varying float slopeLength;
 float soupHash(vec2 p) {
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
 }
 float soupNoise(vec2 p){
    vec2 cell=floor(p);
    vec2 a=fract(p); a=a*a*(3.-2.*a);
    return mix(mix(soupHash(cell),soupHash(cell+vec2(1,0)),a.x),mix(soupHash(cell+vec2(0,1)),soupHash(cell+1.),a.x),a.y);
 }
 // Tiny glints of fat. Return the distance to the meniscus of the nearest.
 float pools(vec2 pt){
    vec2 id=floor(pt),f=fract(pt);
    float d=1.e6;
    for(int j=-1;j<=1;++j)for(int i=-1;i<=1;++i){
       vec2 cell=vec2(float(i),float(j));
       vec2 off=vec2(soupHash(id+cell),soupHash(id+cell+176.53));
       float size=soupHash(id+cell+12.53);
       d=min(d,length(f-cell-off)-(.032+.243*size*size*size));
    }
    return d;
 }
`
const tint=`
    vec2 pt=stovePoint;
    float r=length(pt);
    float foot=texture2D(foodField,.5+.5*pt).r;
    float a=rotationFlow.x+.246*moment+.487*sin(.816*moment+2.36*r)+.39*rotationFlow.y-2.83*r;
    a+=rotationFlow.z*1.859*r;
    #ifdef PORTION
       a=.028*moment+.039*sin(moment*.671+2.37*r)-1.247*r;
    #endif
    vec2 churn=mat2(cos(a),sin(a),-sin(a),cos(a))*pt;
    float large=soupNoise(churn*4.18-vec2(.057*moment,.161*moment));
    vec2 domains=churn*vec2(3.,2.7)+vec2(large,large*1.37);
    float ribbon=soupNoise(domains*3.1+.19*moment);
    float middle=soupNoise(domains*4.69-.171*moment);
    float small=soupNoise(churn*48.2+vec2(middle));
    float particles=soupNoise(103.*churn+3.1*ribbon);
    float creamy=.316*large+.372*ribbon+.211*middle+.101*small;
    float band=smoothstep(.424,.581,creamy)*(1.-smoothstep(.621,.686,creamy));
    float fat=pools(22.*churn+vec2(large*.12));
    float edgeAA=clamp(fwidth(fat)*.71,.012,.427);
    float gleam=1.-smoothstep(.009,.009+edgeAA,abs(fat));
    float bead=1.-smoothstep(-edgeAA,edgeAA,fat);
    float rim=smoothstep(.621,.971,r);
    float fleck=pow(particles,7.)*(1.-smoothstep(.018,.04,length(fwidth(pt))));
    float head=smoothstep(.827,.937+.043*ribbon,r)*smoothstep(.241,.894,particles);
    head+=smoothstep(.742,.931,particles)*smoothstep(.455,.846,creamy)*(.381+.621*rotationFlow.z);
    // Thick and thin parts of a poured spiral of cream. Shear it
    // near moving ingredients, and break up its edges as it foams.
    float curled=2.71+rotationFlow.x+.197*moment+.543*sin(1.41*moment+3.*r);
    vec2 uvCream=mat2(cos(curled),sin(curled),-sin(curled),cos(curled))*pt;
    float warp=soupNoise(3.87*uvCream+.136*moment);
    float dist=length(pt-swimmer.xy);
    float push=swimmer.w*exp(-5.64*dist*dist);
    float stretch=8.947*r+3.721*rotationFlow.z*r+1.19*warp+.089*middle+.062*ribbon+push;
    float tendon=dot(uvCream,vec2(sin(stretch),cos(stretch)));
    float drag=sin(4.51*stretch+.316*moment);
    float broken=smoothstep(.13,.49,warp*.73+.24*large+.149*drag);
    float fade=smoothstep(.041,.217,r)*(1.-smoothstep(.646,.873,r))*(1.-.578*rotationFlow.z);
    float width=.006+.033*(.68*warp+.34*ribbon)+.009*drag;
    float cream=creamAmount*fade*broken*clamp(
       1.-smoothstep(.0,width*1.591+.003,abs(tendon))
       +.491*(1.-smoothstep(.003,.016,abs(tendon-.024-.143*width)))
       +.368*(1.-smoothstep(.002,.011,abs(tendon+.044+.183*width))),.0,1.);
    vec3 puree=diffuseColor.rgb;
    puree*=.618+.638*creamy+.136*particles;
    puree=mix(puree,sqrt(puree)*vec3(1.18,.92,.54),band*(.218+.116*rotationFlow.z)+bead*.177);
    puree=mix(puree,vec3(.993,.784,.473),cream*.944);
    puree+=vec3(.181,.086,.027)*gleam*(1.-.48*rim);
    puree=mix(puree,vec3(.926,.613,.263),clamp(.236*fleck+.728*head,0.,.82));
    #ifdef PORTION
       // Smaller waves and a silkier sheen in a served bowl. Retain
       // the hot reflections and the film round the porcelain lip.
       puree*=1.127-.417*rim;
    #else
       puree*=1.-.391*rim;
    #endif
    puree*=1.-.438*foot;
    puree*=1.-swimmer.w*.66*exp(-10.41*dot(pt-swimmer.xy,pt-swimmer.xy));
    puree*=1.-spoonWake.w*.37*exp(-28.31*dot(pt-spoonWake.xy,pt-spoonWake.xy));
    diffuseColor.rgb=puree;
`
const oilNormal=`
    vec3 sU=dFdx(-vViewPosition),sV=dFdy(-vViewPosition);
    vec3 nx=cross(sV,normal),ny=cross(normal,sU);
    float determinant=dot(sU,nx);
    float surface=.00427*foot+.000344*cream+.000157*bead+.000078*gleam+.000238*small+.000244*band+.000056*particles+.000384*head;
    #ifdef PORTION
       surface*=.254+.18*rim;
    #endif
    vec3 slope=sign(determinant)*(nx*dFdx(surface)+ny*dFdy(surface))/max(abs(determinant),1.e-9);
    normal=normalize(normal-slope*inversesqrt(1.+dot(slope,slope)*2.366));
`
function soup(m,site,served=false){
 const uniforms={foodField:unit(flat),creamAmount:unit(served?.097:potager(site.i).cream),moment:m.time,rotationFlow:unit(new T.Vector4()),swimmer:unit(new T.Vector4(0,0,0,0)),
    spoonWake:unit(new T.Vector4(0,0,0,0)),waterline:unit(new T.Vector4(0,0,1,0))}
 const material=new T.MeshStandardMaterial({color:houseSoup[site.i],roughness:.259,metalness:.051,envMapIntensity:1.31})
 material.customProgramCacheKey=()=>served?'veloute-bol-1':'veloute-1'
 material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    if(served)shader.defines.PORTION=1
    shader.vertexShader=vert+shader.vertexShader.replace('#include <beginnormal_vertex>',`
       stovePoint=vec2(position.x,position.z);
       float h0=level(stovePoint);
       float h1=level(stovePoint+vec2(.009,0.));
       float h2=level(stovePoint+vec2(0.,.009));
       vec3 objectNormal=normalize(vec3(h0-h1,.009*rotationFlow.w,h0-h2));
       #ifndef PORTION
          h0+=swell.x;
          objectNormal=normalize(objectNormal-vec3(swell.y,0.,swell.z));
       #endif
       slopeLength=length(objectNormal.xz);
    `).replace('#include <begin_vertex>',`
       vec3 transformed=vec3(position.x*rotationFlow.w,h0,position.z*rotationFlow.w);
    `)
    shader.fragmentShader=frag+shader.fragmentShader
       .replace('#include <color_fragment>','#include <color_fragment>\n'+tint)
       .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(.178+.148*(1.-large)-.077*bead+.017*particles-.079*head-.047*foot,.079,.368);'+(served?'roughnessFactor+=.046;':''))
       .replace('#include <opaque_fragment>',simmerLight+'\n#include <opaque_fragment>')
       .replace('#include <normal_fragment_maps>',oilNormal+'\n#include <normal_fragment_maps>')
 }
 return {uniforms,material:m.light(material,'actor')}
}
const tastingDisk=grid(64,22,(u,f)=>[f*cos(u*TAU),0,f*sin(u*TAU)])
// Match the wet edge to the inner profile of the porcelain, even during
// the pour when the liquid is still down in the foot of the bowl.
export function portion(parent,m){
 const {material,uniforms:u}=soup(m,{i:0},true)
 const top=new T.Mesh(tastingDisk,material)
 top.name='Crème';top.receiveShadow=true;top.frustumCulled=false
 parent.add(top)
 const tap=v(0,0,0)
 const water=u.rotationFlow.value,spoon=u.spoonWake.value
 function fill(meal,amount){
    brothColor(material.color,meal)
    const h=.011+.060*amount
    const radius=h<.012?.043*sqrt(amount*60):
       h<.018?.043+(h-.012)*3.83:h<.034?.066+(h-.018):h<.054?.082+.45*(h-.034):.091+.1481*(h-.054)
    water.set(0,.13*(1-amount),.131,radius+.00093)
    top.position.y=h
    spoon.set(-.093,.212,amount<1?1.16:0,.12*(1-amount))
    return h
 }
 function wake(tip){
    tip.getWorldPosition(tap)
    top.worldToLocal(tap)
    const f=1-ease(.011,.043,tap.y)
    spoon.set(tap.x/water.w,tap.z/water.w,f*.616,f)
    return tap
 }
 return {fill,wake}
}
const dummy=new T.Object3D()
function stamp(mesh,n,x,y,z,width,height,depth,ax=0,ay=0,az=0){
 dummy.position.set(x,y,z);dummy.scale.set(width,height,depth)
 dummy.rotation.set(ax,ay,az,'YXZ');dummy.updateMatrix()
 mesh.setMatrixAt(n,dummy.matrix)
}
function inst(parent,name,geometry,material,n){
 const m=new T.InstancedMesh(geometry,material,n)
 m.name=name;m.frustumCulled=false;m.receiveShadow=true
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 parent.add(m);return m
}

// Animated ingredient rafts, a small frothy ring, drifting streaks
// and a crown of ballistic droplets at the point of entry.
function contents(parent,m,market,site,shape){
 const {x,y,z,radius:R}=site
 const root=new T.Group()
 root.position.set(x,y,z);parent.add(root)
 root.name=site.name||'Marmite'
 const {material,uniforms:u}=soup(m,site)
 const plane=new T.Mesh(shape.disk,material)
 plane.receiveShadow=true;root.add(plane)
 const menu=potager(site.i)
 const field=indent(R)
 const boil=simmerBubbles(root,site,shape,inst,stamp,field)
 const rafts=inst(root,'Mirepoix',shape.chunk,shape.veg,101)
 const leeks=inst(root,'Poireaux',shape.ring,shape.veg,Math.max(2,Math.round(8*menu.onion)))
 const leaves=inst(root,'Feuilles',shape.leaf,shape.veg,19)
 const thyme=inst(root,'Aromates',shape.leaf,shape.veg,86)
 const pearls=inst(root,'Écume',shape.drop,shape.shine,147)
 const cloud=inst(root,'Éclaboussures',shape.drop,shape.shine,drops)
 const drawEdge=splashEdge(root,shape.splash,site)
 const foods=[],pieces=[]
 for(let i=0;i<surfaceCount;i++){
    const mesh=new T.Mesh(produce(0,2),market)
    mesh.name='Légume frais';mesh.receiveShadow=true
    root.add(mesh);foods.push(mesh)
 }
 const hue=new T.Color()
 const chunks=menu.vegetables
 for(let i=0;i<leeks.count;i++)leeks.setColorAt(i,hue.setHex(site.i===3?0xfab2a1:i%3?0xddd68c:0x98ab37))
 for(let i=0;i<leaves.count;i++)leaves.setColorAt(i,hue.setHex(menu.sorrel).multiplyScalar(.91+.343*cos(i*33.21)))
 for(let i=0;i<rafts.count;i++)rafts.setColorAt(i,hue.setHex(chunks[(i+site.i*2)%chunks.length]).multiplyScalar(.937+.193*cos(i)))
 for(let i=0;i<thyme.count;i++)thyme.setColorAt(i,hue.setHex([0x467427,0x44611c,0xa4a136,0x364e1d][i%4]))
 for(let i=0;i<pearls.count;i++)pearls.setColorAt(i,hue.setHex(i%3?0xeaac62:0xf6d789).lerp(new T.Color(houseSoup[site.i]),.41))
 for(let i=0;i<cloud.count;i++)cloud.setColorAt(i,hue.setHex(houseSoup[site.i]).lerp(new T.Color(0xffc25d),.26+.144*cos(i)))
 const offset=site.i*13.147
 const radial=(j,n)=>.077+.804*sqrt((j+.522)/n)
 let visible=false
 let wake=null,revision=-1,previous
 function disturb(w){
    if(!w||w.life<=0){
       plane.geometry=shape.disk
       previous=null
       return
    }
    if(!wake){
       wake=shape.disk.clone()
       wake.attributes.swell.setUsage(T.DynamicDrawUsage)
    }
    plane.geometry=wake
    if(previous===w&&revision===w.revision)return
    previous=w;revision=w.revision
    w.transfer(shape.lookup,wake.attributes.swell.array)
    wake.attributes.swell.needsUpdate=true
 }
 return function tick(r,act){
    const q=r.broth.pans[site.i]
    if(site.cover){
       root.visible=q.lid>.003
       if(!root.visible){drawEdge(q,1);return}
    }
    const c=r.cooking,pan=c.pans[site.i],t=r.clock
    const delta=t-q.splash,spoon=c.active===site&&act?.tool&&c.state==='stir'
    const pouring=pan?t-pan.touch:100
    brothColor(material.color,pan,site.i)
    u.rotationFlow.value.set(q.turn*.744+offset,q.activity,q.foam,R*.975)
    u.waterline.value.set(q.x/R,q.z/R,clamp(delta,0,1),delta>=0?q.amplitude:0)
    u.swimmer.value.set(q.swimX/R,q.swimZ/R,0,q.swim)
    if(spoon){
       const a=r.chef.a,p=act.tool.pos
       const dx=r.chef.x-x+p.x*cos(a)+p.z*sin(a),dz=r.chef.z-z+p.z*cos(a)-p.x*sin(a)
       u.spoonWake.value.set(dx/R,dz/R,abs(q.shaft),1)
    }else u.spoonWake.value.set(0,0,0,0)
    const dist=Math.hypot(r.pos.x-x,r.pos.z-z)
    const close=dist<2.677||c.active===site
    const detail=dist<6.621||close
    rafts.visible=detail;thyme.visible=leaves.visible=leeks.visible=pearls.visible=close
    if(!close)u.foodField.value=flat
    else field.clear()
    if(!detail){
       for(const food of foods)food.visible=false
       for(const piece of pieces)piece.visible=false
       boil(q,t,null,null,false)
    }
    cloud.visible=!!q.spray&&delta>=0&&delta<.598&&q.amplitude>0
    drawEdge(q,delta,material.color)
    if(!detail&&!visible)return
    visible=detail
    disturb(q.waves)
    const theta=q.turn*.821
    const activity=q.activity
    const spinDist=t*.177+q.drift
    const polar=(rad,a,body)=>{
       if(body){
          const {x,z}=body,dist=sqrt(x*x+z*z)/R
          const water=.00164*sin(a*3.077+dist*8.424+4.47*t)+activity*(.0046-.017*Math.exp(-4.4*dist*dist))
          return [x,water+(q.waves?.at(x,z)||0)+body.y,z]
       }
       const w=rad*R
       const X=sin(a)*w,Z=cos(a)*w
       const water=.00164*sin(a*3.077+rad*8.424+4.47*t)+activity*(.0046-.017*Math.exp(-4.4*rad*rad))
       const d=Math.hypot(X-q.swimX,Z-q.swimZ)
       const displacement=q.swim*clamp((.104-d)*12)
       let xx=X+displacement*(X-q.swimX),zz=Z+displacement*(Z-q.swimZ)
       // Small herbs flow around the spoon. The larger slices have
       // separate velocities and contacts in the cooking simulation.
       if(q.paddle){
          const sx=xx-q.paddle.x,sz=zz-q.paddle.z
          const d2=sx*sx+sz*sz
          if(d2<.0064){
             const away=q.paddle.weight*(sqrt(1+.00116/max(1e-8,d2))-1)*(1-ease(.039,.08,sqrt(d2)))
             xx+=sx*away;zz+=sz*away
          }
       }
       const l=Math.hypot(xx,zz)/(R*.906)
       if(l>1){xx/=l;zz/=l}
       const h=water+(q.waves?.at(xx,zz)||0)
       return [xx,h,zz]
    }
    boil(q,t,polar,material.color,close)
    for(let i=0;i<rafts.count;i++){
       const w=i+offset
       const r1=radial(i,rafts.count)+.021*cos(w*13.84+t*1.87)
       const a=w*2.39996+spinDist+theta*(1.247-.39*r1)+.039*cos(w+t)
       const [X,H,Z]=polar(r1,a)
       const size=(.0036+.0065*(.5+.5*sin(w*33.47)))*min(1,R*5.27)
       const crest=.00204*sin(t*1.101+w*6.41)
       if(close)field.stamp(X,Z,size*1.241,.539)
       stamp(rafts,i,X,H+crest-.00361,Z,size,size*.659,size*(.791+.421*cos(w*13.63)),.36*sin(w+t),a*3,.296*cos(w+t*3))
    }
    rafts.instanceMatrix.needsUpdate=true
    if(close){
       for(let i=0;i<leeks.count;i++){
          const w=i+.421+offset,r=.381+.337*sin(w*2.613)**2+.021*cos(w*2.23+t)
          const a=w*2.39996+spinDist+theta*(1.213-.366*r)
          const [X,H,Z]=polar(r,a)
          const size=.0141+.0046*cos(12.639*w)
          stamp(leeks,i,X,H-.00067,Z,size,size,size*(1+.131*cos(w)),.172*sin(a+t),a+w*4.79,.178*cos(2*w+t))
       }
       leeks.instanceMatrix.needsUpdate=true
       for(let i=0;i<leaves.count;i++){
          const tuft=Math.floor(i/3),w=tuft+.538+offset
          const r=.217+.54*sqrt(tuft/7)+.031*cos(w*4.339+t)
          const a=w*2.39996+spinDist+theta*(1.221-.441*r)
          const [X,H,Z]=polar(r,a)
          const leafSize=.0145+.0057*cos(i*23.175)
          const an=a+1.69*(i%3)+tuft*7.201
          const px=X+sin(an)*leafSize*.653,pz=Z+cos(an)*leafSize*.653
          field.stamp(px,pz,leafSize*.953,.461)
          stamp(leaves,i,px,H+.00094,pz,leafSize*menu.width*.496,leafSize*.461,leafSize,-.177+.126*cos(i+t*2.63),an,.31*sin(i-t))
       }
       leaves.instanceMatrix.needsUpdate=true
       for(let i=0;i<thyme.count;i++){
          const w=i*.77+offset,r1=.174+.695*sqrt(i/thyme.count)+.023*sin(w*5.31+2.3*t)
          const a=w*3.794+spinDist+theta*(1.221-.441*r1)
          const [X,H,Z]=polar(r1,a)
          const size=.00371+.00196*sin(12.411*w)
          stamp(thyme,i,X,H+.00047,Z,size,.0029,size*(1.672+.691*sin(w*7)),.04,a+w*5.91,.114*cos(4*w+t))
       }
       thyme.instanceMatrix.needsUpdate=true
       for(let i=0;i<pearls.count;i++){
          const u=i*2.3931+offset+theta*.659+t*.129,r1=.876+.049*sin(i*2.487)
          const size=.00124+.0037*(.5+.5*sin(i*21.289+1.987*t))**4
          const a=.793*sin(11.17*u)+.251*sin(u*3.1)
          const h=.0003+.001*cos(u*13.+t)
          const px=sin(u)*r1*R,pz=cos(u)*r1*R
          stamp(pearls,i,px,h+(q.waves?.at(px,pz)||0),pz,size*(1+.246*a),size*.812,size)
       }
       pearls.instanceMatrix.needsUpdate=true
    }
    for(let i=0;i<foods.length;i++){
       const mesh=foods[i],layer=i%slices,n=Math.floor(i/slices)
       const fresh=!!pan?.types.length
       const id=fresh?pan.types.at(-1-n):menu.cuts[i]
       mesh.visible=id!==undefined&&(fresh?detail:close)
       if(!mesh.visible)continue
       const b=q.flow?.cuts[i]
       if(!fresh){
          mesh.geometry=produce(id,2+i%2)
          const rad=.492+.179*sin(i*9.136+offset+.4*t)
          const a=.95+offset+i*TAU/menu.cuts.length+spinDist+.11*sin(i)+theta*(1.264-.402*rad)
          const [X,H,Z]=polar(rad,a,b)
          const size=houseScale(i,R)
          const thick=size*.378
          field.stamp(X,Z,flavours[id].r*size*1.322,.883)
          mesh.position.set(X,H+.00013-flavours[id].length*thick*.078,Z)
          mesh.scale.set(thick,size,size)
          mesh.rotation.set(.274*sin(i+t),b?b.heading+b.spin:a,PI*.5+.088*sin(i*3.98+t*1.863)+.166*activity+(b?.turn||0),'YZX')
          continue
       }
       mesh.geometry=produce(id,layer)
       const k=pan.stir,w=i+offset,appear=ease(.09+i*.011,.354+i*.011,pouring)
       const rad=layerRadius(i,t)
       const a=i*TAU/slices+.523*n+theta*(1.344-.402*rad)+t*.136+w*.01
       const [X,H,Z]=polar(rad,a,b)
       const scale=roundScale(i)
       mesh.position.set(X,H-flavours[id].length*.022-.034*(1-appear)-(.0029+.0018*sin(i*7.137+t*1.67))*ease(6.38,14.,k),Z)
       mesh.scale.setScalar(scale)
       if(close)field.stamp(X,Z,flavours[id].r*scale*1.339,.893*appear)
       mesh.rotation.set(.311*cos(a+t),(b?b.heading+b.spin:a)+i,PI*.5+.199*sin(1.998*t+i)+.138*activity+(b?.turn||0),'YZX')
    }
    // Keep individual additions distinct from Linguini's batches. A
    // piece plunges below the surface, bobs back and catches the swirl.
    for(let i=0;i<max(pieces.length,pan.pieces.length);i++){
       let mesh=pieces[i]
       if(!mesh){
          mesh=new T.Mesh(produce(0,2),market)
          mesh.name='Tranche à la nage';mesh.receiveShadow=true
          pieces.push(mesh);root.add(mesh)
       }
       const piece=pan.pieces[i]
       mesh.visible=!!piece&&detail
       if(!mesh.visible)continue
       const {food:id,at,phase,rad}=piece,age=max(0,t-at),s=pieceRadius/flavours[id].r
       const a=phase+theta+q.drift+age*(.173+.041*rad)
       const b=q.flow?.pieces[i]
       const [X,H,Z]=polar(rad+.16*ease(.031,1.493,age)+.079*sin(age*1.917),a,b)
       const bounce=-.037*Math.exp(-4.963*age)*sin(14.723*age)
       mesh.geometry=piece.cap===undefined?produce(id,2):agaric(piece.cap,piece.cap+1)
       mesh.position.set(X,H+bounce-.0009,Z)
       if(piece.round)mesh.scale.set(piece.round.width,piece.round.scale,piece.round.scale)
       else mesh.scale.set(.0071*slices/flavours[id].length,s,s)
       mesh.rotation.set(.104*sin(3.269*age),(b?b.heading+b.spin:a)+age*.18,PI*.5+.104*sin(2.51*age)+.072*activity+(b?.turn||0),'YZX')
       if(close)field.stamp(X,Z,(piece.round?.r??pieceRadius)*1.181,.941*ease(-.022,-.001,bounce))
    }
    if(close)u.foodField.value=field.finish()
    if(cloud.visible){
       let n=0
       for(const drop of q.spray.drops){
          if(delta<drop.start||delta>drop.fall)continue
          const age=delta-drop.start
          const H=drop.h+age*(drop.vy-4.905*age)
          const d=drop.src+drop.velocity*age
          const speed=drop.vy-9.81*age
          const size=drop.size*ease(0,.016,age)
          const long=1+.772*abs(speed)
          const thin=size/sqrt(long)
          stamp(cloud,n,q.x+d*drop.ux,H,q.z+d*drop.uz,thin,size*long,thin,0,-drop.a,-.423*speed)
          cloud.setColorAt(n,hue.copy(material.color).multiplyScalar(.979+.22*drop.ux))
          n++
       }
       cloud.count=n
       cloud.instanceMatrix.needsUpdate=true
       cloud.instanceColor.needsUpdate=true
    }
 }
}
export function soupKitchen(parent,m,market){
 const disk=grid(112,41,(u,f)=>[f*cos(u*TAU),0,f*sin(u*TAU)])
 const lookup=surfaceLookup(disk.attributes.position.array)
 disk.setAttribute('swell',new T.BufferAttribute(new Float32Array(lookup.length),3))
 const shape={
    disk,lookup,splash:sprayPool(m,parent),drop:new T.SphereGeometry(1,9,7),...garnishShapes(m),...simmerShapes(m),
    shine:m.light(new T.MeshStandardMaterial({roughness:.163,metalness:.167,envMapIntensity:1.184}))
 }
 const bowls=simmering.map(site=>contents(parent,m,market,site,shape))
 return (r,act)=>{for(const update of bowls)update(r,act)}
}
