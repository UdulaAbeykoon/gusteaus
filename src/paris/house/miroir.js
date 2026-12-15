import * as T from 'three'
import {grid} from './grid.js'
import {base} from './layout.js'
import {noise} from '../drifts.js'
import {random} from '../map.js'

// An oblique, silvered return behind the hinged fanlight. From the side
// of the worktop it looks out along the canal. Face on, it is edge-on or
// seen through the uncoated back. It never moves with the player.
// The return bows a few millimetres in the old brass frame. Keep the
// same surface for reflection, the brass beading and the sightline tests.
const bow=-.062,camber=-.007,roll=.008
export function paneNormal(u,v){
 const [,y,z]=turnGlass(u,v),a=y-1.731,b=z+6.865
 return new T.Vector3(-1,-.129/.815+bow*b+2*camber*a,-.557/.815+bow*a+2*roll*b).normalize()
}
export function turnGlass(u,v){
 const y=1.071+.947*v,z=-7.32+.628*u,a=y-1.731,b=z+6.865
 return [-4.057-(.557*b+.129*a)/.815+bow*a*b+camber*a*a+roll*b*b,y,z]
}
export function mirror(k,scans){
 const {group,bar,orb,m,box,edge,drum,put,lump}=k
 const frame=grid(17,21,turnGlass)
 const N=frame.attributes.normal
 for(let j=0,i=0;j<=21;j++)for(let k=0;k<=17;k++,i++)N.setXYZ(i,...paneNormal(k/17,j/21).toArray())
 const uniforms={evening:{value:null},dusk:{value:null},rotation:{value:new T.Matrix3()},
   night:{value:1},clock:m.time}
 const silver=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:true,side:T.DoubleSide,
    vertexShader:`
      varying vec3 from,coating;
      varying vec2 st;
      void main(){
         coating=normal;
         st=uv;
         vec4 wp=modelMatrix*vec4(position,1.);
         from=wp.xyz-cameraPosition;
         gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader:`
      uniform sampler2D evening,dusk;
      uniform float night,clock;
      uniform mat3 rotation;
      varying vec3 from,coating;
      varying vec2 st;
      void main(){
         vec3 view=normalize(from),coat=normalize(coating);
         float facing=-dot(view,coat);
         vec2 rim=min(st,1.-st);
         float d=min(.821*rim.x,rim.y);
         vec3 N=coat;
         if(d<.009){
            vec2 edge=(1.-smoothstep(vec2(.0),vec2(.009),rim))*sign(st-.5);
            N+=vec3(-.57*edge.x-.111*edge.y,.991*edge.y,.822*edge.x-.077*edge.y)*.157;
         }
         vec3 reflected=reflect(view,normalize(N));
         vec3 proj=rotation*reflected;
         vec2 g=proj.xy/max(.001,proj.z);
         vec2 sampleAt=.5+.5*g;
         vec3 street=mix(texture2D(dusk,sampleAt).rgb,texture2D(evening,sampleAt).rgb,night);
         // Old mirrored glass transmits light around the bevel and in
         // directions that reflect the interior of the window reveal.
         float b=1.-smoothstep(.778,.997,max(abs(g.x),abs(g.y)));
         float fres=smoothstep(.124,.407,facing);
         float alpha=.072+.922*b*fres;
         vec3 c=street*vec3(.81,.832,.937)+vec3(.0005,.001,.003);
         c+=max(vec3(0.),street-.17)*night*.077*cos(4.7*clock+g.x*431.+g.y*317.);
         gl_FragColor=vec4(mix(vec3(.039,.068,.18),c,b*fres),alpha);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
      }`
 })
 const sheet=new T.Mesh(frame,silver)
 sheet.name='Miroir de fenêtre'
 sheet.renderOrder=-17
 group.add(sheet)
 for(const t of [0,1]){
    const a=turnGlass(t,0),b=turnGlass(t,1)
    bar(0xa97447,turnGlass(0,t),turnGlass(1,t),.022,m.cherry)
    bar(0xaa774d,a,b,t?.028:.023,m.cherry)
    for(const v of [0,1])orb(0xe2a357,...turnGlass(t,v),.029,.029,.029,m.gold)
    for(let j=0;j<4;j++){
       const v=t?.981:.019
       bar(0xd8a261,turnGlass(j/4,v),turnGlass((j+1)/4,v),.004,m.gold)
       bar(0xd8a261,turnGlass(v,j/4),turnGlass(v,(j+1)/4),.004,m.gold)
    }
    for(const v of [.03,.972]){
       const a=turnGlass(t,v)
       bar(0x91613d,a,[a[0],a[1],-6.63],.009,m.gold)
       drum(0xb38248,a[0],a[1],-6.617,.019,.068,m.gold)
    }
 }
 // Raised mullion, two rebates and the brass pivots on the inner stile.
 for(const [x,z,w,d,color] of [[-4.319,-6.594,.076,.082,0x905132],
      [-4.348,-6.539,.035,.041,0xb7794e],[-4.299,-6.54,.014,.039,0x825132]]){
    edge(color,x,1.55,z,w,1.044,d,m.cherry)
 }
 edge(0xd59145,-4.368,1.54,-6.538,.005,1.009,.014,m.gold)
 for(const y of [1.171,1.867]){
    drum(0xc18a36,-4.367,y,-6.543,.011,.092,m.gold)
    for(let i=-1;i<=1;i++)drum(0x63301a,-4.367,y+.038*i,-6.543,.013,.003,m.gold)
 }
 // Accumulation in the lee of the transom. The clear section on the
 // left keeps the low sightline from the plate across the Mansard roofs.
 const ice=scans.snow.clone()
 ice.emissive.setHex(0x465887);ice.normalScale.multiplyScalar(.407);ice.aoMapIntensity=.36
 edge(0xf5ece3,-4.819,1.051,-6.876,1.321,.048,.431,m.marble)
 const snow=(u,v)=>{
    const s=u*2-1
    const x=-4.816+.632*s
    const z=-6.868+v*.198
    const top=.086+.016*(noise(x*33,v*7)-.5)+.019*(noise(x*11,v*5)-.5)+.013*(noise(x*77,v*19)-.5)
    const h=top*(1-Math.pow(Math.abs(s),12))*(1-v**11)*Math.min(1,14*v)
    return [x,1.073+h,z]
 }
 put(grid(109,21,(u,v)=>snow(1-u,v)),0xdce7fd,0,0,0,1,1,1,ice)
 const rng=random(12493)
 for(let i=0;i<134;i++){
    const a=snow(.027+.826*rng(),.526+.391*rng())
    const r=.0027+.008*rng()
    lump(0xe7edff,a[0],a[1]-.004,a[2],r*1.312,r,r,ice)
 }
 // Two HDR captures cover the same solid angle. Only distant geometry
 // is reflected here. Camera translation over the length of the glass is
 // small compared with the distance to the roofs. The reflected view and
 // the bevel are evaluated in world space every frame, even during orbit.
 function capture(renderer,scene,configure){
    const cam=new T.PerspectiveCamera(56,1.2,1.23,3150)
    cam.position.set(-4.19,base+1.674,-7.386)
    cam.lookAt(-4.19,base+1.801,-8.386)
    cam.layers.enable(1)
    cam.updateMatrixWorld(true)
    uniforms.rotation.value.setFromMatrix4(cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse))
    const dst=renderer.getRenderTarget()
    sheet.visible=false
    for(const n of [0,1]){
       const target=new T.WebGLRenderTarget(1152,960,{
          type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
          minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true
       })
       configure(cam,n)
       renderer.setRenderTarget(target)
       renderer.render(scene,cam)
       uniforms[n?'evening':'dusk'].value=target.texture
    }
    renderer.setRenderTarget(dst)
    sheet.visible=true
 }
 return {capture,update:n=>{uniforms.night.value=n}}
}
