import * as T from 'three'

// One continuous corneal surface. In the editable file, the iris, pupil
// and two lights on the gaze pivot are useful guides. In the game their
// projection follows the wet globe all the way around to the outer canthus.
export function cornea(globe,gaze){
 const direction=new T.Matrix3(),frame=new T.Matrix3()
 const rotation=new T.Quaternion(),matrix=new T.Matrix4()
 frame.setFromMatrix4(matrix.makeRotationFromQuaternion(globe.quaternion))
 const pupil={value:new T.Vector4(1,.68,0,0)}
 const m=globe.material=new T.MeshStandardMaterial({
    roughness:.258,color:0xfff6ed,envMapIntensity:.719
 })
 m.name='Cornea'
 for(const part of gaze.children)part.visible=false
 m.customProgramCacheKey=()=>'cornea-surface-2'
 m.onBeforeCompile=sh=>{
   sh.uniforms.gazeBasis={value:direction}
   sh.uniforms.socketBasis={value:frame}
   sh.uniforms.eyeState=pupil
   sh.vertexShader='varying vec3 orbital,sight;uniform mat3 gazeBasis;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     orbital=position/vec3(.095,.091,.083);
     vec3 eye=normalize(-modelViewMatrix[3].xyz);
     mat3 basis=mat3(normalize(modelViewMatrix[0].xyz),normalize(modelViewMatrix[1].xyz),normalize(modelViewMatrix[2].xyz));
     sight=normalize(gazeBasis*(eye*basis));
   `)
   sh.fragmentShader=`
     varying vec3 orbital,sight;
     uniform mat3 gazeBasis,socketBasis;
     uniform vec4 eyeState;
    `+sh.fragmentShader
     .replace('#include <color_fragment>',`#include <color_fragment>
       vec3 orb=normalize(orbital);
       vec3 socket=socketBasis*orb;
       vec3 look=gazeBasis*orb;
       // At very oblique angles we see the iris through the flank of
       // the cornea. Approximate the apparent shift towards the observer
       // in the plane containing the two rays. The physical gaze and lid
       // movement stay fixed as the player moves around the pair.
       if(eyeState.w>0.){
          vec2 axis=sight.xy*inversesqrt(max(.00001,dot(sight.xy,sight.xy)));
          float lateral=dot(look.xy,axis);
          float s=eyeState.w*.493*(1.-smoothstep(.086,.918,-sight.z))*smoothstep(-.53,-.082,-sight.z);
          float c=sqrt(1.-s*s);
          look.xy+=axis*((c-1.)*lateral+s*look.z);
          look.z=c*look.z-s*lateral;
       }
       // The iris sits slightly behind the corneal surface. A narrow
       // limbal band follows the curved surface across the outer edge.
       vec2 irisPoint=look.xy/(.46*eyeState.x);
       float r=length(irisPoint);
       float pixel=max(.003,min(.23,fwidth(r)));
       float facing=smoothstep(.27,.68,-look.z);
       float iris=(1.-smoothstep(.987-pixel,1.+pixel,r))*facing;
       float depth=1.-smoothstep(.938-pixel,1.01+pixel,r);
       float disk=(1.-smoothstep(eyeState.y-pixel,eyeState.y+pixel,r))*facing;
       float a=atan(irisPoint.y,irisPoint.x);
       float stripes=.49*sin(61.*a+1.06*sin(32.*a)+r*.668)+.32*sin(106.*a-2.63*r)+.19*sin(25.*a+.519);
       stripes*=1.-smoothstep(.045,.139,pixel);
       float rim=smoothstep(.78,.99,r);
       vec3 honey=mix(vec3(.298,.099,.039),vec3(.065,.019,.012),smoothstep(-.953,.694,irisPoint.y));
       honey*=1.+stripes*.379;
       honey=mix(honey,vec3(.015,.008,.013),rim);
       honey=mix(honey,vec3(.007,.003,.006),disk);
       float upper=smoothstep(.316,.914,socket.y+.097*abs(socket.x));
       float pink=.844*smoothstep(.467,1.,length(socket.xy));
       diffuseColor.rgb*=1.-pink*vec3(.089,.216,.177);
       diffuseColor.rgb=mix(diffuseColor.rgb,honey,iris);
       diffuseColor.rgb*=1.-.46*upper;
       // Occlusion underneath the lids rolls across the sclera. Leave
       // the corneal reflection intact so that it still reads as wet.
       float corner=smoothstep(.414,.978,length(socket.xy));
       float trough=1.-smoothstep(-.863,-.276,socket.y);
       diffuseColor.rgb*=1.-(.238*corner+.187*trough)*(1.-.26*iris);
     `)
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
       roughnessFactor=mix(.289,.167,iris);
     `)
     .replace('#include <opaque_fragment>',`
       vec3 view=normalize(vViewPosition);
       vec3 reflectEye=reflect(-view,normal);
       float water=pow(1.-clamp(dot(view,normal),0.,1.),3.);
       float side=1.-smoothstep(.111,.677,abs(reflectEye.x+.471));
       float sky=smoothstep(.34,.958,reflectEye.y);
       float upperWindow=side*smoothstep(.283,.481,reflectEye.y)*(1.-smoothstep(.763,.911,reflectEye.y));
       float glaze=(sky*.021+.096*upperWindow)*iris;
       // Catchlights move over the curvature independently of pupil dilation.
       vec2 reflectionUV=reflectEye.xy-vec2(-.296,.475);
       float soft=fwidth(length(reflectionUV));
       float gleam=(1.-smoothstep(.076,.126+.47*soft,length(reflectionUV*vec2(.796,1.))))*smoothstep(.34,.65,reflectEye.z);
       float spark=(1.-smoothstep(.015,.063+soft*.37,length(reflectEye.xy-vec2(.131,.31))))*smoothstep(.47,.857,reflectEye.z);
       float caustic=smoothstep(-.04,.891,-irisPoint.y)*(1.-disk)*iris*depth;
       outgoingLight+=vec3(.046,.037,.032)*(1.-iris)*(1.-upper)*(1.-corner);
       outgoingLight+=vec3(.089,.026,.004)*caustic;
       // Diffuse reflection of a smaller practical above the actor.
       float imprint=length(irisPoint-vec2(.176,.386));
       float spot=(1.-smoothstep(.059,.118+.751*pixel,imprint))*iris*(1.-eyeState.z);
       outgoingLight+=vec3(.714,.711,.732)*spot;
       outgoingLight+=(vec3(.628,.786,1.)*(glaze+.092*water)+
         vec3(2.72,2.053,1.671)*gleam+vec3(.731,.889,1.093)*spark)
         *(.286+.714*iris)*(1.-.798*eyeState.z);
       #include <opaque_fragment>
     `)
 }
 return (dilation,blink,focus,refraction=0)=>{
    rotation.copy(gaze.quaternion).invert().multiply(globe.quaternion)
    direction.setFromMatrix4(matrix.makeRotationFromQuaternion(rotation))
    pupil.value.set(dilation,.718+.026*(dilation-1)-.065*focus,blink,refraction)
 }
}
