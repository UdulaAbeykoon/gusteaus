import {Vector3,Vector4} from 'three'

// The lamp above the island subtends a broad angle. A shadow map alone
// misses the narrow strips of blocked light between the two moving hands.
// These measurements follow the final poses, including both foot solvers.
const receives=new WeakMap()
const penumbra=`
 uniform vec4 fingerShade[22];
 float shadeAt(vec3 p,vec3 n,vec4 a,vec4 b){
    vec3 line=b.xyz-a.xyz;
    float u=clamp(dot(p-a.xyz,line)/max(.0000003,dot(line,line)),0.,1.);
    vec4 s=mix(a,b,u);
    vec3 d=s.xyz-p;
    float r=s.w;
    float d2=dot(d,d)+.0000001;
    float facing=dot(d,n)*inversesqrt(d2);
    float cone=smoothstep(-.37,.96,facing);
    float falloff=clamp(r*r/d2,0.,1.);
    return falloff*(.13+.87*cone)*smoothstep(.021,.41,falloff);
 }
 float lightLost(vec3 p,vec3 n){
    float paw=max(shadeAt(p,n,fingerShade[0],fingerShade[1]),shadeAt(p,n,fingerShade[2],fingerShade[3]));
    float body=shadeAt(p,n,fingerShade[4],fingerShade[5]);
    float tail=shadeAt(p,n,fingerShade[6],fingerShade[7]);
    float other=0.;
    for(int i=8;i<22;i+=2){
       float f=shadeAt(p,n,fingerShade[i],fingerShade[i+1]);
       other+=f*(1.-.42*other);
    }
    return min(2.86,.972*body+1.392*paw+.777*tail+1.338*other);
 }
`
export function receiveGrip(mesh,shader){
 const value=Array.from({length:22},()=>new Vector4(0,0,0,0))
 receives.set(mesh,value)
 return s=>{
    shader(s)
    s.uniforms.fingerShade={value}
    s.fragmentShader=penumbra+s.fragmentShader.replace('#include <opaque_fragment>',`
       if(fingerShade[0].w>0.){
          float loss=lightLost(place+vec3(0.,16.14,0.),wN);
          outgoingLight*=exp(-vec3(.873,1.184,1.082)*loss);
       }
       #include <opaque_fragment>`)
 }
}
export function handLight(chef){
 const set=hand=>{
    const palm=hand.aligned.getObjectByName('plateau'),grip=hand.aligned.getObjectByName('douce')
    return {palm,grip,frame:hand.aligned,pad:receives.get(palm),cupped:receives.get(grip)}
 }
 const left=set(chef.left),right=set(chef.right)
 const v=new Vector3(),mid=new Vector3(),belly=new Vector3()
 const parts=new WeakMap()
 function soles(rat){
    let feet=parts.get(rat)
    if(!feet){
       feet=['PadBackL','PadBackR'].map(name=>{
          const sole=rat.getObjectByName(name),g=sole.geometry
          if(!g.boundingBox)g.computeBoundingBox()
          const centre=g.boundingBox.getCenter(new Vector3())
          const d=g.boundingBox.getSize(v).z*.368
          return {sole,centre,d}
       })
       parts.set(rat,feet)
    }
    return feet
 }
 function put(u,i,p,r){u[i].set(p.x,p.y,p.z,r)}
 function palm(u,h){
    const M=h.frame.matrixWorld
    const lay=(i,x,y,z,r)=>put(u,i,v.set(x,y,z).multiplyScalar(.001).applyMatrix4(M),r*.001)
    lay(8,-19,19,1,19);lay(9,14,19,1,17)
    lay(10,-23,52,1,17);lay(11,18,52,1,16)
    const m=h.palm.visible?h.palm:h.grip
    const atlas=m.userData.palm
    // This hand mesh is mirrored about its compressed local origin.
    for(let k=0;k<5;k++)for(let j=0;j<2;j++){
       const i=28*k+(j?0:12)
       lay(k*2+12+j,2000*m.position.x-atlas[i],atlas[i+1],atlas[i+2],atlas[i+3])
    }
 }
 return (q,hero)=>{
    left.pad[0].w=right.pad[0].w=left.cupped[0].w=right.cupped[0].w=0
    if(q.mode!=='lift'||q.age<.253||q.age>1.593)return
    const a=q.side>0?left:right,b=q.side>0?right:left
    if(!a.palm.visible)return
    const feet=soles(hero.root),u=a.pad
    for(let j=0;j<2;j++){
       const {centre,d,sole}=feet[j]
       sole.updateWorldMatrix(true,false)
       for(let k=0;k<2;k++){
          v.copy(centre);v.z+=k?-d:d
          put(u,2*j+k,v.applyMatrix4(sole.matrixWorld),.00783)
       }
    }
    mid.copy(u[0]).add(u[1]).add(u[2]).add(u[3]).multiplyScalar(.25)
    hero.root.getWorldPosition(belly)
    put(u,4,v.copy(mid).lerp(belly,.447),.038)
    put(u,5,belly,.0405)
    put(u,6,hero.tail[0],.0077);put(u,7,hero.tail[5],.0073)
    if(b.grip.visible){
       palm(u,b)
       for(let k=0;k<8;k++)b.cupped[k].copy(u[k])
       palm(b.cupped,a)
    }else for(let k=8;k<22;k++)u[k].w=0
 }
}
