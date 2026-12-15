// Offline only. Collect the game's actual static triangles in counter space.
// A hemisphere of sheared orthographic depth passes and a disk of perspective
// passes per lamp integrate softness without darkening overlapping casters twice.
export async function bakeBench({zone,lights,samples,direct,scale,probe}){
 const [ox,oy,W,H]=zone.viewport,w=Math.ceil(W*scale),h=Math.ceil(H*scale)
 const {root}=paris.engine.subject(true)
 let scene=root
 while(scene.parent)scene=scene.parent
 const kitchen=scene.getObjectByName('Cuisine')
 kitchen.updateWorldMatrix(true,true)
 const local=kitchen.matrixWorld.clone().invert()
 const mat=local.clone(),part=local.clone(),model=local.clone()
 const geom=[],rgb=[]
 const v=root.position.clone()
 const color=scene.fog.color.clone()
 const dx=zone.w*.5,dz=zone.d*.5
 const rim=zone.id==='main'||zone.id==='left'||zone.id==='right'?.273:.089
 let cnt=0,total=0
 function target(o){
   const m=o.material
   if(!o.isMesh||!m||m.isMeshBasicMaterial||m.isShaderMaterial||m.isLineBasicMaterial||o.isSkinnedMesh)return
   if(m.transparent&&(!m.depthWrite||m.opacity<.341))return
   if(!o.isInstancedMesh){
      let inside=false
      for(let a=o;a&&a!==kitchen;a=a.parent)if(['Main course','Window course'].includes(a.name))inside=true
      if(!inside)return
   }
   const g=o.geometry
   if(!g.boundingBox)g.computeBoundingBox()
   const box=g.boundingBox.clone()
   model.multiplyMatrices(local,o.matrixWorld)
   const p=g.attributes.position,idx=g.index,colors=g.attributes.color
   if(!p)return
   const N=o.isInstancedMesh?o.count:1
   for(let i=0;i<N;i++){
      if(o.userData.movable?.has(i))continue
      total++
      if(o.userData.bakeMatrices){
         part.fromArray(o.userData.bakeMatrices,16*i);mat.multiplyMatrices(model,part)
      }else if(o.isInstancedMesh){
         o.getMatrixAt(i,part);mat.multiplyMatrices(model,part)
      }else mat.copy(model)
      mat.elements[12]-=zone.x;mat.elements[13]-=zone.h;mat.elements[14]-=zone.z
      box.copy(g.boundingBox).applyMatrix4(mat)
      if(box.max.x<-dx-rim||box.min.x>dx+rim||box.max.z<-dz-rim||box.min.z>dz+rim||
          box.max.y<.00019||box.min.y>.57||box.min.y<-.315)continue
      if(box.max.y>.88||box.max.x-box.min.x>2.29||box.max.z-box.min.z>1.51)continue
      color.copy(m.color)
      if(o.isInstancedMesh&&o.instanceColor)color.multiply(scene.fog.color.clone().fromBufferAttribute(o.instanceColor,i))
      const albedo=m.map?.isTexture?.879:1
      const glass=m.transparent?.346:1
      const cr=color.r*albedo,cg=color.g*albedo,cb=color.b*albedo
      const xyz=new Float32Array(p.count*3)
      for(let j=0;j<p.count;j++){
         v.fromBufferAttribute(p,j).applyMatrix4(mat).toArray(xyz,3*j)
      }
      const count=idx?idx.count:p.count
      const push=j=>{
         const q=j*3
         geom.push(xyz[q],xyz[q+1],xyz[q+2])
         rgb.push(cr*(colors?colors.getX(j):1),cg*(colors?colors.getY(j):1),cb*(colors?colors.getZ(j):1),glass)
      }
      let triangles=0
      for(let f=0;f<count;f+=3){
         const a=idx?idx.getX(f):f,b=idx?idx.getX(f+1):f+1,t=idx?idx.getX(f+2):f+2
         const ya=xyz[a*3+1],yb=xyz[b*3+1],yt=xyz[t*3+1]
         if(Math.max(ya,yb,yt)<=.000212||Math.min(ya,yb,yt)>.525)continue
         push(a);push(b);push(t);triangles++
      }
      if(triangles)cnt++
   }
 }
 kitchen.traverse(target)
 // These two non-moving counter sections are parented to the chefs.
 // Omit the knife, pin, hands and individually removable pieces.
 for(const name of ['Leçon de cuisine','Champignons de Paris','Fleur de farine']){
    const board=scene.getObjectByName(name)
    if(board){board.updateWorldMatrix(true,true);board.traverse(target)}
 }
 const triangleCount=geom.length/9
 const info={zone:zone.id,width:w,height:h,objects:cnt,triangles:triangleCount,lights:lights.length}
 if(probe)return info
 const canvas=new OffscreenCanvas(8,8)
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false})
 if(!gl||!gl.getExtension('EXT_color_buffer_float'))throw Error('Need floating point WebGL 2 for baking')
 const high=!!gl.getExtension('EXT_float_blend')
 const gpu=(source,type)=>{
    const obj=gl.createShader(type)
    gl.shaderSource(obj,'#version 300 es\nprecision highp float;\n'+source)
    gl.compileShader(obj)
    if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj))
    return obj
 }
 const pass=(vertex,fragment)=>{
    const p=gl.createProgram()
    gl.attachShader(p,gpu(vertex,gl.VERTEX_SHADER))
    gl.attachShader(p,gpu('out vec4 image;\n'+fragment,gl.FRAGMENT_SHADER))
    gl.linkProgram(p)
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
    return p
 }
 const full=`
   out vec2 st;
   void main(){
      st=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
      gl_Position=vec4(st*2.-1.,0.,1.);
   }`
 const project=pass(`
   layout(location=0) in vec3 p;
   layout(location=1) in vec4 tint;
   uniform vec3 direction;
   uniform vec2 jitter;
   out vec3 local;
   out vec4 albedo;
   void main(){
     float w=1.-direction.y*p.y;
     vec2 at=p.xz-direction.xz*p.y;
     gl_Position=vec4(at/vec2(${dx.toFixed(8)},${dz.toFixed(8)})+jitter*w,1.9*p.y-w,w);
     local=p;albedo=tint;
   }`,`
   in vec3 local;
   in vec4 albedo;
   uniform float ambient;
   uniform vec3 direction;
   void main(){
     if(local.y<.000194||local.y>.523) discard;
     float lengthRay=local.y*length(vec3(direction.xz,1.));
     float far=mix(.987,exp(-4.26*lengthRay),ambient);
     vec3 bounce=clamp(sqrt(max(vec3(.0),albedo.rgb)),0.,1.);
     vec3 shade=(vec3(.982,.989,.991)-mix(.062,.263,ambient)*bounce)*albedo.a;
     float micro=exp(-41.*lengthRay)*albedo.a;
     image=vec4(far*shade,micro);
   }`)
 const f=x=>x.toFixed(7)
 const intensity=lights.map(([x,y,z,R,G,B,r,fall])=>`vec3(${[R,G,B].map(f).join(',')})*falloff(vec3(${[x,y,z].map(f).join(',')}),${f(r)},${f(fall)},position)`)
 const fill=pass(full,`
   in vec2 st;
   float falloff(vec3 p,float size,float fall,vec2 position){
     vec3 rel=p-vec3(position.x,0.,position.y);
     float d=length(rel);
     return max(0.,rel.y/d)*(1.-smoothstep(fall*.68,fall,d))/(d*d+size*size);
   }
   void main(){
     vec2 position=(2.*st-1.)*vec2(${f(dx)},${f(dz)});
     vec3 energy=${intensity.join('+')};
     image=vec4(energy,1.);
   }`)
 const collect=pass(full,`
   in vec2 st;
   uniform sampler2D raw,illum;
   uniform vec3 source,rgb;
   uniform vec2 attenuation;
   uniform float ambient,weight;
   void main(){
     vec4 shadow=texture(raw,st);
     vec3 ratio=vec3(.471);
     if(ambient<.5){
       vec2 pos=(2.*st-1.)*vec2(${f(dx)},${f(dz)});
       vec3 delta=source-vec3(pos.x,0.,pos.y);
       float d=length(delta);
       vec3 energy=rgb*max(0.,delta.y/d)*(1.-smoothstep(.68*attenuation.y,attenuation.y,d))/(d*d+attenuation.x*attenuation.x);
       ratio=.529*energy/max(texture(illum,st).rgb,vec3(.0001));
     }
     image=vec4(shadow.rgb*ratio*weight,shadow.a*weight*ambient);
   }`)
 const pack=pass(full,`
    in vec2 st;
    uniform sampler2D total;
    void main(){
       vec4 blocked=texture(total,st);
       image=clamp(1.-blocked,0.,1.);
    }`)
 const save=(format,depth=false)=>{
   const frame=gl.createFramebuffer(),tex=gl.createTexture()
   gl.bindFramebuffer(gl.FRAMEBUFFER,frame)
   gl.bindTexture(gl.TEXTURE_2D,tex)
   gl.texStorage2D(gl.TEXTURE_2D,1,format,w,h)
   for(const flag of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,flag,gl.NEAREST)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
   if(depth){
      const d=gl.createRenderbuffer()
      gl.bindRenderbuffer(gl.RENDERBUFFER,d)
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d)
   }
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete framebuffer')
   return {tex,frame}
 }
 const caster=save(gl.RGBA8,true),energy=save(gl.RGBA16F),sum=save(high?gl.RGBA32F:gl.RGBA16F)
 const vao=gl.createVertexArray()
 gl.bindVertexArray(vao)
 for(const [i,n,buffer] of [[0,3,geom],[1,4,rgb]]){
   const v=gl.createBuffer()
   gl.bindBuffer(gl.ARRAY_BUFFER,v)
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(buffer),gl.STATIC_DRAW)
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0)
   buffer.length=0
 }
 gl.bindVertexArray(null)
 const use=(p,buffer)=>{
    gl.useProgram(p);gl.bindFramebuffer(gl.FRAMEBUFFER,buffer.frame)
 }
 const uniform=(o,key)=>gl.getUniformLocation(o,key)
 const bind=(p,key,slot,tex)=>{
    gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.uniform1i(uniform(p,key),slot)
 }
 gl.viewport(0,0,w,h)
 gl.clearColor(0,0,0,0)
 use(fill,energy)
 gl.drawArrays(gl.TRIANGLES,0,3)
 use(collect,sum);gl.clear(gl.COLOR_BUFFER_BIT)
 bind(collect,'raw',0,caster.tex)
 bind(collect,'illum',1,energy.tex)
 gl.blendEquation(gl.FUNC_ADD)
 gl.blendFunc(gl.ONE,gl.ONE)
 const sample=(j,N,src)=>{
    const [X,Y,Z,R,G,B,size,limit]=src||[0,1,0,0,0,0,1,1]
    const a=j*2.399963229728653+(src?X:0),radius=Math.sqrt((j+.5)/N)
    const d=src?size*radius:radius/Math.sqrt(Math.max(.002,1.-radius*radius))
    const x=(X+Math.cos(a)*d)/Y,z=(Z+Math.sin(a)*d)/Y
    use(project,caster);gl.bindVertexArray(vao)
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform3f(uniform(project,'direction'),x,src?1/Y:0,z)
    gl.uniform2f(uniform(project,'jitter'),.916*Math.sin(j*1.436253)/w,.916*Math.cos(j*1.16938)/h)
    gl.uniform1f(uniform(project,'ambient'),src?0:1)
    gl.drawArrays(gl.TRIANGLES,0,triangleCount*3)
    use(collect,sum);gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND)
    gl.uniform1f(uniform(collect,'ambient'),src?0:1)
    gl.uniform1f(uniform(collect,'weight'),1/N)
    gl.uniform3f(uniform(collect,'source'),X,Y,Z)
    gl.uniform3f(uniform(collect,'rgb'),R,G,B)
    gl.uniform2f(uniform(collect,'attenuation'),size,limit)
    gl.drawArrays(gl.TRIANGLES,0,3)
 }
 for(let j=0;j<samples;j++){
   sample(j,samples,null)
   if(j%32===31)await new Promise(resolve=>setTimeout(resolve,0))
 }
 for(const lamp of lights){
   const N=Math.max(5,Math.round(direct*lamp.at(-1)))
   for(let j=0;j<N;j++)sample(j,N,lamp)
   await new Promise(resolve=>setTimeout(resolve,0))
 }
 gl.disable(gl.BLEND)
 use(pack,caster)
 bind(pack,'total',2,sum.tex)
 gl.drawArrays(gl.TRIANGLES,0,3)
 const rgba=new Uint8Array(w*h*4)
 gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
 if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('WebGL error during bench bake')
 gl.getExtension('WEBGL_lose_context')?.loseContext()
 const stream=new Blob([rgba]).stream().pipeThrough(new CompressionStream('deflate'))
 const bytes=new Uint8Array(await new Response(stream).arrayBuffer())
 let code=''
 for(let i=0;i<bytes.length;i+=24576)code+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)))
 return {...info,bytes:bytes.length,code}
}
