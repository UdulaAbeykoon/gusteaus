import * as T from 'three'
import {loadMap} from './materials.js'
import {inflate} from './assets.js'
import salon from '../../art/salon.vol'
import music from '../../art/music.vol'

// Rooms are separate from the shared roof mesh. The four sides of a pane
// define the four planes of the view frustum. Moving the camera produces
// the same parallax as an open hole, even very close to the façade.
import {opening,aimWindow} from './aperture.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const atlasWidth=1600,atlasHeight=1280,limit=64
const glass=new T.PlaneGeometry(1,1)
const shader=`
 varying vec2 paneUV,paneSize;
 varying vec4 boxUV;
 varying vec2 tint;
 uniform sampler2D apartments;
 uniform float winterNight,winTime;
 float beadNoise(vec2 u){
   vec3 p=fract(vec3(u.xyx)*vec3(.1031,.1079,.1136));
   p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
 float moisture(vec2 pos){
   vec2 u=floor(pos),f=fract(pos);
   f=f*f*(3.-2.*f);
   return mix(mix(beadNoise(u),beadNoise(u+vec2(1.,0.)),f.x),
      mix(beadNoise(u+vec2(0.,1.)),beadNoise(u+1.),f.x),f.y);
 }
`
function casements(map,slots){
 const material=new T.MeshStandardMaterial({roughness:.226,metalness:.103,color:0x242843,envMapIntensity:1.54})
 material.userData.noShadow=true
 material.customProgramCacheKey=()=>'Paris windows'
 const night={value:1},clock={value:0}
 material.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{apartments:{value:map},panes:{value:slots},winterNight:night,winTime:clock})
    sh.vertexShader=`
      uniform sampler2D panes;
      varying vec2 paneUV,paneSize;
      varying vec4 boxUV;
      varying vec2 tint;
    `+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      paneUV=uv;
      paneSize=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
      boxUV=texture2D(panes,vec2(instanceColor.r,.5));
      tint=instanceColor.gb;
    `)
    sh.fragmentShader=shader+sh.fragmentShader.replace('#include <color_fragment>',`
      vec2 p=paneUV*paneSize;
      vec2 edge=min(p,paneSize-p);
      float rim=min(edge.x,edge.y);
      float angle=abs(dot(normalize(vViewPosition),normalize(vNormal)));
      float film=(1.-angle)*(1.-angle);
      float mist=moisture(p*7.8+tint*21.45);
      float coarse=moisture(p*29.4);
      float frost=clamp(exp(-rim*12.8)*(mist*.63+coarse*.461),0.,1.);
      float detail=1.-smoothstep(.0018,.0084,fwidth(p.x)+fwidth(p.y));
      vec2 tile=p*vec2(86.,71.);
      vec2 h=floor(tile);
      vec2 bead=fract(tile)-.19-.611*vec2(beadNoise(h),beadNoise(h+21.62));
      float w=length(bead*vec2(1.,.81));
      float wet=detail*(1.-smoothstep(.067,.166,w))*smoothstep(.71,.98,beadNoise(h.yx+.08));
      vec2 uvRoom=paneUV+(.0012+.014*frost)*vec2(coarse-.5,mist-.5)-.032*bead*wet;
      vec3 room=texture2D(apartments,boxUV.xy+clamp(uvRoom,0.,1.)*boxUV.zw).rgb;
      vec3 paint=mix(vec3(1.18,.928,.84),vec3(.923,1.11,1.46),tint.y);
      float lamp=(.997+.009*sin(winTime*6.28+11.13*tint.x))*(.533+.467*winterNight);
      vec3 clearRoom=room*paint*lamp*tint.x*4.12;
      vec3 ice=vec3(.263,.336,.518)*(.88+.23*mist);
      float dissolve=.031+.453*frost+.074*film;
      float edgeShade=smoothstep(.001,.046,rim);
      totalEmissiveRadiance=mix(clearRoom,ice,dissolve)*(1.-film*.581)*(.62+.38*edgeShade);
      totalEmissiveRadiance+=vec3(1.,.883,.71)*wet*(.116+.343*bead.y);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+frost*.37-.146*wet,.046,.73);
    `)
 }
 return {material,night,clock}
}
async function room(data){
 const buffer=await inflate(data)
 const head=new Uint32Array(buffer,0,2),n=head[0],count=head[1]
 const array=new Int16Array(buffer,8,5*n)
 const positions=new Float32Array(n*3),uv=new Uint16Array(n*2)
 for(let i=0;i<n;i++){
   for(let j=0;j<3;j++)positions[3*i+j]=array[5*i+j]/6000
   uv[2*i]=array[5*i+3];uv[2*i+1]=array[5*i+4]
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.BufferAttribute(uv,2,true))
 geo.setIndex(new T.BufferAttribute(new Uint16Array(buffer,8+10*n,count),1))
 const pixels=new Uint8Array(buffer,8+10*n+2*count)
 const path=URL.createObjectURL(new Blob([pixels],{type:'image/jpeg'}))
 let tex
 try{tex=await loadMap(path)}finally{URL.revokeObjectURL(path)}
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false})
 const scene=new T.Scene()
 scene.background=new T.Color(0x392639)
 scene.add(new T.Mesh(geo,mat))
 return scene
}
function cell(x,y,w,h){
 return {x,y,w,h,owner:null,eye:V(),rect:[(x+.8)/atlasWidth,(y+.8)/atlasHeight,(w-1.6)/atlasWidth,(h-1.6)/atlasHeight]}
}
export async function apartments(){
 const interiors=await Promise.all([room(salon),room(music)])
 const paneTable=new T.DataTexture(new Float32Array(limit*4),limit,1,T.RGBAFormat,T.FloatType)
 const buffer=new T.WebGLRenderTarget(atlasWidth,atlasHeight,{type:T.UnsignedByteType})
 buffer.texture.colorSpace=T.SRGBColorSpace;buffer.scissorTest=true
 const {material,night,clock}=casements(buffer.texture,paneTable)
 const sites=[],cam=new T.PerspectiveCamera()
 const detailed=[cell(0,0,800,1024),cell(800,0,400,512),cell(1200,0,400,512),
     cell(800,512,400,512),cell(1200,512,400,512)]
 const defaults=Array.from({length:8},(_,i)=>cell(i*200,1024,200,256))
 const frustum=new T.Frustum(),view=new T.Matrix4(),clip=new T.Vector4()
 const near=[]
 let draws=0
 function pane(k,x,y,z,face,w,h,id=0,power=1.,tone=.5,side=false){
    const index=sites.length
    if(index>=limit)throw Error('Too many apartment windows')
    const tint=new T.Color((index+.5)/limit,power,tone)
    k.put(glass,tint,x,y,z,w,h,1,material,[0,side?face*Math.PI/2:face<0?Math.PI:0,0])
    const a=side?.002:w*.5,b=side?w*.5:.002
    const r=new T.Box3(V(x-a,y-h*.5,z-b),V(x+a,y+h*.5,z+b))
    sites.push({x,y,z,w,h,face,side,id,index,r,eye:V()})
 }
 function assign(site,slot){
    paneTable.image.data.set(slot.rect,site.index*4)
 }
 function draw(renderer,slot,scene,eye,site){
    const {x,y,w,h}=slot
    buffer.viewport.set(x,y,w,h);buffer.scissor.set(x,y,w,h)
    renderer.setRenderTarget(buffer)
    aimWindow(cam,eye)
    renderer.render(scene,cam)
    slot.owner=site
    slot.eye.copy(eye)
 }
 function prepare(renderer){
    const back=renderer.getRenderTarget()
    for(let i=0;i<defaults.length;i++){
       const angle=i%4
       const pos=V([-5.67,-1.315,1.315,5.67][angle],opening.center,7.37)
       draw(renderer,defaults[i],interiors[Math.floor(i/4)%interiors.length],pos,null)
    }
    for(const site of sites)assign(site,defaults[4*site.id+1])
    paneTable.needsUpdate=true
    renderer.setRenderTarget(back)
 }
 function update(renderer,camera,t,dusk){
    clock.value=t;night.value=dusk
    camera.updateMatrixWorld()
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(view)
    const p=camera.position
    near.length=0
    for(const s of sites){
       const dx=s.face*(s.side?s.z-p.z:p.x-s.x),dy=p.y-s.y,dz=s.face*(s.side?p.x-s.x:p.z-s.z)
       const dir=Math.abs(dx)<dz*.45?1:0
       assign(s,defaults[4*s.id+(dx<0?dir:3-dir)])
       if(dz<.001||dz>28||!frustum.intersectsBox(s.r))continue
       clip.set(s.x,s.y,s.z,1).applyMatrix4(view)
       if(clip.w<-.7)continue
       const len=Math.sqrt(dx*dx+dy*dy+dz*dz)
       if(len>29)continue
       s.eye.set(dx*opening.width/s.w,opening.center+dy*opening.height/s.h,dz*opening.width/s.w)
       s.rank=len*(1+.5*len/(.2+dz))
       near.push(s)
    }
    near.sort((a,b)=>a.rank-b.rank)
    const back=renderer.getRenderTarget()
    let count=0
    for(let i=0;i<near.length&&i<detailed.length;i++){
       const s=near[i]
       // The eye may cross the opening between two frames. Retain a
       // detailed image while climbing but avoid reprojecting invisible
       // interiors through the opaque side of the whole restaurant.
       if(s.rank>32)continue
       const cell=detailed[i]
       const precision=Math.max(.000045,s.eye.z*s.eye.z*.00023)
       if(cell.owner!==s||cell.eye.distanceToSquared(s.eye)>precision*precision){
         draw(renderer,cell,interiors[s.id],s.eye,s)
         count++
       }
       assign(s,cell)
    }
    draws=count
    paneTable.needsUpdate=true
    if(count)renderer.setRenderTarget(back)
 }
 return {prepare,pane,update,stats:()=>({sites:sites.length,draws,visible:near.length,
    eyes:near.slice(0,5).map(s=>({id:s.index,room:s.id,eye:s.eye.toArray()}))})}
}
