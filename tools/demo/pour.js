// High-resolution insert for the soup already being poured by the player.
// All points are in the chef's working space, in metres, as in workMotion.
import * as T from 'three'
const {sin,cos,PI,exp,sqrt}=Math
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const down=v(0,-1,0)
const drop=new T.Object3D()
export function saucePour(motion,m){
 const rings=39,around=27,n=(rings+1)*around
 const g=new T.BufferGeometry()
 const position=new T.BufferAttribute(new Float32Array(n*3),3)
 const colour=new T.BufferAttribute(new Float32Array(n*3),3)
 g.setAttribute('position',position)
 g.setAttribute('color',colour)
 const index=[]
 for(let j=0;j<rings;j++)for(let i=0;i<around;i++){
   const a=j*around+i,b=j*around+(i+1)%around
   index.push(a,b,a+around,b,b+around,a+around)
 }
 g.setIndex(index)
 const gloss=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.152,metalness:.031,envMapIntensity:1.77})
 gloss.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 look=normalize(vViewPosition);
      vec3 refLight=reflect(-look,normal);
      float stripLight=exp(-29.*pow(abs(refLight.x+.712),1.53))*smoothstep(-.17,.61,refLight.y);
      float fillLight=exp(-67.*pow(abs(refLight.x-.47),1.76))*smoothstep(-.19,.43,refLight.y);
      float edge=1.-abs(dot(look,normal));
      outgoingLight+=vec3(.997,.734,.472)*stripLight*.69+vec3(.317,.32,.376)*fillLight;
      outgoingLight+=vec3(.254,.063,.012)*pow(clamp(edge,0.,1.),2.);
      #include <opaque_fragment>
    `)
 }
 gloss.customProgramCacheKey=()=>'red-ribbon-1'
 const thread=new T.Mesh(g,m.light(gloss,'actor'))
 const splash=new T.InstancedMesh(new T.SphereGeometry(1,10,7),m.light(new T.MeshStandardMaterial({
   color:0xe15418,roughness:.095,envMapIntensity:2.4}),'actor'),17)
 thread.frustumCulled=splash.frustumCulled=false
 thread.receiveShadow=true
 thread.name='Velouté en mouvement'
 const group=new T.Group()
 group.visible=false;group.add(thread,splash);motion.add(group)
 const origin=v(),impact=v(),direction=v(),across=v(),out=v(),tangent=v(),axis=v()
 const row=v(),point=v(),side=v()
 function flow(enabled,held,spoon,amount,time,dye){
   group.visible=enabled&&amount>.002&&amount<.992
   if(!group.visible)return
   // Find the lowest part of the lip. Let the liquid cling to the metal
   // before it accelerates down to the changing surface of the bowl.
   axis.set(0,1,0).applyQuaternion(spoon.q)
   direction.copy(down).addScaledVector(axis,axis.y).normalize()
   origin.copy(spoon.pos).addScaledVector(axis,.006).addScaledVector(direction,.057)
   impact.copy(held.pos).lerp(origin,.519)
   impact.y=held.pos.y+.011+.060*amount
   side.copy(axis).setY(0).normalize()
   const open=sin(PI*amount)**.36
   const neck=sin(amount*PI*.5)**.38
   origin.addScaledVector(side,-.004*neck)
   impact.x+=.00147*sin(time*46.+.2)
   impact.z+=.00182*sin(time*31.+.7)
   for(let j=0;j<=rings;j++){
     const u=j/rings,s=.434*u+.566*u*u
     const pull=.032*u*(1-u),flare=exp(-9*u),foot=exp(-22*(1-u))
     row.copy(origin).lerp(impact,u)
     row.y=origin.y+(impact.y-origin.y)*s+.012*flare-.0042*foot
     row.addScaledVector(side,pull)
     row.x+=.00111*sin(10.*u-time*41)*sin(u*PI)
     tangent.copy(impact).sub(origin).addScaledVector(side,.032*(1-2*u))
     tangent.y=(impact.y-origin.y)*(.434+1.132*u)-.108*flare-.0924*foot
     tangent.normalize()
     across.set(0,0,1).cross(tangent).normalize()
     out.crossVectors(tangent,across).normalize()
     const base=open*(.0123/sqrt(.76+u*1.52)+.0061*flare+.013*foot)
     for(let i=0;i<around;i++){
       const a=i*2*PI/around,l=9*u-time*45
       const rag=.068*sin(2*a+l)+.046*cos(3*a+11*u-31*time)+.019*sin(6*a-u*12+33*time)
       const r=base*(1.+rag+.052*sin(17*u-48*time))
       const j0=j*around+i
       point.copy(row).addScaledVector(across,cos(a)*r).addScaledVector(out,sin(a)*r*(.91-.29*flare))
       position.setXYZ(j0,point.x,point.y,point.z)
       const speck=.5+.5*sin(a*4.+l)*sin(18*u-22*time)
       colour.setXYZ(j0,dye.r*(1.063+.32*speck),dye.g*(1.24+1.43*speck),dye.b*(.8+speck))
     }
   }
   position.needsUpdate=colour.needsUpdate=true
   g.computeVertexNormals()
   // Ballistic flecks from the moving point of contact, with independent
   // launch angles. The rising soup catches the drops on the way down.
   for(let i=0;i<splash.count;i++){
      const a=i*2.399+.141
      const end=.089+.021*cos(i*1.371)
      const dt=((amount*.391/end+i*.672)%1)*end
      const r=.008+dt*(.184+.147*sin(i*5.618))
      const h=4.905*dt*(end-dt)
      drop.position.copy(impact).add(v(cos(a)*r,h,sin(a)*r))
      const s=(.00092+.00069*sin(i*731.17))*open
      drop.scale.set(s,s*(1.+.793*Math.abs(dt/end-.5)),s)
      drop.updateMatrix();splash.setMatrixAt(i,drop.matrix)
   }
   splash.instanceMatrix.needsUpdate=true
 }
 return flow
}
