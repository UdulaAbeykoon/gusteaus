import * as T from 'three'

import {poseShader} from './poseMotion.js'

// Work with a compact luminance and signed chroma. This bounds the
// influence of the bright practicals in the current neighbourhood.
const resolve=`
 uniform sampler2D current,history,depth;
 uniform vec2 pixel,limits;
 uniform mat4 street;
 ${poseShader}
 uniform float confidence;
 vec3 compress(vec3 c){
    c=clamp(c,0.,64.);
    float y=dot(c,vec3(.25,.5,.25));
    return vec3(y,(c.r-c.b)*.5,c.g-y)/(1.+y);
 }
 vec3 expand(vec3 v){
    vec3 c=vec3(v.r-v.b+v.g,v.r+v.b,v.r-v.b-v.g);
    return max(vec3(0.),c/max(.01539,1.-v.r));
 }
 vec3 take(vec2 p){
    return compress(texture2D(current,p).rgb);
 }
 void main(){
   vec4 fresh=texture2D(current,st);
   float z=texture2D(depth,st).r;
   float d=limits.x*limits.y/(limits.y-z*(limits.y-limits.x));
   float zone=fresh.a;
   bool actor=zone<.515;
   vec4 ndc=vec4(st*2.-1.,z*2.-1.,1.);
   vec4 q=actor?actorFrame(zone,ndc,street):street*ndc;
   vec2 prev=(q.xy/max(.00001,q.w))*.5+.5;
   vec2 velocity=(prev-st)/pixel;
   float speed=length(velocity);
   // Reject a history sample after a cut or when geometry comes into
   // view. Alpha stores linear camera depth, signed to separate the actor.
   float alpha=actor?-d:d;
   if(confidence<.01||q.w<.001||speed>74.||any(lessThan(prev,pixel))||any(greaterThan(prev,1.-pixel))){
     gl_FragColor=vec4(fresh.rgb,alpha);return;
   }
   vec4 old=texture2D(history,prev);
   float expected=alpha*q.w;
   float diff=abs(old.a-expected)/max(.008,abs(expected));
   float disocclusion=smoothstep(.013,.076,diff);
   vec3 c=compress(fresh.rgb);
   vec3 a=take(st+vec2(pixel.x,0.));
   vec3 b=take(st-vec2(pixel.x,0.));
   vec3 u=take(st+vec2(0.,pixel.y));
   vec3 v=take(st-vec2(0.,pixel.y));
   vec3 lo=min(c,min(min(a,b),min(u,v)));
   vec3 hi=max(c,max(max(a,b),max(u,v)));
   vec3 mean=(a+b+u+v+c)*.2;
   vec3 square=(a*a+b*b+u*u+v*v+c*c)*.2;
   vec3 radius=sqrt(max(square-mean*mean,vec3(0.)));
   float fast=smoothstep(.5,10.,speed);
   float k=mix(1.792,1.166,fast);
   vec3 shoulder=vec3(.0028,.0014,.0014);
   lo=max(lo,mean-radius*k)-shoulder;
   hi=min(hi,mean+radius*k)+shoulder;
   // Intersect the line to the old colour with the current colour box.
   // Independent channel clamps can leave purple and green trails.
   vec3 center=.5*(hi+lo),range=.5*(hi-lo);
   vec3 vu=compress(old.rgb)-center;
   vec3 distance=abs(vu)/range;
   float ext=max(distance.x,max(distance.y,distance.z));
   vec3 estimate=center+vu/max(1.,ext);
   float mismatch=abs(estimate.x-c.x)/(radius.x+.028);
   float valid=(1.-.919*disocclusion)*(1.-.563*smoothstep(.895,2.413,mismatch));
   float retention=actor?mix(.697,.321,fast):mix(.794,.493,fast);
   valid*=1.-smoothstep(15.,65.,speed);
   // A very small local contrast recovery compensates the history filter.
   vec3 color=mix(c,estimate,confidence*retention*valid);
   color=clamp(color+(c-mean)*(.073*valid),min(c,lo),max(c,hi));
   gl_FragColor=vec4(expand(color),alpha);
 }`
const sample=[[-.3125,-.125],[.1875,.29167],[-.0625,-.375],[.4375,.06944],
  [-.4375,.375],[.0625,-.29167],[-.1875,.125],[.3125,-.06944]]

export function temporal(make,target,pixel,limits,motion){
 const buffers=[0,1].map(()=>new T.WebGLRenderTarget(target.width,target.height,{type:T.HalfFloatType,depthBuffer:false}))
 const matrix=()=>new T.Matrix4()
 const resolvePass=make(resolve,{current:target.texture,history:buffers[0].texture,depth:target.depthTexture,pixel,limits,
    street:matrix(),...motion.uniforms,confidence:0})
 const last=matrix(),saved=matrix()
 const inputs=resolvePass.uniforms
 const prevFacing=new T.Quaternion()
 const prevSensor=new T.Vector2()
 let frame=0,slot=0
 function start(cam,history){
    if(!history)frame=0
    saved.copy(cam.projectionMatrix)
    // Frame zero of a new view should be a clean unshifted sample.
    if(frame){
       const [x,y]=sample[(frame-1)%sample.length]
       // During a whip pan the history weight tends to zero. Ease the
       // subpixel offsets out too, so a newly revealed edge stays crisp.
       const p=saved.elements
       const pan=prevFacing.angleTo(cam.quaternion)*.5*p[5]/pixel.y
       const lens=.5*Math.hypot((p[8]-prevSensor.x)/pixel.x,(p[9]-prevSensor.y)/pixel.y)
       const strength=1.76*(1-T.MathUtils.smoothstep(pan+lens,4.4,54))
       cam.projectionMatrix.elements[8]-=x*strength*pixel.x
       cam.projectionMatrix.elements[9]-=y*strength*pixel.y
       cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    }
    prevFacing.copy(cam.quaternion)
    prevSensor.set(saved.elements[8],saved.elements[9])
 }
 function finish(cam,cut,pose,pass){
    cam.projectionMatrix.copy(saved)
    cam.projectionMatrixInverse.copy(saved).invert()
    if(cut)frame=0
    for(const b of buffers)if(b.width!==target.width||b.height!==target.height)b.setSize(target.width,target.height)
    inputs.history.value=buffers[slot].texture
    const camera=inputs.street.value.multiplyMatrices(saved,cam.matrixWorldInverse)
    motion.update(camera,last,frame,pose)
    saved.copy(camera)
    if(frame)camera.invert().premultiply(last)
    else camera.identity()
    last.copy(saved)
    inputs.confidence.value=frame?Math.min(1,frame/(.35+frame)*1.094):0
    frame++
    slot=1-slot
    pass(resolvePass,buffers[slot])
    return buffers[slot].texture
 }
 return {start,finish}
}
