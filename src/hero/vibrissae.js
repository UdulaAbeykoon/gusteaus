import * as T from 'three'

// Keep the original Blender guides in 3D. A subpixel tube suffers severe
// dropouts in motion even at 2x MSAA. Expand a strip normal to the projected
// curve and integrate its width against the sample footprint instead.
export function vibrissae(parts){
 const viewport=new T.Vector4(),guides=[]
 const m=new T.ShaderMaterial({
   name:'Whisker',transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{sensor:{value:1}},
   vertexShader:`
     uniform float sensor;
     #ifdef OPTICAL
       uniform vec2 focus;
       varying float spread;
     #endif
     attribute vec3 along;
     attribute vec3 ribbon;
     varying vec3 edge;
     varying float gleam;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       vec3 v=mat3(modelViewMatrix)*along;
       vec3 tangent=normalize(v);
       vec2 projected=v.xy-v.z*p.xy/min(-.002,p.z);
       vec2 perp=vec2(-projected.y,projected.x)/max(1.e-6,length(projected));
       float dy=2.*max(.005,-p.z)/(sensor*projectionMatrix[1][1]);
       float scale=length(modelViewMatrix[0].xyz);
       float exposure=smoothstep(.061,.614,length(projected)/max(1.e-7,length(v)));
       float radius=scale*ribbon.y/dy*(.38+.62*exposure);
       float width=.93;
       #ifdef OPTICAL
         spread=clamp(abs(1.+focus.x/min(-.023,p.z))*focus.y-.378,0.,3.7);
         width+=spread;
       #endif
       float offset=(radius+width)*ribbon.x;
       edge=vec3(offset,radius,ribbon.z);
       vec3 H=normalize(normalize(-p.xyz)+normalize(vec3(-.43,.715,.334)));
       float strand=dot(tangent,H);
       gleam=pow(max(0.,1.-strand*strand),13.)+1.32*smoothstep(.02,.37,-tangent.z);
       p.xy+=perp*dy*offset;
       gl_Position=projectionMatrix*p;
     }`,
   fragmentShader:`
     #ifdef OPTICAL
       uniform sampler2D sceneDepth;
       uniform vec2 pixel,shift;
       varying float spread;
     #endif
     varying vec3 edge;
     varying float gleam;
     void main(){
       float r=edge.y,x=abs(edge.x);
       float cover=clamp(min(r,x+.59)-max(-r,x-.59),0.,1.18)/1.18;
       float fade=smoothstep(.0,.081,edge.z)*(1.-smoothstep(.76,1.,edge.z));
       vec3 tint=mix(vec3(.122,.089,.104),vec3(.61,.527,.509),smoothstep(.025,.327,edge.z));
       tint+=vec3(.297,.321,.354)*gleam;
       #ifdef OPTICAL
         float z=texture2D(sceneDepth,gl_FragCoord.xy*pixel+shift).r;
         if(gl_FragCoord.z>z+.000001)discard;
         float w=.546+.529*spread;
         cover=clamp(min(r,x+w)-max(-r,x-w),0.,2.*w)/(2.*w);
         cover=mix(cover,cover*(1.-smoothstep(.03,1.,spread/4.3)),.314);
         gl_FragColor=vec4(tint*vec3(1.021,.934,.954),min(1.,cover*.932*fade));
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
       #else
         gl_FragColor=vec4(tint,cover*.911*fade);
       #endif
     }`
 })
 for(const o of Object.values(parts)){
   const g=o.userData?.vibrissa
   if(!g||g.length<8)continue
   const n=g.length/4,P=[],S=[],D=[],idx=[]
   const a=new T.Vector3(),b=new T.Vector3(),dir=new T.Vector3()
   o.position.fromArray(g)
   for(let i=0;i<n;i++){
      const q=i*4
      a.fromArray(g,Math.max(0,q-4));b.fromArray(g,Math.min(q+4,g.length-4))
      dir.subVectors(b,a).normalize()
      a.fromArray(g,q).sub(o.position)
      for(const side of [-1,1]){
         P.push(a.x,a.y,a.z)
         D.push(dir.x,dir.y,dir.z)
         S.push(side,g[q+3],i/(n-1))
      }
      const j=2*i
      if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
   }
   const strip=new T.BufferGeometry()
   for(const [name,values] of [['position',P],['along',D],['ribbon',S]])
      strip.setAttribute(name,new T.Float32BufferAttribute(values,3))
   strip.setIndex(idx)
   o.geometry.dispose()
   o.geometry=strip;o.material=m;o.renderOrder=4;guides.push(o)
   o.castShadow=o.receiveShadow=false
   o.onBeforeRender=renderer=>{m.uniforms.sensor.value=renderer.getCurrentViewport(viewport).w}
 }
 // A fibre can be a fraction of a pixel wide. Writing the full pixel's
 // depth would leave sharp slivers in an otherwise soft background.
 // Resolve after the lens, testing the original curve against scene depth
 // and integrating its own circle of confusion across the ribbon.
 const scene=new T.Scene(),mat=m.clone()
 mat.defines={OPTICAL:1}
 mat.depthTest=false
 const u=mat.uniforms
 u.sceneDepth={value:null};u.pixel={value:null}
 u.focus={value:new T.Vector2()};u.shift={value:new T.Vector2()}
 const copies=guides.map(o=>{
    const whisker=new T.Mesh(o.geometry,mat)
    whisker.matrixAutoUpdate=false;whisker.frustumCulled=false
    scene.add(whisker)
    return whisker
 })
 const shift=cam=>u.shift.value.fromArray(cam.projectionMatrix.elements,8)
 return {
    hide(cam){
       shift(cam);m.visible=false
    },
    show(renderer,cam,depth,pixel,focus,aperture){
       m.visible=true
       let visible=false
       guides.forEach((o,i)=>{
          let active=true
          for(let p=o;p;p=p.parent)if(!p.visible){active=false;break}
          const proxy=copies[i]
          proxy.visible=active
          if(!active)return
          visible=true
          proxy.matrix.copy(o.matrixWorld)
          proxy.matrixWorldNeedsUpdate=true
       })
       if(!visible)return
       u.shift.value.x=(cam.projectionMatrix.elements[8]-u.shift.value.x)*.5
       u.shift.value.y=(cam.projectionMatrix.elements[9]-u.shift.value.y)*.5
       u.sceneDepth.value=depth;u.pixel.value=pixel
       u.focus.value.set(focus,aperture)
       u.sensor.value=1/pixel.y
       const clear=renderer.autoClear
       renderer.autoClear=false
       renderer.render(scene,cam)
       renderer.autoClear=clear
    }
 }
}
