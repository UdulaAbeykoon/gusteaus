import * as T from 'three'
import {passage,passageY,inletY} from './galerie.js'
import {snowField,snowDepth} from './drifts.js'
import {clothSupport} from './supportSkin.js'
import {clothHeight} from './track.js'
import {footPhase,strikePosition} from '../hero/gait.js'

// Sparse paw impressions. The wrapping texture retains a page key, contact
// pressure and a two-byte time in each pixel. Only dirty rows are uploaded.
export function footprints(){
 const X=768,Z=1024,D=.0033
 const ink=new Uint8Array(X*Z*4)
 const texture=new T.DataTexture(ink,X,Z)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.needsUpdate=true
 const elapsed={value:0},previous=[null,null,null,null],strikes=[]
 let written=0,landed=false,dirty=false
 function stamp(x,z,angle,fore,hard){
   const ix=Math.floor(x/D),iz=Math.floor(z/D),cs=Math.cos(angle),sn=Math.sin(angle)
   const t=Math.floor(elapsed.value*8)
   const radius=hard?14:fore?7:10
   for(let dz=-radius;dz<=radius;dz++){
     const y=iz+dz,v=(y%Z+Z)%Z
     let begin=X,end=0
     for(let dx=-radius;dx<=radius;dx++){
        const i=ix+dx,u=(i%X+X)%X
        const a=(i+.5)*D-x,b=(y+.5)*D-z
        const sx=(a*cs+b*sn)/(fore?.815:1),sz=(-a*sn+b*cs)/(fore?.657:1)
        let l=hard?Math.hypot(sx/.041,sz/.039):Math.hypot(sx/.0113,(sz-.004)/.0183)
        if(!hard&&sz<-.006){
           const toe=Math.round(sx/.0071-.5)+.5
           if(Math.abs(toe)<=1.5)l=Math.min(l,Math.hypot((sx-.0071*toe)/.00373,(sz+.0167-.00381*Math.abs(toe))/.0066))
        }
        if(l>=1.21)continue
        const n=(v*X+u)*4
        ink[n]=Math.min(1,(1.211-l)*2.57)*(hard?139:253)
        ink[n+1]=((Math.floor(i/X)+5)+(Math.floor(y/Z)-1)*10)&255
        ink[n+2]=t&255;ink[n+3]=(t>>>8)&255
        begin=Math.min(u,begin);end=Math.max(u,end);dirty=true
     }
     if(begin<=end)texture.addUpdateRange((v*X+begin)*4,(end-begin+1)*4)
   }
   written++
 }
 function update(r,pip,reset){
   strikes.length=0
   const on=r.ground&&!r.walling
   if(reset||r.clock<elapsed.value||r.clock>=8192&&r.clock%8192<elapsed.value){
      if(written){ink.fill(0);texture.clearUpdateRanges();texture.needsUpdate=true;written=0}
      previous.fill(null);landed=false
   }
   elapsed.value=r.clock%8192
   const key=r.rail?.kind==='canvas'?'awning':r.supportBlock?.drift
   if(!on||!key){previous.fill(null);landed=false;return}
   const {x,z}=r.pos
   if(!landed&&r.landing>.226&&snowDepth(key,x,z)>.002)stamp(x,z,r.facing,false,true)
   landed=true
   if(r.speed<.09)return
   let points
   for(let i=0;i<4;i++){
     const front=i<2,sign=i%2?1:-1
     const step=footPhase(r.pace,r.stride,front,sign)
     // On a sprint the time on the ground can be shorter than a frame.
     // Detect the crossing of a stride boundary even during suspension.
     const strike=previous[i]===null?step.contact:step.index>previous[i]&&step.phase<.607
     previous[i]=step.index
     if(!strike)continue
     let sx,sz
     if(step.contact){
        points??=pip.joints()
        const foot=points[(front?'Front':'Back')+'Paw'+(sign>0?'R':'L')]
        sx=foot[0];sz=foot[2]
     }else{
        const hit=strikePosition(step,x,z,r.facing,front,sign)
        sx=hit[0];sz=hit[1]
     }
     const depth=snowDepth(key,sx,sz)
     if(depth>.0006)stamp(sx,sz,r.facing+sign*.162,front,false)
     if(!front)strikes.push({x:sx,z:sz,depth,sign})
   }
   if(dirty){texture.needsUpdate=true;dirty=false}
 }
 return {texture,elapsed,update,strikes,stats:()=>written}
}

function banks(scene,snow,tracks){
 const material=snow.clone()
 material.side=T.DoubleSide
 material.emissive.setRGB(.076,.099,.233)
 material.aoMapIntensity=.627
 material.roughness=.804
 material.normalScale.set(.219,.219)
 material.color.setRGB(.874,.902,1)
 material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{marks:{value:tracks.texture},clock:tracks.elapsed})
    s.vertexShader='varying vec3 place;attribute float layer;varying float depthInSnow;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    place=position;depthInSnow=layer;
    `)
    s.fragmentShader=`
     varying vec3 place;
     varying float depthInSnow;
     uniform sampler2D marks;
     uniform float clock;
     float frosting(vec2 a){
       vec3 p=fract(vec3(a.xyx)*vec3(.1031,.1030,.0973));
       p+=dot(p,p.yzx+33.33);
       return fract((p.x+p.y)*p.z);
     }
     float crystal(vec2 uv){
       vec2 cell=floor(uv),st=fract(uv);
       st=st*st*(3.-2.*st);
       return mix(mix(frosting(cell),frosting(cell+vec2(1.,0.)),st.x),
                  mix(frosting(cell+vec2(0.,1.)),frosting(cell+1.),st.x),st.y);
     }
     float track(vec2 pt){
       vec2 st=pt/(.0033*vec2(768.,1024.));
       vec4 v=texture2D(marks,st)*255.;
       float page=floor(st.x)+5.+(floor(st.y)-1.)*10.;
       float pressed=(round(v.b)+256.*round(v.a))*.125;
       return abs(page-v.g)<.43?v.r*(1.-smoothstep(7.,28.,clock-pressed))/255.:0.;
     }
    `+s.fragmentShader.replace('#include <map_fragment>',`
       // Use the clean powder from the scan. The game stamps its own
       // tracks at paw scale and darkens the compressed crystals below.
       vec3 powder=texture2D(map,vMapUv).rgb;
       diffuseColor.rgb*=mix(vec3(.919),max(powder,vec3(.531)),.49);
    `).replace('#include <color_fragment>',`
       #include <color_fragment>
       vec2 px=place.xz;
       float grain=frosting(floor(px*273.));
       float grit=frosting(floor(px*92.));
       float d=distance(place,cameraPosition);
       // The mesh carries the bank while its feathered edge is evaluated
       // at pixel scale. Tiny scattered grains trail into the wet slate.
       float fleck=crystal(px*147.)-.5;
       float wave=crystal(px*42.+fleck*.54)-.5;
       float spray=crystal(px*16.37+wave*.32)-.5;
       float micro=.0069*fleck+.0082*wave+.0147*spray+.0034*(grain-.5)+.0027*(grit-.5);
       float shade=crystal(px*2.783+spray*.16);
       float layer=depthInSnow+micro*(1.-smoothstep(3.49,16.36,d));
       if(layer<-.00024)discard;
       float crisp=smoothstep(-.0003,.0091,layer);
       float stepPress=0.,slope=0.;
       if(d<2.1){
          vec2 dx=vec2(.00164,0.);
          float l=track(px-dx),r=track(px+dx),a=track(px-dx.yx),b=track(px+dx.yx);
          slope=(r-l)*.63+(a-b)*.76;
          stepPress=(track(px)+l+r+a+b)*.2;
       }
       float fade=1.-smoothstep(.63,2.01,d);
       float rise=smoothstep(.004,.099,layer);
       float cafe=1.-smoothstep(12.,14.,place.z);
       vec3 tint=mix(vec3(.589,.683,.931),vec3(.984,.997,1.),.817*rise+.183*shade);
       diffuseColor.rgb*=tint*(.541+.477*crisp+.091*grain*fade+.22*wave+.137*fleck*fade);
       diffuseColor.rgb*=1.+fade*(slope*.41-.597*stepPress);
       // Blue ambient skylight in the piled snow. More of the ground
       // shows through towards the wet lip and between small drifts.
       vec3 soft=mix(vec3(.581,.68,.905),vec3(.822,.888,1.),.731*rise+.269*shade);
       diffuseColor.rgb*=mix(soft,vec3(1.),cafe);
       diffuseColor.rgb*=mix(vec3(1.),vec3(1.433,1.091,.908),cafe);
       diffuseColor.rgb+=vec3(.369,.518,.68)*smoothstep(.966,1.,grain)*grit*fade;
    `).replace('#include <emissivemap_fragment>',`
       #include <emissivemap_fragment>
       totalEmissiveRadiance*=.336+.43*crisp+.347*rise-.428*stepPress*fade;
       totalEmissiveRadiance+=cafe*vec3(.113,.041,.017)*(.533+.81*shade);
    `)
 }
 return function patch(id,x0,x1,z0,z1,n,m,base){
    const pos=[],uv=[],skin=[],idx=[]
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
       const z=z1-(z1-z0)*i/m
       // More samples along the swept edge of the first terrace.
       const u=2*j/n-1
       const x=id==='home'?(u<0?-x0:x1)*u*(.372+.628*u*u):x0+(x1-x0)*j/n
       const h=snowField(id,x,z)
       pos.push(x,base(x,z)+Math.hypot(Math.max(0,h),.0014),z)
       uv.push(x*.486,-z*.486)
       skin.push(h)
       if(!i||!j)continue
       const d=i*(n+1)+j,a=d-n-2
       if(Math.max(skin[a],skin[a+1],skin[d],skin[d-1])>-.0177)idx.push(a,a+1,d,a,d,d-1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('layer',new T.Float32BufferAttribute(skin,1))
    g.setIndex(idx);g.computeVertexNormals()
    const solid=new T.Mesh(g,material)
    solid.name='Snow · '+id;solid.receiveShadow=true;solid.layers.set(1);scene.add(solid)
    if(id==='awning'){
       solid.userData.marquise=true
       return clothSupport(g,n,m,scene)
    }
 }
}
export function winter(scene,map,scans,tracks){
 const patch=banks(scene,scans.snow,tracks)
 const surface=patch('awning',-map.rails[2].r,map.rails[2].r,map.rails[2].z1,map.rails[2].z0,278,338,(x,z)=>clothHeight(map.rails[2],x,z))
 patch('home',-4.174,4.03,72,88,242,643,()=>23)
 patch('inlet',-5.61,5.61,52.93,passage.n,284,359,inletY)
 patch('ridge',passage.l,passage.r,passage.n,passage.s,127,163,(x,z)=>passageY(z))
 return surface
}
